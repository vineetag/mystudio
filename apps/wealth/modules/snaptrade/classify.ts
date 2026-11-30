// Pure mapping from SnapTrade's account metadata to our bank types. No I/O.

import type { BankAccountType } from "@/modules/bank-accounts/types"

export interface ClassifiableAccount {
  account_category?: string | null
  raw_type?: string | null
}

/**
 * Null means "investment account". Only SnapTrade's own account_category can
 * move an account out of investments; names are never consulted, so
 * "401(K) SAVINGS PLAN" can't be mistaken for a savings account.
 */
export function classifyBankType(
  account: ClassifiableAccount,
): BankAccountType | null {
  const rawType = account.raw_type ?? ""
  if (account.account_category === "DEPOSIT") {
    if (/sav/i.test(rawType)) return "savings"
    if (/check/i.test(rawType)) return "checking"
    return "unknown"
  }
  if (account.account_category === "LOC") {
    return /loan|mortgage/i.test(rawType) ? "loan" : "credit_card"
  }
  return null
}
