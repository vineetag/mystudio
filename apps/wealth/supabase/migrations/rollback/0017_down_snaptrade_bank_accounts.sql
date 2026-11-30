-- Rollback 0017. Deposit and credit accounts synced via SnapTrade go back to
-- appearing as empty investment accounts; balances return on a re-apply + sync.
alter table pt_accounts
  drop constraint if exists pt_accounts_bank_type_needs_balance;
alter table pt_accounts
  drop column if exists bank_type,
  drop column if exists snaptrade_category,
  drop column if exists balance,
  drop column if exists balance_currency,
  drop column if exists balance_as_of,
  drop column if exists balance_synced_at;
