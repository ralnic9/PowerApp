-- =====================================================
-- MODIFICĂRI FRONTEND PENTRU PRODUCTION
-- =====================================================

-- 1. Actualizează URL-ul API în focus-media-frontend/src/services/api.ts
-- Schimbă linia:
-- const API_BASE_URL = 'http://localhost:8000';
-- Cu:
-- const API_BASE_URL = 'https://domeniul-tau.ro/api';

-- 2. Verifică că toate endpoint-urile folosesc API_BASE_URL corect

-- 3. După modificare, rulează din nou build-ul:
-- cd focus-media-frontend
-- npm run build

-- 4. Uploadează conținutul din build/ în public_html/

-- =====================================================
-- VERIFICĂRI IMPORTANTE
-- =====================================================

-- 1. Verifică că toate fișierele statice sunt accesibile
-- 2. Testează că API-ul răspunde la endpoint-urile principale
-- 3. Verifică că autentificarea funcționează
-- 4. Testează că închirierile și rezervările funcționează

-- =====================================================
-- CONFIGURARE HTTPS (dacă e necesar)
-- =====================================================

-- În api/index.php, adaugă la început:
-- if (!isset($_SERVER['HTTPS']) || $_SERVER['HTTPS'] !== 'on') {
--     $redirectURL = 'https://' . $_SERVER['HTTP_HOST'] . $_SERVER['REQUEST_URI'];
--     header("Location: $redirectURL");
--     exit();
-- }
