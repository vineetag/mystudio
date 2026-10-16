-- Rollback 0016. Destructive: manually entered liabilities have no upstream
-- source to re-sync from, so dropping the table loses them permanently.
-- Export the rows before running this.
drop table if exists pt_manual_liabilities;
