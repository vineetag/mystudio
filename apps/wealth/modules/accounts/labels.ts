import type { BankAccountType } from "@/modules/bank-accounts/types"
import type { AccountType } from "./types"

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  taxable: "Taxable",
  "401k": "401(k)",
  roth_ira: "Roth IRA",
  brokerage_link: "BrokerageLink",
}

export const ACCOUNT_TYPE_OPTIONS = Object.entries(ACCOUNT_TYPE_LABELS) as [
  AccountType,
  string,
][]

export const BANK_TYPE_LABELS: Record<BankAccountType, string> = {
  checking: "Checking",
  savings: "Savings",
  credit_card: "Credit card",
  loan: "Loan",
  unknown: "Other bank account",
}

export const BANK_TYPE_OPTIONS = Object.entries(BANK_TYPE_LABELS) as [
  BankAccountType,
  string,
][]
