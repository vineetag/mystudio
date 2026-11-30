export default function ReleaseNotesPage() {
  return (
    <main className="mx-auto max-w-3xl px-8 py-16">
      <h1 className="text-3xl font-bold">Release Notes</h1>
      <div className="mt-8 space-y-8">
        <section>
          <h2 className="text-lg font-semibold">v0.6.3 — November 2026</h2>
          <p className="mt-2 text-muted-foreground">
            Manual syncs run in the background.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              You can move between pages while a brokerage or bank sync is
              running. Data refreshes when it finishes, and the result is shown
              next to the sync button.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.6.2 — November 2026</h2>
          <p className="mt-2 text-muted-foreground">
            Account name and broker edits now stick.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              Syncing no longer resets the name or broker you set on a SnapTrade
              account. Names changed before this release need to be entered
              again. Later renames at the brokerage are not picked up
              automatically.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.6.1 — November 2026</h2>
          <p className="mt-2 text-muted-foreground">
            Brokerage totals now include uninvested cash.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              Cash in accounts synced via SnapTrade counts toward Investments
              and net worth. Money-market funds are not counted twice.
            </li>
            <li>
              Buys that haven&rsquo;t settled no longer inflate the total. Until
              the money-market fund is debited, the account shows the
              difference as a negative line.
            </li>
            <li>
              Daily, weekly, and monthly changes include a one-time step from
              this correction. The performance chart does not.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.6.0 — November 2026</h2>
          <p className="mt-2 text-muted-foreground">
            Bank accounts and cards from brokerages land in the right place.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              Checking, savings, and credit card accounts synced via SnapTrade
              now appear under Cash or Liabilities with their balance, and count
              toward net worth. Previously they showed as empty investment
              accounts.
            </li>
            <li>
              If an account is filed wrong, change its type on the dashboard
              or the Accounts page. Later syncs keep your choice.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.5.0 — October 2026</h2>
          <p className="mt-2 text-muted-foreground">
            Manual liabilities: debts no bank connection can see.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              Enter a liability by hand as its own line item — a mortgage held by
              a partnership, a private loan, anything your linked banks
              don&rsquo;t report. It lands on the Liabilities tab beside the
              synced accounts and subtracts from net worth the same way.
            </li>
            <li>
              Partial ownership is first-class: record the full balance the
              lender states plus your share of it. A 50% partner in an LLC
              mortgage sees &ldquo;50% of $418,500&rdquo; on the card and only
              half counted against net worth — so the figure stays checkable
              against the statement it came from.
            </li>
            <li>
              The Liabilities stat row now spans both sources, and its credit-card
              and mortgage totals add up to the total owed.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.4.0 — July 2026</h2>
          <p className="mt-2 text-muted-foreground">
            A visual analyzer: four charts over the holdings you already track.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              Allocation donut — your value split by industry sector, or by asset
              class. Symbols the data provider can&rsquo;t classify (mutual funds,
              collective trusts) share one honest &ldquo;Unclassified&rdquo; bucket
              rather than being guessed into a sector.
            </li>
            <li>
              Position-size treemap — every holding drawn to scale, so the
              positions that actually move the portfolio are obvious at a glance.
            </li>
            <li>
              Per-ticker account split — for any ticker held in more than one
              account, how much of it sits where. Answers &ldquo;how much of my
              GOOG is in the 401k?&rdquo; without arithmetic.
            </li>
            <li>
              Projected dividend income — value × current yield per holding, over
              the next 12 months. Not a payment schedule: ex-dividend and pay
              dates aren&rsquo;t on our data plan, so we show the annual figure
              rather than invent months.
            </li>
            <li>
              Every chart names what it left out — holdings with no live price,
              and symbols with no dividend data are listed under the chart
              instead of being silently dropped.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.3.0 — July 2026</h2>
          <p className="mt-2 text-muted-foreground">
            AI analysis, with the cost shown before every run.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              Analyze a single holding, your whole portfolio, or research a ticker you
              don&rsquo;t own — each answer is built from your live figures, not guessed.
            </li>
            <li>
              Every run quotes its maximum cost before it starts, and a hard monthly
              spend cap refuses runs that would breach it. Past runs are listed with
              what each one cost.
            </li>
            <li>
              Three model tiers, cheapest by default, so a quick read on one position
              costs a fraction of a cent.
            </li>
            <li>
              Prompt wording is editable in Admin and takes effect on the next run — no
              deploy needed.
            </li>
            <li>
              Demo mode returns worked example analyses and never calls a paid API.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.2.0 — July 2026</h2>
          <p className="mt-2 text-muted-foreground">
            Cryptocurrency support across the whole portfolio.
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-muted-foreground">
            <li>
              Crypto holdings (Bitcoin, Ethereum, Solana, Dogecoin, and 20+
              other coins) are now priced live from Coinbase spot data instead
              of showing as unavailable or matching an unrelated stock ticker.
            </li>
            <li>
              Crypto positions display the correct coin name and logo — SOL
              means Solana, not the equity that shares its ticker.
            </li>
            <li>
              Holdings imported from brokerages are tagged as crypto
              automatically, so pricing routes to the right data source.
            </li>
            <li>
              The demo portfolio now includes a crypto account, so you can see
              coin pricing without signing in.
            </li>
            <li>
              Fixed background jobs (symbol-name lookups and daily portfolio
              snapshots on dashboard visits) that were silently failing.
            </li>
          </ul>
        </section>
        <section>
          <h2 className="text-lg font-semibold">v0.1.0 — June 2026</h2>
          <p className="mt-2 text-muted-foreground">Initial launch of Wealth Tracker.</p>
        </section>
      </div>
    </main>
  )
}
