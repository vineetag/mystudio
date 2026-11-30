import type { BankAccountType } from "@/modules/bank-accounts"

export type AccountType = "taxable" | "401k" | "roth_ira" | "brokerage_link"

export type AccountSource = "manual" | "snaptrade"

export interface Account {
  id: string
  userId: string | null
  name: string
  broker: string
  /** Official broker logo URL captured from SnapTrade (live); null otherwise. */
  brokerLogoUrl: string | null
  accountType: AccountType
  source: AccountSource
  /** Null = investment account; set = a SnapTrade deposit or credit account. */
  bankType: BankAccountType | null
  /** SnapTrade-reported total; negative = owed. Null until synced. */
  balance: number | null
  /** Cash beyond the holdings rows; negative = unsettled buys or margin. */
  uninvestedCash: number | null
  isDemo: boolean
  /** Hidden accounts stay manageable on /accounts but are excluded from the dashboard and portfolio total. */
  hidden: boolean
  createdAt: string
  updatedAt: string
}
