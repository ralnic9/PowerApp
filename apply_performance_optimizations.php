<?php
/**
 * Script pentru aplicarea optimizărilor de performanță
 * Rulează acest script pentru a aplica toate optimizările la baza de date
 */

// Load environment variables
$env_file = __DIR__ . '/api/.env';
if (file_exists($env_file)) {
    $lines = file($env_file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos($line, '=') !== false && strpos($line, '#') !== 0) {
            list($key, $value) = explode('=', $line, 2);
            $_ENV[trim($key)] = trim($value);
        }
    }
}

// Database configuration
$db_host = $_ENV['MYSQL_HOST'] ?? 'localhost';
$db_port = $_ENV['MYSQL_PORT'] ?? '3306';
$db_user = $_ENV['MYSQL_USER'] ?? 'root';
$db_pass = $_ENV['MYSQL_PASSWORD'] ?? 'ddd';
$db_name = $_ENV['MYSQL_DATABASE'] ?? 'focus_media';

try {
    echo "🚀 Aplicarea optimizărilor de performanță pentru Focus Media...\n\n";
    
    $pdo = new PDO("mysql:host=$db_host;port=$db_port;dbname=$db_name;charset=utf8mb4", 
                   $db_user, $db_pass, 
                   [
                       PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                       PDO::MYSQL_ATTR_USE_BUFFERED_QUERY => true,
                       PDO::ATTR_EMULATE_PREPARES => false
                   ]);
    
    echo "✅ Conectat la baza de date cu succes\n";
    
    // Citește și execută scriptul de indexare
    $sql_file = __DIR__ . '/database_indexes.sql';
    if (!file_exists($sql_file)) {
        throw new Exception("Fișierul database_indexes.sql nu a fost găsit!");
    }
    
    $sql_content = file_get_contents($sql_file);
    $statements = explode(';', $sql_content);
    
    $executed = 0;
    $skipped = 0;
    
    foreach ($statements as $statement) {
        $statement = trim($statement);
        if (empty($statement) || strpos($statement, '--') === 0) {
            continue;
        }
        
        try {
            $pdo->exec($statement);
            if (stripos($statement, 'CREATE INDEX') !== false) {
                $executed++;
                // Extract index name for better feedback
                if (preg_match('/CREATE INDEX\s+(\w+)/', $statement, $matches)) {
                    echo "✅ Index {$matches[1]} creat cu succes\n";
                } else {
                    echo "✅ Index creat cu succes\n";
                }
            } else if (stripos($statement, 'SELECT') !== false) {
                // Skip SELECT statements (analysis queries)
                continue;
            }
        } catch (PDOException $e) {
            if (strpos($e->getMessage(), 'Duplicate key name') !== false || 
                strpos($e->getMessage(), 'already exists') !== false) {
                $skipped++;
                if (preg_match('/CREATE INDEX\s+(\w+)/', $statement, $matches)) {
                    echo "⚠️  Index {$matches[1]} deja există\n";
                } else {
                    echo "⚠️  Index deja există\n";
                }
            } else {
                echo "❌ Eroare la executarea: " . substr($statement, 0, 50) . "...\n";
                echo "   Detalii: " . $e->getMessage() . "\n";
            }
        }
    }
    
    echo "\n📊 Rezultate aplicare indexuri:\n";
    echo "   - Indexuri create: $executed\n";
    echo "   - Indexuri existente: $skipped\n";
    
    // Verifică și optimizează tabelele
    echo "\n🔧 Optimizarea tabelelor...\n";
    $tables = ['locatii', 'rezervari', 'clienti', 'invoices', 'received_invoices', 'users', 'decorations_tasks', 'approvals'];
    
    foreach ($tables as $table) {
        try {
            $pdo->exec("OPTIMIZE TABLE $table");
            echo "✅ Tabelul $table optimizat\n";
        } catch (PDOException $e) {
            echo "⚠️  Nu s-a putut optimiza tabelul $table: " . $e->getMessage() . "\n";
        }
    }
    
    // Analiză performanță
    echo "\n📈 Analiză rapidă performanță:\n";
    
    // Verifică dimensiunea tabelelor
    $stmt = $pdo->query("
        SELECT 
            TABLE_NAME,
            TABLE_ROWS,
            ROUND(((DATA_LENGTH + INDEX_LENGTH) / 1024 / 1024), 2) AS 'Size_MB'
        FROM information_schema.TABLES 
        WHERE TABLE_SCHEMA = '$db_name'
        AND TABLE_NAME IN ('locatii', 'rezervari', 'clienti', 'invoices', 'users')
        ORDER BY (DATA_LENGTH + INDEX_LENGTH) DESC
    ");
    
    echo "   Dimensiunea tabelelor principale:\n";
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo "   - {$row['TABLE_NAME']}: {$row['TABLE_ROWS']} rânduri, {$row['Size_MB']} MB\n";
    }
    
    // Verifică indexurile create
    $stmt = $pdo->query("SHOW INDEX FROM locatii WHERE Key_name LIKE 'idx_%'");
    $indexes = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "\n   Indexuri active pe locatii: " . count($indexes) . "\n";
    
    echo "\n🎉 Optimizările au fost aplicate cu succes!\n";
    echo "\n📝 Pentru a vedea îmbunătățirile:\n";
    echo "   1. Aplicația va fi mai rapidă pentru utilizatori concurenți\n";
    echo "   2. Căutările și filtrările vor fi mai rapide\n";
    echo "   3. Dashboard-ul se va încărca mai rapid\n";
    echo "   4. Cache-ul va reduce numărul de query-uri la baza de date\n";
    echo "\n💡 Recomandări:\n";
    echo "   - Monitorizați aplicația pentru următoarele 24h\n";
    echo "   - Cache-ul se va construi progresiv\n";
    echo "   - Pentru production, considerați Redis pentru cache\n";
    
} catch (Exception $e) {
    echo "❌ Eroare: " . $e->getMessage() . "\n";
    echo "\n🔧 Verificați:\n";
    echo "   - Configurația bazei de date în .env\n";
    echo "   - Permisiunile utilizatorului de bază de date\n";
    echo "   - Conexiunea la baza de date\n";
    exit(1);
}
?>
