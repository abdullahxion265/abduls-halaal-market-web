-- Upgrade a Phase 3/4 database. Run once in phpMyAdmin (SQL tab) with the halaal_market database selected.
USE halaal_market;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancel_note VARCHAR(100) NULL;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS transport_fee DECIMAL(12,2) NULL;
