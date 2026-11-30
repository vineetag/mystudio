import { describe, expect, it } from "vitest"
import { classifyBankType } from "./classify"

describe("classifyBankType", () => {
  // The exact category/raw_type pairs Robinhood returns.
  it.each([
    ["DEPOSIT", "CHECKING", "checking"],
    ["DEPOSIT", "SAVINGS", "savings"],
    ["LOC", "CREDITCARD", "credit_card"],
    ["INVESTMENT", "INDIVIDUAL", null],
    ["INVESTMENT", "DIGITALASSET", null],
  ])("maps %s / %s to %s", (account_category, raw_type, expected) => {
    expect(classifyBankType({ account_category, raw_type })).toBe(expected)
  })

  it("does not guess at unrecognized deposit accounts", () => {
    expect(classifyBankType({ account_category: "DEPOSIT", raw_type: null })).toBe("unknown")
  })

  it("maps a loan line of credit to loan", () => {
    expect(classifyBankType({ account_category: "LOC", raw_type: "LOAN" })).toBe("loan")
  })

  it("keeps accounts without a category as investments", () => {
    expect(classifyBankType({ raw_type: "SAVINGS" })).toBeNull()
    expect(classifyBankType({ account_category: null })).toBeNull()
  })
})
