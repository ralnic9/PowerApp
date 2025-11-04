<?php
// Database connection pool for better concurrent user handling
// This improves performance when multiple users access the application simultaneously

class DatabasePool {
    private static $instance = null;
    private $connections = [];
    private $available = [];
    private $used = [];
    private $max_connections = 10;
    private $current_connections = 0;
    
    // Database configuration
    private $db_host;
    private $db_port;
    private $db_user;
    private $db_pass;
    private $db_name;
    
    private function __construct() {
        $this->db_host = $_ENV['MYSQL_HOST'] ?? 'localhost';
        $this->db_port = $_ENV['MYSQL_PORT'] ?? '3306';
        $this->db_user = $_ENV['MYSQL_USER'] ?? 'root';
        $this->db_pass = $_ENV['MYSQL_PASSWORD'] ?? '';
        $this->db_name = $_ENV['MYSQL_DATABASE'] ?? 'focus_media';
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    private function createConnection() {
        try {
            $dsn = "mysql:host={$this->db_host};port={$this->db_port};dbname={$this->db_name};charset=utf8mb4";
            $options = [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
                PDO::ATTR_PERSISTENT => false, // Avoid persistent connections in pool
                PDO::MYSQL_ATTR_INIT_COMMAND => "SET NAMES utf8mb4 COLLATE utf8mb4_unicode_ci"
            ];
            
            $pdo = new PDO($dsn, $this->db_user, $this->db_pass, $options);
            
            // Set connection-specific optimizations
            $pdo->exec("SET SESSION sql_mode = 'STRICT_TRANS_TABLES,NO_ZERO_DATE,NO_ZERO_IN_DATE,ERROR_FOR_DIVISION_BY_ZERO'");
            $pdo->exec("SET SESSION autocommit = 1");
            $pdo->exec("SET SESSION tx_isolation = 'READ-COMMITTED'");
            
            return $pdo;
        } catch (PDOException $e) {
            error_log("Failed to create database connection: " . $e->getMessage());
            throw $e;
        }
    }
    
    public function getConnection() {
        // Try to get an available connection
        if (!empty($this->available)) {
            $connection_id = array_pop($this->available);
            $connection = $this->connections[$connection_id];
            
            // Test if connection is still alive
            try {
                $connection->query("SELECT 1");
                $this->used[$connection_id] = $connection;
                return $connection;
            } catch (PDOException $e) {
                // Connection is dead, remove it
                unset($this->connections[$connection_id]);
                $this->current_connections--;
            }
        }
        
        // Create new connection if under limit
        if ($this->current_connections < $this->max_connections) {
            $connection = $this->createConnection();
            $connection_id = uniqid('conn_', true);
            
            $this->connections[$connection_id] = $connection;
            $this->used[$connection_id] = $connection;
            $this->current_connections++;
            
            return $connection;
        }
        
        // Wait for available connection (with timeout)
        $wait_time = 0;
        $max_wait = 5; // 5 seconds maximum wait
        
        while ($wait_time < $max_wait && empty($this->available)) {
            usleep(100000); // Wait 0.1 seconds
            $wait_time += 0.1;
        }
        
        if (!empty($this->available)) {
            return $this->getConnection(); // Recursive call
        }
        
        throw new Exception("No database connections available. Max connections: {$this->max_connections}");
    }
    
    public function releaseConnection($connection) {
        // Find connection ID
        $connection_id = array_search($connection, $this->used, true);
        
        if ($connection_id !== false) {
            // Move from used to available
            unset($this->used[$connection_id]);
            $this->available[] = $connection_id;
            
            // Reset connection state
            try {
                $connection->rollback(); // Rollback any uncommitted transactions
            } catch (Exception $e) {
                // Ignore rollback errors if no transaction is active
            }
        }
    }
    
    public function closeAll() {
        foreach ($this->connections as $connection) {
            $connection = null;
        }
        
        $this->connections = [];
        $this->available = [];
        $this->used = [];
        $this->current_connections = 0;
    }
    
    public function getStats() {
        return [
            'total_connections' => $this->current_connections,
            'available_connections' => count($this->available),
            'used_connections' => count($this->used),
            'max_connections' => $this->max_connections
        ];
    }
}

// Global function to get database connection
function getDBConnection() {
    return DatabasePool::getInstance()->getConnection();
}

// Global function to release database connection
function releaseDBConnection($connection) {
    DatabasePool::getInstance()->releaseConnection($connection);
}

// Cleanup connections on script end
register_shutdown_function(function() {
    DatabasePool::getInstance()->closeAll();
});

// Enhanced PDO wrapper with automatic connection management
class DatabaseManager {
    private static $instance = null;
    private $pool;
    
