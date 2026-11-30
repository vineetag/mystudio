import { NextResponse } from "next/server"
import { revalidatePath } from "next/cache"
import type { ActionResultWith } from "@/lib/action-result"
import { isSameOrigin } from "@/lib/same-origin"
import { requireOwner } from "@/modules/auth"
import {
  getOrRegisterStUser,
  isSnapTradeConfigured,
  snapTradeErrorMessage,
  syncSnapTradeHoldings,
  type SyncReport,
} from "@/modules/snaptrade"

export const dynamic = "force-dynamic"
// Same window as the cron: one sync walks every connection and account.
export const maxDuration = 300

function respond(result: ActionResultWith<SyncReport>, status = 200) {
  return NextResponse.json(result, { status })
}

/**
 * Owner-triggered sync. A route rather than a server action: Next discards a
 * pending action's refresh when the user navigates, and the sync must outlive
 * the page that started it.
 */
export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return respond(
      { ok: false, error: "Sync must be started from OneFolio itself — open the Accounts page and try again." },
      403,
    )
  }

  const owner = await requireOwner()
  if (!owner.ok) return respond(owner, 401)

  if (!isSnapTradeConfigured()) {
    return respond(
      {
        ok: false,
        error:
          "SnapTrade isn't configured on this deployment — set SNAPTRADE_CLIENT_ID and SNAPTRADE_CONSUMER_KEY.",
      },
      503,
    )
  }

  try {
    const stUser = await getOrRegisterStUser(owner.userId)
    const report = await syncSnapTradeHoldings(owner.userId, stUser)
    revalidatePath("/accounts")
    revalidatePath("/")
    return respond({ ok: true, data: report })
  } catch (error) {
    return respond({ ok: false, error: snapTradeErrorMessage(error) }, 502)
  }
}
