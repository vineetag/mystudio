"use client"

import { createContext, useContext, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import type { ActionResultWith } from "@/lib/action-result"
import type { BankSyncReport } from "@/modules/bank-accounts/types"
import type { SyncReport } from "@/modules/snaptrade/types"

interface SyncJob<T> {
  isSyncing: boolean
  /** Outcome of the last finished sync, until the next one or clearResult(). */
  result: ActionResultWith<T> | null
  startSync: () => Promise<void>
  clearResult: () => void
}

interface BackgroundSync {
  brokerage: SyncJob<SyncReport>
  bank: SyncJob<BankSyncReport>
}

const BackgroundSyncContext = createContext<BackgroundSync | null>(null)

async function requestSync<T>(url: string): Promise<ActionResultWith<T>> {
  let response: Response
  try {
    response = await fetch(url, { method: "POST" })
  } catch {
    return {
      ok: false,
      error:
        "Lost the connection during the sync. Check your network, then reload to see whether it finished.",
    }
  }
  try {
    return (await response.json()) as ActionResultWith<T>
  } catch {
    // Platform errors (e.g. a function timeout) aren't JSON.
    return {
      ok: false,
      error:
        response.status === 504
          ? "The sync hit the server time limit, so some accounts may not have updated. Try again in a few minutes."
          : `The sync failed with server error ${response.status}. Try again in a few minutes.`,
    }
  }
}

/**
 * Deliberately not useTransition: React holds back router navigations until a
 * pending async transition settles, which froze every link while a sync ran.
 */
function useSyncJob<T>(url: string): SyncJob<T> {
  const router = useRouter()
  const inFlight = useRef(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [result, setResult] = useState<ActionResultWith<T> | null>(null)

  async function startSync() {
    if (inFlight.current) return
    inFlight.current = true
    setIsSyncing(true)
    setResult(null)
    const outcome = await requestSync<T>(url)
    inFlight.current = false
    setResult(outcome)
    setIsSyncing(false)
    // Refresh even on failure: some accounts may have synced before it.
    router.refresh()
  }

  return { isSyncing, result, startSync, clearResult: () => setResult(null) }
}

/** Lives in the root layout so a sync survives navigation. */
export function BackgroundSyncProvider({ children }: { children: React.ReactNode }) {
  const brokerage = useSyncJob<SyncReport>("/api/snaptrade/sync")
  const bank = useSyncJob<BankSyncReport>("/api/bank-accounts/sync")

  return (
    <BackgroundSyncContext.Provider value={{ brokerage, bank }}>
      {children}
    </BackgroundSyncContext.Provider>
  )
}

function useBackgroundSync(): BackgroundSync {
  const value = useContext(BackgroundSyncContext)
  if (!value) {
    throw new Error("Sync hooks must be used inside BackgroundSyncProvider")
  }
  return value
}

export function useBrokerageSync(): SyncJob<SyncReport> {
  return useBackgroundSync().brokerage
}

export function useBankSync(): SyncJob<BankSyncReport> {
  return useBackgroundSync().bank
}
