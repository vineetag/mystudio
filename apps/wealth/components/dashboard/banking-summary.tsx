"use client"

import Link from "next/link"
import { formatWholeMoney } from "@/lib/format"
import type { DashboardTab } from "./dashboard-tabs"

/**
 * Overview snippet: one tappable row per side (cash / owed), linking to its
 * tab. Real hrefs keep the links working without JS. The owed row can include
 * manually entered debts, which aren't accounts — hence the per-row noun.
 */
export function BankingSummary({
  cashTotal,
  cashCount,
  owedTotal,
  owedCount,
  onSelectTab,
}: {
  cashTotal: number
  cashCount: number
  owedTotal: number
  owedCount: number
  onSelectTab: (tab: DashboardTab) => void
}) {
  if (cashCount === 0 && owedCount === 0) return null

  const rows: {
    tab: DashboardTab
    label: string
    amount: string
    count: number
    noun: [string, string]
  }[] = [
    {
      tab: "cash",
      label: "Cash",
      amount: formatWholeMoney(cashTotal),
      count: cashCount,
      noun: ["account", "accounts"],
    },
    {
      tab: "liabilities",
      label: "Owed",
      amount: `−${formatWholeMoney(owedTotal)}`,
      count: owedCount,
      noun: ["line item", "line items"],
    },
  ]

  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-display text-xl font-medium text-ink">Cash & debts</h2>
      <div className="flex flex-col divide-y divide-rule/60 rounded-lg border border-rule bg-white/70 px-4">
        {rows
          .filter((row) => row.count > 0)
          .map((row) => (
            <Link
              key={row.tab}
              href={`/?tab=${row.tab}`}
              prefetch={false}
              onClick={(event) => {
                // pushState instead of router navigation — a real nav would
                // refetch the whole force-dynamic page.
                event.preventDefault()
                onSelectTab(row.tab)
              }}
              className="flex min-h-12 items-center justify-between gap-3 py-1 hover:text-moss"
            >
              <span className="text-sm font-medium">
                {row.label}
                <span className="ml-2 font-normal text-ink/50">
                  {row.count} {row.count === 1 ? row.noun[0] : row.noun[1]}
                </span>
              </span>
              <span className="tabular-nums font-medium">{row.amount} →</span>
            </Link>
          ))}
      </div>
    </section>
  )
}
