-- Database performance optimization indexes for Focus Media
-- Run these queries to improve database performance significantly

-- 1. Locations table indexes
CREATE INDEX idx_locatii_status ON locatii(status);
CREATE INDEX idx_locatii_city ON locatii(city);
CREATE INDEX idx_locatii_type ON locatii(type);
CREATE INDEX idx_locatii_client ON locatii(client);
CREATE INDEX idx_locatii_grup ON locatii(grup);
CREATE INDEX idx_locatii_compound ON locatii(status, city, type);

-- 2. Reservations table indexes
CREATE INDEX idx_rezervari_loc_id ON rezervari(loc_id);
CREATE INDEX idx_rezervari_client_id ON rezervari(client_id);
CREATE INDEX idx_rezervari_firma_id ON rezervari(firma_id);
CREATE INDEX idx_rezervari_dates ON rezervari(data_start, data_end);
CREATE INDEX idx_rezervari_approval_status ON rezervari(approval_status);
CREATE INDEX idx_rezervari_compound_dates ON rezervari(data_end, approval_status);

-- 3. Clients table indexes
CREATE INDEX idx_clienti_nume_client ON clienti(nume_client);
CREATE INDEX idx_clienti_nume_firma ON clienti(nume_firma);
CREATE INDEX idx_clienti_tip_client ON clienti(tip_client);
-- CREATE INDEX idx_clienti_firma_id ON clienti(firma_id); -- Column doesn't exist

-- 4. Invoices table indexes
CREATE INDEX idx_invoices_client_id ON invoices(client_id);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_issue_date ON invoices(issue_date);
CREATE INDEX idx_invoices_reservation_id ON invoices(reservation_id);
CREATE INDEX idx_invoices_overdue ON invoices(due_date, status);

-- 5. Received invoices table indexes
CREATE INDEX idx_received_invoices_due_date ON received_invoices(due_date);
CREATE INDEX idx_received_invoices_status ON received_invoices(status);
CREATE INDEX idx_received_invoices_location_id ON received_invoices(location_id);

-- 6. Users table indexes
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_comune ON users(comune(255)); -- TEXT column needs length

-- 7. Decoration tasks table indexes
CREATE INDEX idx_decoration_tasks_location_id ON decorations_tasks(location_id);
CREATE INDEX idx_decoration_tasks_assigned_to ON decorations_tasks(assigned_to);
CREATE INDEX idx_decoration_tasks_status ON decorations_tasks(status);
CREATE INDEX idx_decoration_tasks_completed_at ON decorations_tasks(completed_at);
CREATE INDEX idx_decoration_tasks_reservation_id ON decorations_tasks(reservation_id);

-- 8. Approvals table indexes
CREATE INDEX idx_approvals_status ON approvals(status);
CREATE INDEX idx_approvals_requested_by ON approvals(requested_by_id);
CREATE INDEX idx_approvals_approved_by ON approvals(approved_by_id);
CREATE INDEX idx_approvals_entity ON approvals(entity_type, entity_id);
CREATE INDEX idx_approvals_type ON approvals(type);

-- 9. Location downtime table indexes (table may not exist yet)
-- CREATE INDEX idx_location_downtime_location_id ON location_downtime(location_id);
-- CREATE INDEX idx_location_downtime_status ON location_downtime(status);
-- CREATE INDEX idx_location_downtime_dates ON location_downtime(start_date, end_date);

-- 10. Documents table indexes
CREATE INDEX idx_client_documents_client_id ON client_documents(client_id);
CREATE INDEX idx_client_documents_type ON client_documents(document_type);
CREATE INDEX idx_client_documents_upload_date ON client_documents(upload_date);

-- Performance analysis queries
-- Use these to check index usage and query performance

-- Check table sizes
SELECT 
    TABLE_NAME,
    TABLE_ROWS,
    ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) AS 'Size (MB)'
FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = DATABASE()
ORDER BY (DATA_LENGTH + INDEX_LENGTH) DESC;

-- Check index usage
SHOW INDEX FROM locatii;
SHOW INDEX FROM rezervari;
SHOW INDEX FROM clienti;
SHOW INDEX FROM invoices;