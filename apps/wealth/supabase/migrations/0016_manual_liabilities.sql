-- pt_manual_liabilities — debts with no bank connection behind them, typed in
-- by the owner. The motivating case is a partnership: an LLC holds rental
-- property, the mortgage sits on the LLC, and the owner is liable for their
-- partnership share. SimpleFIN never sees those accounts, so without this the
-- debt is simply missing from net worth.
--
-- Deliberately NOT a row in pt_bank_accounts: that table is keyed on
-- simplefin_account_id and its sync reconciler flags any row the feed stops
-- returning as disconnected (migration 0015). A manual row would be flagged on
-- the very next sync. Separate table, separate module, folded together only at
-- the aggregation layer.
--
-- Two numbers per line item, not one:
--   full_balance   — the whole outstanding mortgage, as the lender states it
--   ownership_pct  — the owner's share of it (50 for a two-partner LLC)
-- The amount counted against net worth is the product. Storing both keeps the
-- yearly balance update a straight copy from the statement with no mental
-- math, and lets the UI show "50% of $420,000" instead of a bare number whose
-- provenance is lost.
--
-- Household model mirrors pt_accounts (migration 0013): rows carry user_id,
-- and RLS scopes them to the allowlisted owner household so either spouse
-- sees and edits the same set.

create table pt_manual_liabilities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- What the line item is: "Oakwood Dr — mortgage".
  name text not null check (char_length(trim(name)) between 1 and 120),
  -- Who it's owed to. Optional, and used as the grouping heading in the UI the
  -- same way institution_name groups synced accounts.
  lender text check (lender is null or char_length(trim(lender)) <= 120),
  liability_type text not null default 'mortgage'
    check (liability_type in ('mortgage', 'loan', 'credit_card')),
  -- Full outstanding balance owed to the lender, always a positive number.
  -- (pt_bank_accounts carries SimpleFIN's negative-means-owed convention;
  -- that's a quirk of the feed, not something worth reproducing by hand.)
  full_balance numeric not null check (full_balance >= 0),
  -- The owner's share of full_balance, in percent. 100 = solely liable.
  ownership_pct numeric not null default 100
    check (ownership_pct > 0 and ownership_pct <= 100),
  -- Date the balance was accurate, from the statement it was copied off.
  as_of date,
  notes text check (notes is null or char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index pt_manual_liabilities_user_idx on pt_manual_liabilities (user_id);

alter table pt_manual_liabilities enable row level security;

-- Read/update/delete follow household membership; insert stays
-- self-attributed, exactly as pt_accounts does.
create policy "Household owners can read manual liabilities"
  on pt_manual_liabilities for select
  to authenticated
  using (public.pt_is_owner() and user_id in (select public.pt_owner_uids()));

create policy "Owners can insert their own manual liabilities"
  on pt_manual_liabilities for insert
  to authenticated
  with check (public.pt_is_owner() and user_id = (select auth.uid()));

create policy "Owners can update household manual liabilities"
  on pt_manual_liabilities for update
  to authenticated
  using (public.pt_is_owner() and user_id in (select public.pt_owner_uids()))
  with check (public.pt_is_owner() and user_id in (select public.pt_owner_uids()));

create policy "Owners can delete household manual liabilities"
  on pt_manual_liabilities for delete
  to authenticated
  using (public.pt_is_owner() and user_id in (select public.pt_owner_uids()));
