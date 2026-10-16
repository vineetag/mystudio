/**
 * No "other" bucket on purpose: every type maps onto exactly one of the two
 * breakdown figures the Liabilities tab shows (cards vs mortgages & loans), so
 * those two always reconcile to the total owed. A catch-all would sit in the
 * total and in neither card.
 */
export type ManualLiabilityType = "mortgage" | "loan" | "credit_card"

export const MANUAL_LIABILITY_TYPES: ManualLiabilityType[] = [
  "mortgage",
  "loan",
  "credit_card",
]

export const MANUAL_LIABILITY_TYPE_LABELS: Record<ManualLiabilityType, string> = {
  mortgage: "Mortgage",
  loan: "Loan",
  credit_card: "Credit card",
}

/** True for the types that roll up into the "Mortgages & loans" figure. */
export function isLoanType(type: ManualLiabilityType): boolean {
  return type === "mortgage" || type === "loan"
}

export interface ManualLiability {
  id: string
  name: string
  /** Who it's owed to. Null when the owner didn't bother — UI groups those last. */
  lender: string | null
  liabilityType: ManualLiabilityType
  /** Full outstanding balance as the lender states it, always positive. */
  fullBalance: number
  /** The owner's share of fullBalance, in percent (50 for a two-partner LLC). */
  ownershipPct: number
  /** Date on the statement the balance was copied from. */
  asOf: string | null
  notes: string | null
  createdAt: string
  updatedAt: string
}

export interface ManualLiabilityInput {
  name: string
  lender: string | null
  liabilityType: ManualLiabilityType
  fullBalance: number
  ownershipPct: number
  asOf: string | null
  notes: string | null
}

/**
 * The amount this line item actually subtracts from net worth: the owner's
 * share of the full balance. Rounded to cents so a 1/3 partnership doesn't
 * push a fraction of a cent through every total it lands in.
 */
export function ownerShare(liability: ManualLiability): number {
  return Math.round(liability.fullBalance * liability.ownershipPct) / 100
}

/** Sum of owner shares — the manual half of the Liabilities "Total owed". */
export function totalOwnerShare(liabilities: ManualLiability[]): number {
  return liabilities.reduce((sum, liability) => sum + ownerShare(liability), 0)
}

/**
 * Validation shared by the create and update actions. Returns a message naming
 * the offending field and the accepted range, never a generic failure — the
 * form renders it verbatim. Kept here rather than in actions.ts because a
 * "use server" file can only export async functions.
 */
export function validateManualLiabilityInput(
  input: ManualLiabilityInput,
): string | null {
  const name = input.name.trim()
  if (name.length < 1 || name.length > 120) {
    return "Give the liability a name between 1 and 120 characters — e.g. “Oakwood Dr — mortgage”."
  }
  if (input.lender !== null && input.lender.trim().length > 120) {
    return "Lender must be 120 characters or fewer."
  }
  if (!MANUAL_LIABILITY_TYPES.includes(input.liabilityType)) {
    return `Type must be one of: ${MANUAL_LIABILITY_TYPES.join(", ")}.`
  }
  if (!Number.isFinite(input.fullBalance)) {
    return "Full balance must be a number — enter the amount still owed, digits only."
  }
  if (input.fullBalance < 0) {
    return "Full balance can't be negative — enter the amount still owed as a positive number."
  }
  if (!Number.isFinite(input.ownershipPct)) {
    return "Your share must be a number between 0 and 100 (enter 50 for a half share)."
  }
  if (input.ownershipPct <= 0 || input.ownershipPct > 100) {
    return "Your share must be greater than 0 and at most 100 percent."
  }
  // <input type="date"> yields this shape or an empty string; a hand-built
  // request could send anything, and Postgres would reject it less clearly.
  if (input.asOf !== null && !/^\d{4}-\d{2}-\d{2}$/.test(input.asOf)) {
    return "“As of” must be a date in YYYY-MM-DD form."
  }
  if (input.notes !== null && input.notes.length > 500) {
    return "Notes must be 500 characters or fewer."
  }
  return null
}
