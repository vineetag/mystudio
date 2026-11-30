-- Cash sitting in a brokerage account, outside its holdings. Net of
-- money-market positions, which SnapTrade counts both as cash and as a position
-- (see modules/snaptrade/cash.ts). Negative = unsettled buys or margin.
-- Null = unknown: manual accounts, or not synced yet.
alter table pt_accounts
  add column uninvested_cash numeric;
