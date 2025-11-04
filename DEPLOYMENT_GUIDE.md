# 🚀 Ghid Deployment Focus Media pe cPanel

## 📋 Pași Pre-Deployment

### 1. Pregătirea Frontend-ului (React)
```bash
# Navighează în directorul frontend
cd focus-media-frontend

# Instalează dependențele
npm install

# Build pentru producție
npm run build

# Rezultatul va fi în directorul 'build/'
```

### 2. Pregătirea Backend-ului (PHP)
```bash
# Navighează în directorul API
cd api

# Instalează dependențele Composer
composer install --no-dev --optimize-autoloader

# Creează fișierul .env din template
cp ../env.example .env
# Editează .env cu datele corecte
```

**Notă**: Fișierul `composer.json` a fost creat automat cu dependențele necesare.

## 📁 Structura Finală pe cPanel

### Organizarea Fișierelor în public_html:

```
public_html/
├── 📁 api/                          # Backend PHP
│   ├── index.php                    # ✅ Copiază din api/index.php
│   ├── .env                         # ✅ Creează din env.example
│   ├── .htaccess                    # ✅ Copiază din api/.htaccess
│   ├── 📁 includes/                 # ✅ Copiază tot directorul
│   ├── 📁 uploads/                  # ✅ Copiază tot directorul
│   ├── 📁 vendor/                   # ✅ Copiază tot directorul
│   └── composer.json                # ✅ Copiază fișierul
│
├── 📁 static/                       # Frontend React (din build/)
│   ├── index.html                   # ✅ Din focus-media-frontend/build/index.html
│   ├── 📁 static/                   # ✅ Din focus-media-frontend/build/static/
│   ├── favicon.ico                  # ✅ Din focus-media-frontend/build/
│   ├── manifest.json                # ✅ Din focus-media-frontend/build/
│   └── robots.txt                   # ✅ Din focus-media-frontend/build/
│
├── .htaccess                        # ✅ Copiază din root .htaccess
├── 📁 database/                     # ✅ Creează manual
│   └── database_indexes.sql         # ✅ Copiază din root
└── 📁 logs/                         # ✅ Creează manual
    └── error.log                    # ✅ Va fi creat automat
```

## 🔧 Configurarea pe cPanel

### 1. Configurarea Bază de Date
- Accesează **MySQL Databases** în cPanel
- Creează o bază de date nouă: `focus_media`
- Creează un utilizator și asociază-l cu baza de date
- Notează credențialele pentru fișierul `.env`

### 2. Configurarea Fișierului .env
```env
MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=your_cpanel_db_user
MYSQL_PASSWORD=your_cpanel_db_password
MYSQL_DATABASE=your_cpanel_db_name
SECRET_KEY=generate_a_secure_key_minimum_32_characters
UPLOAD_MAX_SIZE=52428800
UPLOAD_PATH=uploads/
CACHE_ENABLED=true
CACHE_TTL=3600
LOG_LEVEL=error
LOG_FILE=logs/error.log
APP_NAME=Focus Media
APP_URL=https://yourdomain.com
APP_ENV=production
```

### 3. Configurarea Permisiunilor
```bash
# Setează permisiunile corecte
chmod 755 public_html/
chmod 644 public_html/.htaccess
chmod 755 public_html/api/
chmod 644 public_html/api/.htaccess
chmod 644 public_html/api/.env
chmod 755 public_html/api/uploads/
chmod 755 public_html/api/logs/
chmod 755 public_html/static/
```

### 4. Importarea Bazei de Date
- Accesează **phpMyAdmin** în cPanel
- Selectează baza de date creată
- Importă fișierul `database_indexes.sql`

## 🔍 Verificarea Deployment-ului

### 1. Testarea API-ului
```
https://yourdomain.com/api/
```
Ar trebui să returneze:
```json
{
  "message": "Focus Media API",
  "status": "running",
  "database_connected": true
}
```

### 2. Testarea Frontend-ului
```
https://yourdomain.com/
```
Ar trebui să încarce aplicația React.

### 3. Testarea Upload-urilor
- Verifică că directorul `api/uploads/` este accesibil pentru scriere
- Testează încărcarea unei imagini prin aplicație

## 🛠️ Troubleshooting

### Probleme Comune:

1. **Eroare 500 Internal Server Error**
   - Verifică permisiunile fișierelor
   - Verifică log-urile în `api/logs/error.log`
   - Verifică configurarea `.env`

2. **Eroare de conexiune la baza de date**
   - Verifică credențialele în `.env`
   - Verifică că baza de date există în cPanel

3. **Frontend nu se încarcă**
   - Verifică că fișierele din `static/` sunt complete
   - Verifică configurarea `.htaccess`

4. **Upload-uri nu funcționează**
   - Verifică permisiunile directorului `api/uploads/`
   - Verifică limitele PHP pentru upload

### Configurare PHP în cPanel:
- **upload_max_filesize**: 50M
- **post_max_size**: 52M
- **max_execution_time**: 300
- **memory_limit**: 256M

## 🔒 Securitate

### Măsuri de Securitate Implementate:
- ✅ Headers de securitate în `.htaccess`
- ✅ Protecție pentru fișiere sensibile
- ✅ CORS configurat corect
- ✅ Autentificare JWT
- ✅ Validare input pe server

### Recomandări Adiționale:
- Schimbă `SECRET_KEY` cu o valoare unică și sigură
- Activează HTTPS în cPanel
- Configurează backup-uri automate
- Monitorizează log-urile pentru activitate suspectă

## 📞 Suport

Pentru probleme tehnice, verifică:
1. Log-urile de eroare în `api/logs/error.log`
2. Configurarea PHP în cPanel
3. Permisiunile fișierelor
4. Configurarea bazei de date