    private function __construct() {
        $this->pool = DatabasePool::getInstance();
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    public function query($sql, $params = []) {
        $connection = $this->pool->getConnection();
        
        try {
            if (empty($params)) {
                $stmt = $connection->query($sql);
                return $stmt->fetchAll(PDO::FETCH_ASSOC);
            } else {
                $stmt = $connection->prepare($sql);
                $stmt->execute($params);
                return $stmt->fetchAll(PDO::FETCH_ASSOC);
            }
        } finally {
            $this->pool->releaseConnection($connection);
        }
    }
    
    public function execute($sql, $params = []) {
        $connection = $this->pool->getConnection();
        
        try {
            $stmt = $connection->prepare($sql);
            $result = $stmt->execute($params);
            
            return [
                'success' => $result,
                'affected_rows' => $stmt->rowCount(),
                'last_insert_id' => $connection->lastInsertId()
            ];
        } finally {
            $this->pool->releaseConnection($connection);
        }
    }
    
    public function transaction(callable $callback) {
        $connection = $this->pool->getConnection();
        
        try {
            $connection->beginTransaction();
            
            $result = $callback($connection);
            
            $connection->commit();
            return $result;
        } catch (Exception $e) {
            $connection->rollback();
            throw $e;
        } finally {
            $this->pool->releaseConnection($connection);
        }
    }
    
    public function prepare($sql) {
        return new PreparedStatementWrapper($sql, $this->pool);
    }
}

// Wrapper for prepared statements with connection management
class PreparedStatementWrapper {
    private $sql;
    private $pool;
    private $connection;
    private $stmt;
    
    public function __construct($sql, $pool) {
        $this->sql = $sql;
        $this->pool = $pool;
    }
    
    public function execute($params = []) {
        if (!$this->connection) {
            $this->connection = $this->pool->getConnection();
            $this->stmt = $this->connection->prepare($this->sql);
        }
        
        return $this->stmt->execute($params);
    }
    
    public function fetch($mode = PDO::FETCH_ASSOC) {
        if ($this->stmt) {
            return $this->stmt->fetch($mode);
        }
        return false;
    }
    
    public function fetchAll($mode = PDO::FETCH_ASSOC) {
        if ($this->stmt) {
            return $this->stmt->fetchAll($mode);
        }
        return [];
    }
    
    public function rowCount() {
        if ($this->stmt) {
            return $this->stmt->rowCount();
        }
        return 0;
    }
    
    public function __destruct() {
        if ($this->connection) {
            $this->pool->releaseConnection($this->connection);
        }
    }
}

// Usage examples:
/*
// Using connection pool directly
$pdo = getDBConnection();
try {
    $stmt = $pdo->prepare("SELECT * FROM locations WHERE id = ?");
    $stmt->execute([1]);
    $result = $stmt->fetchAll();
} finally {
    releaseDBConnection($pdo);
}

// Using database manager (recommended)
$db = DatabaseManager::getInstance();

// Simple query
$locations = $db->query("SELECT * FROM locatii WHERE status = ?", ['disponibil']);

// Transaction
$result = $db->transaction(function($pdo) {
    $pdo->prepare("INSERT INTO locatii (city, address) VALUES (?, ?)")->execute(['Cluj', 'Strada Test']);
    $pdo->prepare("UPDATE stats SET total_locations = total_locations + 1")->execute();
    return $pdo->lastInsertId();
});

// Prepared statement with reuse
$stmt = $db->prepare("SELECT * FROM locatii WHERE city = ?");
foreach (['Cluj', 'Bucuresti', 'Timisoara'] as $city) {
    $stmt->execute([$city]);
    $results = $stmt->fetchAll();
    // Process results
}
*/
?>
