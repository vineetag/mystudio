import "server-only"

import { createClient } from "@/lib/db"
import type { ManualLiability, ManualLiabilityType } from "./types"

/* eslint-disable @typescript-eslint/no-explicit-any */
function rowToManualLiability(row: any): ManualLiability {
  return {
    id: row.id,
    name: row.name,
    lender: row.lender,
    liabilityType: row.liability_type as ManualLiabilityType,
    // Postgres numeric arrives as string — normalize to number.
    fullBalance: Number(row.full_balance),
    ownershipPct: Number(row.ownership_pct),
    asOf: row.as_of,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

/**
 * Owner-entered liabilities, ordered for grouping (lender, then name). Reads
 * with the viewer's own client — RLS scopes the table to the owner household,
 * so demo viewers get [] and the dashboard serves the demo fixture instead.
 *
 * A read failure degrades to [] with a logged error, matching getBankAccounts:
 * one bad query must not take the whole dashboard down. The cost is that net
 * worth would silently read high, so the error is logged loudly enough to find.
 */
export async function listManualLiabilities(): Promise<ManualLiability[]> {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from("pt_manual_liabilities")
    .select("*")
    .order("lender", { ascending: true, nullsFirst: false })
    .order("name", { ascending: true })

  if (error) {
    console.error(`pt_manual_liabilities read failed: ${error.message}`)
    return []
  }
  return (data ?? []).map(rowToManualLiability)
}
