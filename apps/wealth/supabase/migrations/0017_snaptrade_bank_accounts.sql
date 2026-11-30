-- SnapTrade connections can return deposit accounts and credit lines alongside
-- brokerage accounts (Robinhood checking, savings, credit card). They were all
-- stored as investments, with no holdings and therefore no value.
--
-- These stay in pt_accounts rather than moving to pt_bank_accounts: that
-- table's SimpleFIN reconciler flags any row its feed doesn't return as
-- disconnected. Additive only; existing RLS policies already cover the columns.

alter table pt_accounts
  -- Null = investment account. Set = shown under Cash or Liabilities.
  add column bank_type text
    check (bank_type in ('checking', 'savings', 'credit_card', 'loan', 'unknown')),
  -- SnapTrade's account_category when the sync first classified the row.
  -- Null = not classified yet. The sync sets bank_type only while this is null,
  -- so an owner's correction is never overwritten.
  add column snaptrade_category text,
  -- Total account balance reported by SnapTrade. Negative = owed.
  add column balance numeric,
  add column balance_currency text,
  -- When the institution's data was accurate, and when we pulled it.
  add column balance_as_of timestamptz,
  add column balance_synced_at timestamptz;

alter table pt_accounts
  add constraint pt_accounts_bank_type_needs_balance
  check (
    bank_type is null
    or (source = 'snaptrade' and balance is not null and balance_synced_at is not null)
  );
