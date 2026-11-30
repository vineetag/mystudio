-- Rollback 0018. Values return on a re-apply + sync.
alter table pt_accounts
  drop column if exists uninvested_cash;
