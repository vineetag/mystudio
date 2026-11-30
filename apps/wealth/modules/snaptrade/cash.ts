// Pure cash math. No I/O.

/* eslint-disable @typescript-eslint/no-explicit-any */

/**
 * Cash an account holds beyond what its holdings rows already count, in USD.
 *
 * SnapTrade's cash includes money-market funds that it also returns as
 * positions flagged cash_equivalent. Those are holdings rows here, so their
 * value is subtracted or they would count twice.
 *
 * The result can be negative: after a buy, the shares appear at once but the
 * money-market position isn't debited until settlement. The negative amount
 * cancels that overlap. Margin debt is negative for the same reason.
 *
 * `countedSymbols` are the symbols that became holdings rows; a fund that was
 * skipped isn't counted anywhere else, so its cash must stay. Returns null
 * when no USD cash balance was reported.
 */
export function computeUninvestedCash(
  balances: any[],
  positions: any[],
  countedSymbols: Set<string>,
): { cash: number | null; skipped: string[] } {
  const skipped: string[] = []
  let cash: number | null = null

  for (const balance of balances ?? []) {
    const amount: unknown = balance?.cash
    if (typeof amount !== "number" || !Number.isFinite(amount)) continue
    const currency: unknown = balance?.currency?.code
    if (currency !== "USD") {
      if (amount !== 0) {
        skipped.push(`${currency ?? "unknown currency"} cash: only USD cash is counted`)
      }
      continue
    }
    cash = (cash ?? 0) + amount
  }
  if (cash === null) return { cash: null, skipped }

  for (const position of positions ?? []) {
    if (position?.cash_equivalent !== true) continue
    const symbol: unknown =
      position?.instrument?.raw_symbol ??
      position?.symbol?.symbol?.raw_symbol ??
      position?.symbol?.symbol?.symbol
    if (typeof symbol !== "string" || !countedSymbols.has(symbol.trim().toUpperCase())) {
      continue
    }
    const { units, price } = position
    if (typeof units === "number" && typeof price === "number") cash -= units * price
  }

  return { cash: Math.round(cash * 100) / 100, skipped }
}
/* eslint-enable @typescript-eslint/no-explicit-any */
