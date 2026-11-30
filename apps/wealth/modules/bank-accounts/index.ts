// Module boundary — import bank-account functionality from here only.
// (Client components import server actions from ./actions directly — this
// index pulls in server-only sync code. Same convention as modules/accounts.)

export { isSimpleFinConfigured } from "./simplefin"
export { getBankAccounts, getBankSyncHealth } from "./queries"
export { getDemoBankAccounts } from "./demo-data"
export { syncBankAccounts, BANK_SYNC_TTL_MS } from "./sync"
export { syncBankAccountsManually } from "./manual-sync"
export { isLiabilityType } from "./types"
export type {
  BankAccount,
  BankAccountType,
  BankSyncHealth,
  BankSyncReport,
} from "./types"
