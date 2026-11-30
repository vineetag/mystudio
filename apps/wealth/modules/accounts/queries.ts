import "server-only"

import { createClient } from "@/lib/db"
import { getViewer } from "@/modules/auth"
import type { BankAccount, BankAccountType } from "@/modules/bank-accounts"
import type { AssetClass } from "@/modules/holdings"
import type { Holding } from "@/modules/holdings"
import type { Account, AccountSource, AccountType } from "./types"

export interface AccountWithHoldings extends Account {
  holdings: Holding[]
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function rowToAccount(row: any): Account {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    broker: row.broker,
    brokerLogoUrl: row.broker_logo_url ?? null,
    accountType: row.account_type as AccountType,
    source: row.source as AccountSource,
    bankType: (row.bank_type ?? null) as BankAccountType | null,
    balance:
      row.balance === null || row.balance === undefined ? null : Number(row.balance),
    uninvestedCash:
      row.uninvested_cash === null || row.uninvested_cash === undefined
        ? null
        : Number(row.uninvested_cash),
    isDemo: row.is_demo,
    hidden: row.hidden ?? false,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

export function rowToHolding(row: any): Holding {
  return {
    id: row.id,
    accountId: row.account_id,
    symbol: row.symbol,
    assetClass: (row.asset_class ?? "equity") as AssetClass,
    // Postgres numeric arrives as string — normalize to number.
    quantity: Number(row.quantity),
    avgCost: row.avg_cost === null ? null : Number(row.avg_cost),
    brokerPrice: row.price === null || row.price === undefined ? null : Number(row.price),
    brokerPriceAsOf: row.price_as_of ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * The owner's live accounts with their holdings. Explicitly excludes demo
 * rows — RLS makes those readable to everyone, but the management page is
 * for real data only. Includes SnapTrade bank accounts so they can be managed.
 */
export async function listOwnerAccountsWithHoldings(): Promise<
  AccountWithHoldings[]
> {
  return listAccountsWithHoldings(false, { includeBank: true })
}

/**
 * What the current viewer sees on the dashboard: live accounts in LIVE mode,
 * the demo portfolio otherwise (anonymous visitors, non-owners, or the owner
 * previewing demo mode). Investment accounts only.
 */
export async function listViewerAccountsWithHoldings(): Promise<
  AccountWithHoldings[]
> {
  const viewer = await getViewer()
  return listAccountsWithHoldings(viewer.mode === "demo")
}

async function listAccountsWithHoldings(
  demo: boolean,
  { includeBank = false }: { includeBank?: boolean } = {},
): Promise<AccountWithHoldings[]> {
  const supabase = await createClient()
  let query = supabase
    .from("pt_accounts")
    .select("*, pt_holdings(*)")
    .eq("is_demo", demo)
  if (!includeBank) query = query.is("bank_type", null)
  const { data, error } = await query.order("created_at", { ascending: true })

  if (error) throw new Error(`Failed to load accounts: ${error.message}`)

  return (data ?? []).map((row) => ({
    ...rowToAccount(row),
    holdings: (row.pt_holdings ?? [])
      .map(rowToHolding)
      .sort((a: Holding, b: Holding) => a.symbol.localeCompare(b.symbol)),
  }))
}

/**
 * Visible deposit and credit accounts synced through SnapTrade, in the same
 * shape as SimpleFIN accounts so the dashboard can combine both. RLS limits
 * live rows to the household, so demo viewers get [].
 */
export async function listSnapTradeBankAccounts(): Promise<BankAccount[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("pt_accounts")
    .select("*")
    .eq("is_demo", false)
    .eq("hidden", false)
    .not("bank_type", "is", null)
    .order("broker", { ascending: true })
    .order("name", { ascending: true })

  if (error) throw new Error(`Failed to load SnapTrade bank accounts: ${error.message}`)

  return (data ?? []).map((row) => ({
    id: row.id,
    source: "snaptrade" as const,
    institutionName: row.broker,
    accountName: row.name,
    accountType: row.bank_type as BankAccountType,
    currency: row.balance_currency ?? "USD",
    balance: Number(row.balance),
    availableBalance: null,
    balanceDate: row.balance_as_of,
    lastSyncedAt: row.balance_synced_at,
    isHidden: row.hidden,
    createdAt: row.created_at,
  }))
}
