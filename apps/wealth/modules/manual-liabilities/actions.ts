"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/db"
import type { ActionResult } from "@/lib/action-result"
import { requireOwner } from "@/modules/auth"
import { validateManualLiabilityInput, type ManualLiabilityInput } from "./types"

/**
 * Writes go through the cookie-bound client, not the service role: RLS already
 * scopes pt_manual_liabilities to the owner household (migration 0016), so the
 * database enforces the same rule the requireOwner guard does. Same shape as
 * modules/accounts/actions.ts.
 */

function trimToNull(value: string | null): string | null {
  if (value === null) return null
  const trimmed = value.trim()
  return trimmed === "" ? null : trimmed
}

/* eslint-disable @typescript-eslint/no-explicit-any */
function rowPayload(input: ManualLiabilityInput): Record<string, any> {
  return {
    name: input.name.trim(),
    lender: trimToNull(input.lender),
    liability_type: input.liabilityType,
    full_balance: input.fullBalance,
    ownership_pct: input.ownershipPct,
    as_of: input.asOf,
    notes: trimToNull(input.notes),
  }
}
/* eslint-enable @typescript-eslint/no-explicit-any */

export async function createManualLiability(
  input: ManualLiabilityInput,
): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner

  const invalid = validateManualLiabilityInput(input)
  if (invalid) return { ok: false, error: invalid }

  const supabase = await createClient()
  const { error } = await supabase
    .from("pt_manual_liabilities")
    .insert({ user_id: owner.userId, ...rowPayload(input) })

  if (error) {
    return { ok: false, error: `Couldn't save the liability: ${error.message}` }
  }

  revalidatePath("/")
  return { ok: true }
}

export async function updateManualLiability(
  id: string,
  input: ManualLiabilityInput,
): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner

  const invalid = validateManualLiabilityInput(input)
  if (invalid) return { ok: false, error: invalid }

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("pt_manual_liabilities")
    .update({ ...rowPayload(input), updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("id")

  if (error) {
    return { ok: false, error: `Couldn't update the liability: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return { ok: false, error: "Liability not found — it may have been removed." }
  }

  revalidatePath("/")
  return { ok: true }
}

export async function deleteManualLiability(id: string): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("pt_manual_liabilities")
    .delete()
    .eq("id", id)
    .select("id")

  if (error) {
    return { ok: false, error: `Couldn't delete the liability: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return { ok: false, error: "Liability not found — it may have been removed." }
  }

  revalidatePath("/")
  return { ok: true }
}
