"use client"

import { useState, useTransition } from "react"
import { CreditCard, Home, Landmark, type LucideIcon } from "lucide-react"
// Server actions and leaf types only — server-only query code stays behind the
// module index (same convention as components/cash-accounts).
import {
  createManualLiability,
  deleteManualLiability,
  updateManualLiability,
} from "@/modules/manual-liabilities/actions"
import {
  MANUAL_LIABILITY_TYPES,
  MANUAL_LIABILITY_TYPE_LABELS,
  ownerShare,
  type ManualLiability,
  type ManualLiabilityInput,
  type ManualLiabilityType,
} from "@/modules/manual-liabilities/types"
import { formatMoney, formatPlainDate } from "@/lib/format"
import { BrokerLogo } from "@/components/broker-logo"

// Warm tints only — these are all debts, so the cash-vs-liability colour split
// the bank cards use doesn't apply. Mortgages get their own glyph because the
// partnership case is the whole reason this surface exists.
const TYPE_PILL_STYLES: Record<ManualLiabilityType, string> = {
  mortgage: "border-rose-200 bg-rose-50 text-rose-900",
  loan: "border-rose-200 bg-rose-50 text-rose-900",
  credit_card: "border-amber-200 bg-amber-50 text-amber-900",
}

const TYPE_ICONS: Record<ManualLiabilityType, LucideIcon> = {
  mortgage: Home,
  loan: Landmark,
  credit_card: CreditCard,
}

const INPUT_CLASS =
  "min-h-12 w-full rounded-md border border-rule bg-white px-3 text-base outline-none focus:border-moss"
const LABEL_CLASS = "flex flex-col gap-1 text-xs font-medium text-ink/60"

type FormFields = {
  name: string
  lender: string
  liabilityType: ManualLiabilityType
  fullBalance: string
  ownershipPct: string
  asOf: string
  notes: string
}

function fieldsFrom(liability: ManualLiability | null): FormFields {
  if (!liability) {
    return {
      name: "",
      lender: "",
      liabilityType: "mortgage",
      fullBalance: "",
      ownershipPct: "100",
      asOf: "",
      notes: "",
    }
  }
  return {
    name: liability.name,
    lender: liability.lender ?? "",
    liabilityType: liability.liabilityType,
    fullBalance: String(liability.fullBalance),
    ownershipPct: String(liability.ownershipPct),
    asOf: liability.asOf ?? "",
    notes: liability.notes ?? "",
  }
}

function inputFrom(fields: FormFields): ManualLiabilityInput {
  return {
    name: fields.name,
    lender: fields.lender,
    liabilityType: fields.liabilityType,
    // Blank parses to NaN, which validation rejects by name — "must be a
    // number" beats a silent 0.
    fullBalance: fields.fullBalance.trim() === "" ? Number.NaN : Number(fields.fullBalance),
    ownershipPct: fields.ownershipPct.trim() === "" ? Number.NaN : Number(fields.ownershipPct),
    asOf: fields.asOf.trim() === "" ? null : fields.asOf,
    notes: fields.notes,
  }
}

/**
 * Add/edit form for one line item. Shared by both paths so the field set, the
 * validation messages, and the live share preview can't drift apart.
 *
 * The preview is the point of the two-number model: typing a full mortgage
 * balance and a 50% share shows the $210k that will actually hit net worth,
 * before saving.
 */
