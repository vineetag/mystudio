import type { ManualLiability } from "./types"

/**
 * Fabricated manual liabilities for demo mode. RLS keeps real
 * pt_manual_liabilities rows owner-only (demo reads return []), so the demo
 * dashboard serves this fixture instead — same arrangement as
 * modules/bank-accounts/demo-data.
 *
 * Deliberately a partnership case: it's the whole reason the feature exists,
 * and a 50% share is what makes the "half of the full balance" display legible
 * at a glance.
 */

type DemoLiabilitySeed = Pick<
  ManualLiability,
  "name" | "lender" | "liabilityType" | "fullBalance" | "ownershipPct" | "notes"
>

const DEMO_LIABILITY_SEEDS: DemoLiabilitySeed[] = [
  {
    name: "Oakwood Dr — mortgage",
    lender: "Wells Fargo",
    liabilityType: "mortgage",
    fullBalance: 418_500,
    ownershipPct: 50,
    notes: "Rental property held by the LLC; 50/50 partnership.",
  },
  {
    name: "Maple St — mortgage",
    lender: "Wells Fargo",
    liabilityType: "mortgage",
    fullBalance: 326_750,
    ownershipPct: 50,
    notes: "Rental property held by the LLC; 50/50 partnership.",
  },
]

/** Demo liabilities with recent-looking timestamps, computed per call. */
export function getDemoManualLiabilities(): ManualLiability[] {
  const now = Date.now()
  const asOf = new Date(now - 12 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  return DEMO_LIABILITY_SEEDS.map((seed, index) => ({
    id: `demo-liability-${index}`,
    ...seed,
    asOf,
    createdAt: new Date(now - 180 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(now - 12 * 24 * 60 * 60 * 1000).toISOString(),
  }))
}
