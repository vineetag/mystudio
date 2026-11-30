"use server"

import { revalidatePath } from "next/cache"
import { createClient } from "@/lib/db"
import type { ActionResult } from "@/lib/action-result"
import { requireOwner } from "@/modules/auth"
import type { BankAccountType } from "@/modules/bank-accounts/types"
import { BANK_TYPE_OPTIONS } from "./labels"
import type { AccountType } from "./types"

const ACCOUNT_TYPES: AccountType[] = [
  "taxable",
  "401k",
  "roth_ira",
  "brokerage_link",
]

export interface AccountInput {
  name: string
  broker: string
  accountType: AccountType
  /** Set to file a SnapTrade account under Cash or Liabilities. */
  bankType?: BankAccountType | null
}

function isBankType(value: unknown): value is BankAccountType {
  return BANK_TYPE_OPTIONS.some(([type]) => type === value)
}

/** Why this account can't hold a bank type, or null when it can. */
async function bankTypeBlocker(
  supabase: Awaited<ReturnType<typeof createClient>>,
  id: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("pt_accounts")
    .select("source, balance")
    .eq("id", id)
    .maybeSingle()
  if (error) return `Couldn't read the account: ${error.message}`
  if (!data) return "Account not found — it may have been deleted."
  if (data.source !== "snaptrade") {
    return "Only accounts synced via SnapTrade can be set to a bank type — manual accounts have no synced balance."
  }
  if (data.balance === null) {
    return "This account has no synced balance yet — use Sync now under Connected brokerages, then try again."
  }
  return null
}

function validateAccountInput(input: AccountInput): string | null {
  const name = input.name.trim()
  const broker = input.broker.trim()
  if (name.length < 1 || name.length > 100) {
    return "Account name must be between 1 and 100 characters."
  }
  if (broker.length < 1 || broker.length > 100) {
    return "Broker must be between 1 and 100 characters."
  }
  if (!ACCOUNT_TYPES.includes(input.accountType)) {
    return `Account type must be one of: ${ACCOUNT_TYPES.join(", ")}.`
  }
  if (input.bankType && !isBankType(input.bankType)) {
    return `Bank account type must be one of: ${BANK_TYPE_OPTIONS.map(([type]) => type).join(", ")}.`
  }
  return null
}

export async function createAccount(input: AccountInput): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner

  const invalid = validateAccountInput(input)
  if (invalid) return { ok: false, error: invalid }

  const supabase = await createClient()
  const { error } = await supabase.from("pt_accounts").insert({
    user_id: owner.userId,
    name: input.name.trim(),
    broker: input.broker.trim(),
    account_type: input.accountType,
    source: "manual",
  })

  if (error) {
    return { ok: false, error: `Couldn't create the account: ${error.message}` }
  }

  revalidatePath("/accounts")
  revalidatePath("/")
  return { ok: true }
}

export async function updateAccount(
  id: string,
  input: AccountInput,
): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner

  const invalid = validateAccountInput(input)
  if (invalid) return { ok: false, error: invalid }

  const supabase = await createClient()
  if (input.bankType) {
    const blocker = await bankTypeBlocker(supabase, id)
    if (blocker) return { ok: false, error: blocker }
  }
  const { data, error } = await supabase
    .from("pt_accounts")
    .update({
      name: input.name.trim(),
      broker: input.broker.trim(),
      account_type: input.accountType,
      ...(input.bankType !== undefined ? { bank_type: input.bankType } : {}),
    })
    .eq("id", id)
    .select("id")

  if (error) {
    return { ok: false, error: `Couldn't update the account: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return { ok: false, error: "Account not found — it may have been deleted." }
  }

  revalidatePath("/accounts")
  revalidatePath("/")
  return { ok: true }
}

/** Dashboard type-badge correction for a bank account synced via SnapTrade. */
export async function setAccountBankType(
  id: string,
  bankType: BankAccountType,
): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner
  if (!isBankType(bankType)) {
    return {
      ok: false,
      error: `Bank account type must be one of: ${BANK_TYPE_OPTIONS.map(([type]) => type).join(", ")}.`,
    }
  }

  const supabase = await createClient()
  const blocker = await bankTypeBlocker(supabase, id)
  if (blocker) return { ok: false, error: blocker }

  const { data, error } = await supabase
    .from("pt_accounts")
    .update({ bank_type: bankType })
    .eq("id", id)
    .select("id")
  if (error) {
    return { ok: false, error: `Couldn't update the account type: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return { ok: false, error: "Account not found — it may have been deleted." }
  }

  revalidatePath("/accounts")
  revalidatePath("/")
  return { ok: true }
}

/**
 * Hides or unhides an account. Hidden accounts drop out of the dashboard,
 * the portfolio total, and daily snapshots, but stay editable on /accounts.
 */
export async function setAccountHidden(
  id: string,
  hidden: boolean,
): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("pt_accounts")
    .update({ hidden })
    .eq("id", id)
    .select("id")

  if (error) {
    return {
      ok: false,
      error: `Couldn't ${hidden ? "hide" : "unhide"} the account: ${error.message}`,
    }
  }
  if (!data || data.length === 0) {
    return { ok: false, error: "Account not found — it may have been deleted." }
  }

  revalidatePath("/accounts")
  revalidatePath("/")
  return { ok: true }
}

/** Deletes the account and, via FK cascade, all its holdings. */
export async function deleteAccount(id: string): Promise<ActionResult> {
  const owner = await requireOwner()
  if (!owner.ok) return owner

  const supabase = await createClient()
  const { data, error } = await supabase
    .from("pt_accounts")
    .delete()
    .eq("id", id)
    .select("id")

  if (error) {
    return { ok: false, error: `Couldn't delete the account: ${error.message}` }
  }
  if (!data || data.length === 0) {
    return { ok: false, error: "Account not found — it may already be deleted." }
  }

  revalidatePath("/accounts")
  revalidatePath("/")
  return { ok: true }
}
