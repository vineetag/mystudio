import { after } from "next/server"
import {
  ACCOUNT_TYPE_LABELS,
  listSnapTradeBankAccounts,
  listViewerAccountsWithHoldings,
} from "@/modules/accounts"
import { assetClassMapFromAccounts } from "@/modules/holdings"
import { getViewer } from "@/modules/auth"
import {
  BANK_SYNC_TTL_MS,
  getBankAccounts,
  getBankSyncHealth,
  getDemoBankAccounts,
  isSimpleFinConfigured,
  syncBankAccounts,
} from "@/modules/bank-accounts"
import {
  getDemoManualLiabilities,
  listManualLiabilities,
} from "@/modules/manual-liabilities"
import { getQuotes, INDEX_SYMBOLS } from "@/modules/quotes"
import { getSymbols } from "@/modules/symbols"
import { captureSnapshot, listSnapshots } from "@/modules/snapshots"
import { LiveDashboard } from "@/components/live-dashboard"

export const dynamic = "force-dynamic"

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ account?: string; tab?: string }>
}) {
  const [
    viewer,
    allAccounts,
    allBankAccounts,
    snapTradeBankAccounts,
    ownManualLiabilities,
    bankSyncHealth,
    params,
  ] = await Promise.all([
    getViewer(),
    listViewerAccountsWithHoldings(),
    // RLS only exposes pt_bank_accounts to the authenticated owner — demo
    // viewers get [] and never see a cash section.
    getBankAccounts(),
    // Kept apart from the SimpleFIN rows, whose timestamps gate their own sync.
    listSnapTradeBankAccounts(),
    // Same RLS story: pt_manual_liabilities is household-scoped, so demo
    // viewers get [] and fall through to the fixture below.
    listManualLiabilities(),
    // Same RLS story; null for demo viewers, so the banner stays owner-only.
    getBankSyncHealth(),
    searchParams,
  ])

  // Hidden accounts never reach the dashboard: they're out of the total,
  // the tables, and the quote poll. Manage/unhide them on /accounts.
  const accounts = allAccounts.filter((account) => !account.hidden)
  const hiddenCount = allAccounts.length - accounts.length
  // Demo viewers get [] from the DB (RLS) — serve the fabricated fixture so
  // the cash/liability sections and net-worth math are visible in demo mode.
  const bankAccounts =
    viewer.mode === "demo"
      ? getDemoBankAccounts()
      : [
          ...allBankAccounts.filter((account) => !account.isHidden),
          ...snapTradeBankAccounts,
        ]
  // Manual liabilities get the same demo treatment — the fixture is a 50/50
  // partnership, which is the case the feature was built for.
  const manualLiabilities =
    viewer.mode === "demo" ? getDemoManualLiabilities() : ownManualLiabilities

  const holdingSymbols = accounts.flatMap((account) =>
    account.holdings.map((holding) => holding.symbol),
  )
  const assetClasses = assetClassMapFromAccounts(accounts)

  // SSR serves whatever the quote cache has — fresh or flagged stale — and
  // never calls Finnhub. LiveDashboard polls /api/quotes on mount, so real
  // prices land seconds later; blocking first paint on the serialized
  // Finnhub fan-out took 30+ seconds on a cold cache.
  // Snapshots chart and capture are live-portfolio features: skipped for demo
  // viewers and for the owner while they preview demo mode.
  const isLive = viewer.mode === "live"

  const [quotes, symbols, snapshots] = await Promise.all([
    getQuotes([...holdingSymbols, ...INDEX_SYMBOLS], { cacheOnly: true, assetClasses }),
    // Cache-only for a fast first paint; name resolution is rate-paced and runs
    // in the background below (logos render immediately regardless of names).
    getSymbols(holdingSymbols, { fetchMissing: false, assetClasses }),
    isLive ? listSnapshots(370) : Promise.resolve([]),
  ])

  // Warm the shared symbol-name cache without blocking the response.
  if (holdingSymbols.length > 0) {
    after(async () => {
      await getSymbols(holdingSymbols, { assetClasses })
    })
  }

  if (isLive && accounts.length > 0) {
    after(async () => {
      const result = await captureSnapshot()
      if (!result.ok) console.error(result.error)
    })
  }

  // Staleness-gated SimpleFIN top-up: Hobby crons run once a day, so owner
  // visits refresh balances in the background when the cache is older than
  // BANK_SYNC_TTL_MS (also bootstraps the very first sync). Runs with the
  // service client — after() jobs can't use the cookie-bound client.
  if (isLive && isSimpleFinConfigured()) {
    const newestSync = allBankAccounts
      .map((account) => new Date(account.lastSyncedAt).getTime())
      .reduce((max, time) => Math.max(max, time), 0)
    if (Date.now() - newestSync >= BANK_SYNC_TTL_MS) {
      after(async () => {
        try {
          await syncBankAccounts()
        } catch (error) {
          console.error(
            `Background SimpleFIN sync failed: ${error instanceof Error ? error.message : String(error)}`,
          )
        }
      })
    }
  }

  return (
    <LiveDashboard
      accounts={accounts}
      bankAccounts={bankAccounts}
      manualLiabilities={manualLiabilities}
      initialQuotes={Object.fromEntries(quotes)}
      symbols={Object.fromEntries(symbols)}
      isOwner={isLive}
      accountCount={accounts.length}
      hiddenAccountCount={hiddenCount}
      accountTypeLabels={ACCOUNT_TYPE_LABELS}
      snapshots={snapshots}
      initialAccountId={params.account ?? null}
      simpleFinConfigured={isSimpleFinConfigured()}
      bankSyncHealth={bankSyncHealth}
    />
  )
}
