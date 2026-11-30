import { describe, expect, it } from "vitest"
import {
  ownerShare,
  totalOwnerShare,
  validateManualLiabilityInput,
  type ManualLiability,
  type ManualLiabilityInput,
} from "./types"

function liability(overrides: Partial<ManualLiability> = {}): ManualLiability {
  return {
    id: "a",
    name: "Oakwood Dr — mortgage",
    lender: "Wells Fargo",
    liabilityType: "mortgage",
    fullBalance: 418_500,
    ownershipPct: 50,
    asOf: "2026-10-01",
    notes: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-10-01T00:00:00Z",
    ...overrides,
  }
}

function input(overrides: Partial<ManualLiabilityInput> = {}): ManualLiabilityInput {
  return {
    name: "Oakwood Dr — mortgage",
    lender: "Wells Fargo",
    liabilityType: "mortgage",
    fullBalance: 418_500,
    ownershipPct: 50,
    asOf: "2026-10-01",
    notes: null,
    ...overrides,
  }
}

describe("ownerShare", () => {
  it("takes the owner's percentage of the full balance", () => {
    expect(ownerShare(liability())).toBe(209_250)
  })

  it("passes the full balance through at 100%", () => {
    expect(ownerShare(liability({ ownershipPct: 100 }))).toBe(418_500)
  })

  it("rounds to cents so a thirds split carries no trailing fraction", () => {
    // 33.3333% of 100000 is 33333.3333…; the share must land on a cent so the
    // fraction doesn't propagate into net worth.
    const share = ownerShare(
      liability({ fullBalance: 100_000, ownershipPct: 33.3333 }),
    )
    expect(share).toBe(33_333.3)
    expect(share.toFixed(2)).toBe("33333.30")
  })

  it("sums shares, not full balances", () => {
    const total = totalOwnerShare([
      liability({ fullBalance: 418_500, ownershipPct: 50 }),
      liability({ id: "b", fullBalance: 326_750, ownershipPct: 50 }),
    ])
    expect(total).toBe(209_250 + 163_375)
  })

  it("is zero for an empty list", () => {
    expect(totalOwnerShare([])).toBe(0)
  })
})

describe("validateManualLiabilityInput", () => {
  it("accepts a well-formed partnership mortgage", () => {
    expect(validateManualLiabilityInput(input())).toBeNull()
  })

  it("accepts a null lender, as-of date, and notes", () => {
    expect(
      validateManualLiabilityInput(input({ lender: null, asOf: null, notes: null })),
    ).toBeNull()
  })

  it("rejects a blank name", () => {
    expect(validateManualLiabilityInput(input({ name: "   " }))).toMatch(/name/i)
  })

  it("rejects a non-numeric balance by naming the field", () => {
    // What an empty balance input parses to — the message has to say which
    // field, not just that something failed.
    const error = validateManualLiabilityInput(input({ fullBalance: Number.NaN }))
    expect(error).toMatch(/full balance/i)
  })

  it("rejects a negative balance", () => {
    expect(validateManualLiabilityInput(input({ fullBalance: -1 }))).toMatch(
      /negative/i,
    )
  })

  it("accepts a zero balance — a paid-off loan is still a valid row", () => {
    expect(validateManualLiabilityInput(input({ fullBalance: 0 }))).toBeNull()
  })

  it("rejects a share outside 0–100", () => {
    expect(validateManualLiabilityInput(input({ ownershipPct: 0 }))).toMatch(/share/i)
    expect(validateManualLiabilityInput(input({ ownershipPct: 101 }))).toMatch(/share/i)
    expect(validateManualLiabilityInput(input({ ownershipPct: -50 }))).toMatch(/share/i)
  })

  it("rejects a malformed as-of date", () => {
    expect(validateManualLiabilityInput(input({ asOf: "10/01/2026" }))).toMatch(
      /YYYY-MM-DD/,
    )
  })

  it("rejects an unknown type", () => {
    const error = validateManualLiabilityInput(
      // Cast past the type to simulate a hand-built request.
      input({ liabilityType: "car" as ManualLiabilityInput["liabilityType"] }),
    )
    expect(error).toMatch(/type/i)
  })

  it("rejects over-long notes", () => {
    expect(validateManualLiabilityInput(input({ notes: "x".repeat(501) }))).toMatch(
      /notes/i,
    )
  })
})
