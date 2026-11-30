"use client"

import type { BankAccount } from "@/modules/bank-accounts/types"
import {
  isLoanType,
  ownerShare,
  type ManualLiability,
} from "@/modules/manual-liabilities/types"
import { formatAsOf, formatMoney } from "@/lib/format"
import { StatCard, StatGrid } from "./stat-card"

function accountCountLabel(count: number): string {
  return `across ${count} ${count === 1 ? "account" : "accounts"}`
}

function newestSync(accounts: BankAccount[]): string | undefined {
  return accounts
    .map((account) => account.lastSyncedAt)
    .sort()
    .at(-1)
}

/** "12:42 PM" / "Jul 3, 12:42 PM" — formatAsOf without the prefix. */
function syncTime(iso: string): string {
  return formatAsOf(iso).replace(/^as of /, "")
}

/** Stat row for the Cash tab: totals over the visible cash accounts. */
export function CashStatsRow({ accounts }: { accounts: BankAccount[] }) {
  if (accounts.length === 0) return null

  const total = accounts.reduce((sum, account) => sum + account.balance, 0)
  const institutions = new Set(accounts.map((account) => account.institutionName))
  const largest = accounts.reduce((best, account) =>
    account.balance > best.balance ? account : best,
  )
  const lastSynced = newestSync(accounts)

  return (
    <StatGrid>
      <StatCard
        label="Total cash"
        value={formatMoney(total)}
        sub={accountCountLabel(accounts.length)}
      />
      <StatCard
        label="Institutions"
        value={String(institutions.size)}
        sub={institutions.size === 1 ? "bank" : "banks"}
      />
      <StatCard
        label="Largest account"
        value={formatMoney(largest.balance)}
        sub={largest.accountName}
      />
      {lastSynced && (
        <StatCard label="Last synced" value={syncTime(lastSynced)} sub="latest sync" />
      )}
    </StatGrid>
  )
}

/**
 * Stat row for the Liabilities tab, over both sources at once: synced accounts
 * and manually entered rows. Synced balances follow the SimpleFIN sign
 * convention (negative = owed) so magnitudes go through Math.abs; manual rows
 * contribute only the owner's share. Every type lands in exactly one of the
 * cards/loans figures, so the two add up to the total owed.
 */
export function LiabilityStatsRow({
  accounts,
  manualLiabilities,
}: {
  accounts: BankAccount[]
  manualLiabilities: ManualLiability[]
}) {
  const count = accounts.length + manualLiabilities.length
  if (count === 0) return null

  // Flatten both sources to (label, owed) so every figure below is one pass
  // over one list instead of two parallel reductions that can drift apart.
  const items: { label: string; owed: number; isCard: boolean }[] = [
    ...accounts.map((account) => ({
      label: account.accountName,
      owed: Math.abs(account.balance),
      isCard: account.accountType === "credit_card",
    })),
    ...manualLiabilities.map((liability) => ({
      label: liability.name,
      owed: ownerShare(liability),
      isCard: !isLoanType(liability.liabilityType),
    })),
  ]

  const owedTotal = items.reduce((sum, item) => sum + item.owed, 0)
  const cards = items.filter((item) => item.isCard)
  const loans = items.filter((item) => !item.isCard)
  const cardsTotal = cards.reduce((sum, item) => sum + item.owed, 0)
  const loansTotal = loans.reduce((sum, item) => sum + item.owed, 0)
  const largest = items.reduce((best, item) => (item.owed > best.owed ? item : best))

  return (
    <StatGrid>
      <StatCard
        label="Total owed"
        value={formatMoney(owedTotal)}
        sub={`across ${count} ${count === 1 ? "line item" : "line items"}`}
      />
      <StatCard
        label="Credit cards"
        value={formatMoney(cardsTotal)}
        sub={`${cards.length} ${cards.length === 1 ? "card" : "cards"}`}
      />
      <StatCard
        label="Mortgages & loans"
        value={formatMoney(loansTotal)}
        sub={`${loans.length} ${loans.length === 1 ? "loan" : "loans"}`}
      />
      <StatCard
        label="Largest balance"
        value={formatMoney(largest.owed)}
        sub={largest.label}
      />
    </StatGrid>
  )
}
