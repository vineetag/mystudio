import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import { isSameOrigin } from "@/lib/same-origin"
import { requireOwner } from "@/modules/auth"
import { syncBankAccountsManually } from "@/modules/bank-accounts"

export const dynamic = "force-dynamic"
export const maxDuration = 60

/** Owner-triggered SimpleFIN sync. A route so it outlives the page (see api/snaptrade/sync). */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { ok: false, error: "Sync must be started from OneFolio itself — open the dashboard and try again." },
      { status: 403 },
    )
  }

  const owner = await requireOwner()
  if (!owner.ok) return NextResponse.json(owner, { status: 401 })

  const result = await syncBankAccountsManually()
  if (result.ok) revalidatePath("/")
  // The body carries the outcome — a cooldown refusal isn't a server failure.
  return NextResponse.json(result)
}
