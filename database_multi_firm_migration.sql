-- Multi-Firm Feature Migration
-- Adds firm_id columns to invoices and received_invoices tables
-- These columns are OPTIONAL to maintain backward compatibility

-- 1. Add firm_id to invoices table (nullable for backward compatibility)
ALTER TABLE invoices 
ADD COLUMN firm_id INT NULL DEFAULT NULL AFTER client_id,
ADD INDEX idx_invoices_firm_id (firm_id);

-- 2. Add firm_id to received_invoices table (nullable for backward compatibility)
ALTER TABLE received_invoices 
ADD COLUMN firm_id INT NULL DEFAULT NULL AFTER vendor_name,
ADD INDEX idx_received_invoices_firm_id (firm_id);

-- Notes:
-- - firm_id is NULL by default, so existing records remain unchanged
-- - The application will work normally with or without firm_id
-- - Indexes added for better query performance when filtering by firm