function LiabilityForm({
  liability,
  onDone,
  onCancel,
}: {
  liability: ManualLiability | null
  onDone: () => void
  onCancel: () => void
}) {
  const [fields, setFields] = useState<FormFields>(() => fieldsFrom(liability))
  const [error, setError] = useState("")
  const [isPending, startTransition] = useTransition()

  function set<K extends keyof FormFields>(key: K, value: FormFields[K]) {
    setFields((current) => ({ ...current, [key]: value }))
  }

  const balance = Number(fields.fullBalance)
  const pct = Number(fields.ownershipPct)
  const previewable =
    fields.fullBalance.trim() !== "" &&
    Number.isFinite(balance) &&
    Number.isFinite(pct) &&
    pct > 0 &&
    pct <= 100
  const previewShare = Math.round(balance * pct) / 100

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    const input = inputFrom(fields)
    startTransition(async () => {
      const result = liability
        ? await updateManualLiability(liability.id, input)
        : await createManualLiability(input)
      if (!result.ok) {
        setError(result.error)
        return
      }
      onDone()
    })
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-lg border border-rule bg-white/70 px-4 py-4"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className={`${LABEL_CLASS} sm:col-span-2`}>
          What you owe on
          <input
            required
            value={fields.name}
            onChange={(event) => set("name", event.target.value)}
            placeholder="Oakwood Dr — mortgage"
            className={INPUT_CLASS}
          />
        </label>
        <label className={LABEL_CLASS}>
          Lender (optional)
          <input
            value={fields.lender}
            onChange={(event) => set("lender", event.target.value)}
            placeholder="Wells Fargo"
            className={INPUT_CLASS}
          />
        </label>
        <label className={LABEL_CLASS}>
          Type
          <select
            value={fields.liabilityType}
            onChange={(event) =>
              set("liabilityType", event.target.value as ManualLiabilityType)
            }
            className={`${INPUT_CLASS} cursor-pointer`}
          >
            {MANUAL_LIABILITY_TYPES.map((value) => (
              <option key={value} value={value}>
                {MANUAL_LIABILITY_TYPE_LABELS[value]}
              </option>
            ))}
          </select>
        </label>
        <label className={LABEL_CLASS}>
          Full balance remaining
          <input
            required
            inputMode="decimal"
            value={fields.fullBalance}
            onChange={(event) => set("fullBalance", event.target.value)}
            placeholder="418500"
            className={`${INPUT_CLASS} text-right tabular-nums`}
          />
        </label>
        <label className={LABEL_CLASS}>
          Your share (%)
          <input
            required
            inputMode="decimal"
            value={fields.ownershipPct}
            onChange={(event) => set("ownershipPct", event.target.value)}
            placeholder="50"
            className={`${INPUT_CLASS} text-right tabular-nums`}
          />
        </label>
        <label className={LABEL_CLASS}>
          Balance as of (optional)
          <input
            type="date"
            value={fields.asOf}
            onChange={(event) => set("asOf", event.target.value)}
            className={INPUT_CLASS}
          />
        </label>
        <label className={LABEL_CLASS}>
          Notes (optional)
          <input
            value={fields.notes}
            onChange={(event) => set("notes", event.target.value)}
            placeholder="LLC rental, 50/50 partnership"
            className={INPUT_CLASS}
          />
        </label>
      </div>

      <p className="text-sm tabular-nums text-ink/70" aria-live="polite">
        {previewable ? (
          <>
            Counts against net worth:{" "}
            <span className="font-medium text-ink">−{formatMoney(previewShare)}</span>
            {pct !== 100 && (
              <span className="text-ink/50">
                {" "}
                ({pct}% of {formatMoney(balance)})
              </span>
            )}
          </>
        ) : (
          <span className="text-ink/50">
            Enter the full balance and your share to see what it subtracts.
          </span>
        )}
      </p>

      {error && (
        <p
          role="alert"
          className="rounded-md border border-red-200 bg-red-50 p-2 text-sm text-red-800"
        >
          {error}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="min-h-12 cursor-pointer rounded-md bg-ink px-4 text-sm font-medium text-white disabled:cursor-default disabled:opacity-60"
        >
          {isPending ? "Saving…" : liability ? "Save changes" : "Add liability"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={isPending}
          className="min-h-12 cursor-pointer rounded-md border border-rule px-4 text-sm font-medium text-ink/70 hover:text-ink disabled:cursor-default disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  )
}

/** One line item at rest, with the owner's edit/delete affordances. */
function LiabilityCard({
  liability,
  canManage,
  onEdit,
}: {
  liability: ManualLiability
  canManage: boolean
  onEdit: () => void
}) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState("")
  const [isPending, startTransition] = useTransition()
  const Icon = TYPE_ICONS[liability.liabilityType]
  const share = ownerShare(liability)

  function handleDelete() {
    // Two-tap confirm, matching the holdings editor — a native confirm()
    // dialog would block the extension-driven session and read as a jolt.
    if (!confirmingDelete) {
      setConfirmingDelete(true)
      return
    }
    setError("")
    startTransition(async () => {
      const result = await deleteManualLiability(liability.id)
      if (!result.ok) {
        setError(result.error)
        setConfirmingDelete(false)
      }
    })
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-rule bg-white/70 px-4 py-3">
      {/* Type leads as a category eyebrow on its own line — same reasoning as
          the synced cards: position stops depending on name length. */}
      <span
        className={`inline-flex self-start items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${TYPE_PILL_STYLES[liability.liabilityType]}`}
      >
        <Icon aria-hidden className="size-3.5 opacity-80" strokeWidth={2} />
        {MANUAL_LIABILITY_TYPE_LABELS[liability.liabilityType]}
      </span>
      <p className="font-medium text-ink">{liability.name}</p>
      <p className="font-display text-2xl font-medium tabular-nums text-ink">
        {formatMoney(share)}
        <span className="ml-1.5 text-sm font-normal text-ink/50">owed</span>
      </p>
      {/* The share is the number that moves net worth, but on its own it has no
          provenance — showing the full balance it came from is what makes it
          checkable against a statement. Suppressed at 100%, where it would
          just restate the figure above. */}
      {liability.ownershipPct !== 100 && (
        <p className="text-sm tabular-nums text-ink/60">
          {liability.ownershipPct}% of {formatMoney(liability.fullBalance)} full balance
        </p>
      )}
      <p className="text-sm text-ink/60">
        {liability.asOf
          ? `Balance as of ${formatPlainDate(liability.asOf)}`
          : "Entered manually — no statement date"}
      </p>
      {liability.notes && <p className="text-sm text-ink/50">{liability.notes}</p>}
      {canManage && (
        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={onEdit}
            className="min-h-12 cursor-pointer rounded-md border border-rule px-3 text-sm font-medium text-ink/70 hover:text-ink"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={handleDelete}
            onBlur={() => setConfirmingDelete(false)}
            disabled={isPending}
            className={`min-h-12 cursor-pointer rounded-md border border-rule px-3 text-sm font-medium text-ink/70 hover:text-ink disabled:cursor-default disabled:opacity-60 ${
              confirmingDelete ? "border-red-300 bg-red-50 text-red-800" : ""
            }`}
          >
            {isPending ? "Deleting…" : confirmingDelete ? "Confirm delete" : "Delete"}
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

function groupByLender(
  liabilities: ManualLiability[],
): [string | null, ManualLiability[]][] {
  const groups = new Map<string | null, ManualLiability[]>()
  for (const liability of liabilities) {
    const list = groups.get(liability.lender) ?? []
    list.push(liability)
    groups.set(liability.lender, list)
  }
  return [...groups.entries()]
}

/**
 * Manually entered liabilities — debts with no bank connection behind them
 * (the motivating case: an owner's share of mortgages held by a partnership
 * LLC). Sits beside the synced section on the Liabilities tab and feeds the
 * same net-worth subtraction.
 */
export function ManualLiabilitiesSection({
  liabilities,
  canManage,
}: {
  liabilities: ManualLiability[]
  canManage: boolean
}) {
  // One editor open at a time: "new" for the add form, an id for an edit.
  const [editing, setEditing] = useState<string | "new" | null>(null)

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-medium text-ink">
          Manual liabilities
        </h2>
        {canManage && editing !== "new" && (
          <button
            type="button"
            onClick={() => setEditing("new")}
            className="inline-flex min-h-12 cursor-pointer items-center gap-1.5 rounded-full border border-rule bg-white/70 px-4 text-xs font-medium text-ink/70 transition-opacity hover:text-ink"
          >
            Add liability
          </button>
        )}
      </div>

      {editing === "new" && (
        <LiabilityForm
          liability={null}
          onDone={() => setEditing(null)}
          onCancel={() => setEditing(null)}
        />
      )}

      {liabilities.length === 0 ? (
        <div className="rounded-lg border border-dashed border-rule p-8 text-center text-sm text-ink/70">
          {canManage
            ? "Nothing entered by hand yet. Use Add liability for debts no bank connection covers — a share of a partnership mortgage, a private loan, a balance you track off-statement."
            : "No manually entered liabilities."}
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {groupByLender(liabilities).map(([lender, group]) => (
            <div key={lender ?? "__none"} className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                {/* Same logo pipeline as banks and brokerages when a lender is
                    named; unnamed lenders get a plain heading instead. */}
                {lender && <BrokerLogo broker={lender} size={22} />}
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ink/60">
                  {lender ?? "No lender named"}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {group.map((liability) =>
                  editing === liability.id ? (
                    <LiabilityForm
                      key={liability.id}
                      liability={liability}
                      onDone={() => setEditing(null)}
                      onCancel={() => setEditing(null)}
                    />
                  ) : (
                    <LiabilityCard
                      key={liability.id}
                      liability={liability}
                      canManage={canManage}
                      onEdit={() => setEditing(liability.id)}
                    />
                  ),
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
