import { beforeEach, describe, expect, it, vi } from "vitest"

// Minimal stand-in for the service client: records pt_accounts writes.
const { writes, db, api } = vi.hoisted(() => ({
  writes: [] as { op: string; fields: Record<string, unknown> }[],
  db: { stored: [] as Record<string, unknown>[] },
  api: { accounts: [] as Record<string, unknown>[] },
}))

vi.mock("server-only", () => ({}))
vi.mock("./users", () => ({ getOrRegisterStUser: vi.fn() }))
vi.mock("./client", () => ({
  withSnapTradeRetry: (fn: () => unknown) => fn(),
  snapTradeErrorMessage: (error: unknown) => String(error),
  getSnapTradeClient: () => ({
    connections: {
      listBrokerageAuthorizations: async () => ({
        data: [{ id: "c1", brokerage: { display_name: "Fidelity" } }],
      }),
    },
    accountInformation: {
      listUserAccounts: async () => ({ data: api.accounts }),
      getUserAccountPositions: async () => ({ data: [] }),
      getUserAccountOrders: async () => ({ data: [] }),
      getUserAccountBalance: async () => ({ data: [] }),
    },
  }),
}))
vi.mock("@/lib/db", () => ({
  createServiceClient: () => ({
    from: (table: string) => {
      const write = (op: string) => (fields: Record<string, unknown>) => {
        if (table === "pt_accounts") writes.push({ op, fields })
        return builder
      }
      const builder = {
        select: () => builder,
        in: async () => ({ data: db.stored, error: null }),
        eq: () => builder,
        delete: () => builder,
        update: write("update"),
        upsert: write("upsert"),
        single: async () => ({ data: { id: "row1" }, error: null }),
        then: (resolve: (value: unknown) => void) => resolve({ data: null, error: null }),
      }
      return builder
    },
  }),
}))

import { syncSnapTradeHoldings } from "./sync"

const brokerage = {
  id: "a1",
  brokerage_authorization: "c1",
  name: "BrokerageLink Roth",
  institution_name: "Fidelity",
  account_category: "INVESTMENT",
  balance: { total: { amount: 100, currency: "USD" } },
}

function sync() {
  return syncSnapTradeHoldings("u1", { stUserId: "s1", stUserSecret: "x" })
}

describe("account name and broker on sync", () => {
  beforeEach(() => {
    writes.length = 0
    db.stored = []
    api.accounts = [brokerage]
  })

  it("seeds both on first sync", async () => {
    expect((await sync()).accounts).toBe(1)
    expect(writes).toHaveLength(1)
    expect(writes[0].op).toBe("upsert")
    expect(writes[0].fields).toMatchObject({ name: "BrokerageLink Roth", broker: "Fidelity" })
  })

  it.each([null, "savings"])("leaves both alone on re-sync (bank_type %s)", async (bankType) => {
    db.stored = [
      { snaptrade_account_id: "a1", snaptrade_category: "INVESTMENT", bank_type: bankType },
    ]
    expect((await sync()).accounts).toBe(1)
    expect(writes).toHaveLength(1)
    expect(writes[0].op).toBe("update")
    expect(writes[0].fields).toMatchObject({ balance: 100 })
    expect(writes[0].fields).not.toHaveProperty("name")
    expect(writes[0].fields).not.toHaveProperty("broker")
  })
})
