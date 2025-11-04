# INSTRUCȚIUNI PENTRU UPLOAD PE CPANEL

## 📁 FIȘIERE PENTRU UPLOAD

### 1. BACKEND (API)
Uploadează următoarele foldere și fișiere în directorul principal al site-ului:

```
api/
├── index.php
├── composer.json
├── composer.lock
├── includes/
│   ├── auth.php
│   ├── auth_cache.php
│   ├── approvals.php
│   ├── clients.php
│   ├── dashboard.php
│   ├── locations.php
│   ├── reservations.php
│   ├── rentals.php
│   ├── users.php
│   └── ... (toate fișierele .php)
├── static/
│   ├── css/
│   └── js/
├── uploads/
│   ├── decorations/
│   ├── documents/
│   └── locations/
└── vendor/
    └── ... (toate dependențele Composer)
```

### 2. FRONTEND (React Build)
Uploadează conținutul din `focus-media-frontend/build/` în directorul `public_html/` sau `www/`:

```
public_html/
├── index.html
├── favicon.ico
├── manifest.json
├── robots.txt
├── static/
│   ├── css/
│   │   └── main.e6c13ad2.css
│   └── js/
│       ├── main.f761564a.js
│       └── 453.fb1b4be3.chunk.js
└── asset-manifest.json
```

## 🗄️ BAZA DE DATE

### 1. Execută scripturile de actualizare
1. Deschide phpMyAdmin în cPanel
2. Selectează baza de date `excelle3_focus_media`
3. Mergi la tab-ul "SQL"
4. Copiază și execută conținutul din `DATABASE_UPDATE_SCRIPTS.sql`
5. Verifică că nu apar erori

### 2. Verifică configurația bazei de date
În `api/includes/database.php` sau `api/includes/config.php`, actualizează:

```php
$host = 'localhost'; // sau host-ul MySQL de la hosting
$dbname = 'excelle3_focus_media';
$username = 'username_de_la_hosting';
$password = 'parola_de_la_hosting';
```

## ⚙️ CONFIGURARE SERVER

### 1. Verifică PHP Version
- PHP 8.0+ (recomandat PHP 8.1+)
- Extensii necesare: PDO, PDO_MySQL, JSON, OpenSSL

### 2. Instalează dependențele Composer
```bash
cd api/
composer install --no-dev --optimize-autoloader
```

### 3. Setează permisiunile
```bash
chmod 755 api/
chmod 755 api/uploads/
chmod 755 api/uploads/locations/
chmod 755 api/uploads/documents/
chmod 755 api/uploads/decorations/
```

## 🔧 CONFIGURARE APLICAȚIE

### 1. Actualizează URL-urile API
În `focus-media-frontend/src/services/api.ts`, schimbă:

```typescript
const API_BASE_URL = 'https://domeniul-tau.ro/api';
// în loc de 'http://localhost:8000'
```

### 2. Configurare CORS (dacă e necesar)
În `api/index.php`, adaugă header-uri CORS:

```php
header('Access-Control-Allow-Origin: https://domeniul-tau.ro');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
```

## 📋 CHECKLIST FINAL

- [ ] Backend uploadat în directorul corect
- [ ] Frontend build uploadat în public_html
- [ ] Baza de date actualizată cu scripturile
- [ ] Configurația bazei de date actualizată
- [ ] Dependențele Composer instalate
- [ ] Permisiunile setate corect
- [ ] URL-urile API actualizate în frontend
- [ ] Testat că aplicația funcționează

## 🚨 PROBLEME COMUNE

### 1. Eroare 500 Internal Server Error
- Verifică logurile de eroare în cPanel
- Verifică că PHP version este corect
- Verifică că toate fișierele sunt uploadate

### 2. Eroare de conexiune la baza de date
- Verifică credențialele în config
- Verifică că baza de date există
- Verifică că utilizatorul are permisiuni

### 3. Frontend nu se încarcă
- Verifică că fișierele sunt în public_html
- Verifică că index.html există
- Verifică că URL-urile API sunt corecte

## 📞 SUPPORT

Dacă întâmpini probleme:
1. Verifică logurile de eroare în cPanel
2. Testează endpoint-urile API direct
3. Verifică configurația bazei de date
4. Contactează support-ul hosting-ului dacă e necesar
