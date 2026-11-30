import { describe, expect, it } from "vitest"
import { computeUninvestedCash } from "./cash"

const usd = (cash: number | null) => ({ currency: { code: "USD" }, cash })
const fund = (raw_symbol: string, units: number, cash_equivalent = true) => ({
  symbol: { symbol: { raw_symbol } },
  units,
  price: 1,
  cash_equivalent,
})

describe("computeUninvestedCash", () => {
  it("returns plain cash when there is no money-market position", () => {
    expect(computeUninvestedCash([usd(125.5)], [], new Set()).cash).toBe(125.5)
  })
  it("does not count a money-market sweep twice", () => {
    expect(computeUninvestedCash([usd(100)], [fund("SPAXX", 100)], new Set(["SPAXX"])).cash).toBe(0)
  })
  it("goes negative while buys are unsettled", () => {
    // $700 fund not yet debited for $690 of buys already in positions.
    expect(computeUninvestedCash([usd(10)], [fund("FDRXX", 700)], new Set(["FDRXX"])).cash).toBe(-690)
  })
  it("keeps cash for a fund that was skipped as a holding", () => {
    expect(computeUninvestedCash([usd(100)], [fund("FCASH**", 100)], new Set()).cash).toBe(100)
  })
  it("ignores ordinary positions", () => {
    expect(computeUninvestedCash([usd(5)], [fund("AAPL", 10, false)], new Set(["AAPL"])).cash).toBe(5)
  })
  it("keeps margin debt negative", () => {
    expect(computeUninvestedCash([usd(-250)], [], new Set()).cash).toBe(-250)
  })
  it("reports foreign cash instead of adding it as dollars", () => {
    const result = computeUninvestedCash([usd(5), { currency: { code: "CAD" }, cash: 9 }], [], new Set())
    expect(result.cash).toBe(5)
    expect(result.skipped).toHaveLength(1)
  })
  it("returns null when cash is unknown", () => {
    expect(computeUninvestedCash([usd(null)], [], new Set()).cash).toBeNull()
    expect(computeUninvestedCash([], [], new Set()).cash).toBeNull()
  })
})
