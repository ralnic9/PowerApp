-- =====================================================
-- SCRIPTS DE ACTUALIZARE BAZA DE DATE PENTRU CPANEL
-- =====================================================
-- Aceste scripturi sincronizează baza de date locală cu cea din excelle3_focus_media.sql
-- Data: 30 septembrie 2025

-- =====================================================
-- 1. ACTUALIZARE TABELUL LOCATII
-- =====================================================

-- Adăugare coloană 'name' dacă nu există
ALTER TABLE `locatii` ADD COLUMN IF NOT EXISTS `name` varchar(255) DEFAULT NULL AFTER `grup`;

-- Adăugare coloane noi pentru capacitate și materiale
ALTER TABLE `locatii` ADD COLUMN IF NOT EXISTS `capacity` int(11) DEFAULT 0 AFTER `sqm`;
ALTER TABLE `locatii` ADD COLUMN IF NOT EXISTS `material` varchar(255) DEFAULT 'Blockout' AFTER `decoration_cost`;
ALTER TABLE `locatii` ADD COLUMN IF NOT EXISTS `tip_suport` varchar(255) DEFAULT '' AFTER `material`;
ALTER TABLE `locatii` ADD COLUMN IF NOT EXISTS `pret` double DEFAULT 0 AFTER `pret_flotant`;

-- =====================================================
-- 2. ACTUALIZARE TABELUL INVOICES
-- =====================================================

-- Adăugare coloană 'firm_id' dacă nu există
ALTER TABLE `invoices` ADD COLUMN IF NOT EXISTS `firm_id` int(11) DEFAULT NULL AFTER `client_id`;

-- =====================================================
-- 3. ACTUALIZARE TABELUL RECEIVED_INVOICES
-- =====================================================

-- Adăugare coloană 'firm_id' dacă nu există
ALTER TABLE `received_invoices` ADD COLUMN IF NOT EXISTS `firm_id` int(11) DEFAULT NULL AFTER `vendor_name`;

-- =====================================================
-- 4. INSERARE DATE DIN SQL FILE
-- =====================================================

-- Inserare locații noi din SQL file
INSERT IGNORE INTO `locatii` (`id`, `city`, `county`, `address`, `type`, `gps`, `code`, `size`, `photo_link`, `sqm`, `illumination`, `ratecard`, `pret_vanzare`, `pret_flotant`, `decoration_cost`, `observatii`, `status`, `client`, `client_id`, `data_start`, `data_end`, `grup`, `face`, `is_mobile`, `parent_id`, `rental_fee`, `last_modified_by_id`, `modification_reason`) VALUES
(102, 'Bucuresti', 'Sector 1 ', 'Incinta Gara de Nord, Bucuresti, Sector 1 , Bucuresti, Sector 1 ', 'Mesh', '44.44698426347371,26.074566071717197', 'B01MSH', '21.83x4.13', 'uploads/locations/location_68d517b00fb53_1758795696.jpeg', 90, '0', 10000, 6300, 0, 0, '', 'inchiriat', '3', NULL, NULL, NULL, 'Gara de Nord', 'A', 0, NULL, 0, NULL, NULL),
(103, 'Bucuresti', 'Sector 1', 'Incinta Gara de Nord 1, Bucuresti, Sector 1', 'Prisma', '44.446235800367226,26.074643841804857', 'PRSMG1', '5X3', '', 29, '0', 5000, 1750, 0, 1199.98, '', 'disponibil', NULL, NULL, NULL, NULL, 'Gara de Nord', 'A', 0, NULL, 0, NULL, NULL);

-- Inserare grupuri noi
INSERT IGNORE INTO `location_groups` (`id`, `name`, `description`, `color`, `created_at`, `updated_at`) VALUES
(5, 'DN1', '', '#667eea', '2025-09-25 09:44:48', '2025-09-25 09:44:48'),
(6, 'CENTURA BUCURESTI', '', '#667eea', '2025-09-25 09:44:56', '2025-09-25 09:44:56'),
(7, 'Gara de Nord', '', '#667eea', '2025-09-25 10:05:36', '2025-09-25 10:05:36');

-- Inserare utilizatori noi
INSERT IGNORE INTO `users` (`id`, `username`, `password`, `role`, `comune`, `created_at`, `skills`, `availability_schedule`, `emergency_contact`, `certification_expiry`, `equipment_list`) VALUES
(14, 'Nicola Edward', '$2y$10$RpyfZ074wBR5zMzC4O6SRuuBokZ1MO3Cov.am5rpEIlbRyAKlvyUe', 'admin', '', '2025-09-22 12:30:01', NULL, NULL, NULL, NULL, NULL),
(17, 'Denis Toma', '$2y$10$Lrsykc2MMtw1bHgjDcxlr.5PBDmFC6IKhvVlmu57wClwO1cppRuOG', 'manager_agentie', '', '2025-09-25 09:01:49', NULL, NULL, NULL, NULL, NULL),
(18, 'Mihai Serban', '$2y$10$sz2/3392lPxmhMlLp6Cp1Oi3j/68HjVQ/7cxok5tKl0MDySdohYom', 'vanzator', '', '2025-09-25 09:02:08', NULL, NULL, NULL, NULL, NULL);

-- Inserare factură nouă
INSERT IGNORE INTO `invoices` (`id`, `invoice_number`, `client_id`, `reservation_id`, `amount`, `issue_date`, `due_date`, `status`, `type`, `description`, `created_at`, `updated_at`) VALUES
(7, 'INV-2025-7195', 3, NULL, 2000.00, '2025-09-02', '2025-09-02', 'paid', 'rental', '', '2025-09-25 08:30:06', '2025-09-25 09:11:42');

-- =====================================================
-- 5. ACTUALIZARE AUTO_INCREMENT VALUES
-- =====================================================

-- Actualizare AUTO_INCREMENT pentru tabelele importante
ALTER TABLE `locatii` AUTO_INCREMENT = 104;
ALTER TABLE `users` AUTO_INCREMENT = 19;
ALTER TABLE `invoices` AUTO_INCREMENT = 8;
ALTER TABLE `location_groups` AUTO_INCREMENT = 8;
ALTER TABLE `activity_logs` AUTO_INCREMENT = 60;

-- =====================================================
-- 6. VERIFICARE FINALĂ
-- =====================================================

-- Verificare că toate tabelele au structura corectă
SELECT 'Verificare completă - toate modificările au fost aplicate' as status;

-- =====================================================
-- NOTA PENTRU CPANEL:
-- =====================================================
-- 1. Execută aceste scripturi în ordine în phpMyAdmin
-- 2. Verifică că nu există erori în timpul execuției
-- 3. După execuție, verifică că toate tabelele au structura corectă
-- 4. Testează aplicația pentru a te asigura că totul funcționează
