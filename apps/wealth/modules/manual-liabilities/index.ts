// Module boundary — import manual-liability functionality from here only.
// (Client components import server actions from ./actions directly — this
// index pulls in server-only query code. Same convention as modules/accounts.)

export { listManualLiabilities } from "./queries"
export { getDemoManualLiabilities } from "./demo-data"
export {
  MANUAL_LIABILITY_TYPES,
  MANUAL_LIABILITY_TYPE_LABELS,
  isLoanType,
  ownerShare,
  totalOwnerShare,
  validateManualLiabilityInput,
} from "./types"
export type {
  ManualLiability,
  ManualLiabilityInput,
  ManualLiabilityType,
} from "./types"
