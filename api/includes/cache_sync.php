<?php
/**
 * Cache synchronization system pentru multi-user consistency
 * Sistemul asigură că modificările unui utilizator sunt vizibile imediat pentru ceilalți
 */

class CacheSync {
    private static $instance = null;
    private $cache_dir;
    private $sync_file;
    
    private function __construct() {
        $this->cache_dir = sys_get_temp_dir() . '/focus_media_cache/';
        $this->sync_file = $this->cache_dir . 'sync_timestamps.json';
        
        // Ensure cache directory exists
        if (!is_dir($this->cache_dir)) {
            mkdir($this->cache_dir, 0755, true);
        }
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    /**
     * Invalidează cache-ul pentru un tip specific de date
     */
    public function invalidateCache($cache_type, $entity_id = null) {
        $patterns = [
            'locations' => 'locations_optimized_*.json',
            'clients' => 'clients_*.json',
            'reservations' => 'reservations_*.json',
            'dashboard' => 'dashboard_stats_*.json',
            'invoices' => 'invoices_*.json',
            'users' => 'users_*.json'
        ];
        
        if (!isset($patterns[$cache_type])) {
            return false;
        }
        
        // Invalidate server cache files
        $cache_pattern = $this->cache_dir . $patterns[$cache_type];
        $invalidated = 0;
        
        foreach (glob($cache_pattern) as $cache_file) {
            if (file_exists($cache_file)) {
                unlink($cache_file);
                $invalidated++;
            }
        }
        
        // Record invalidation timestamp for frontend sync
        $this->recordInvalidation($cache_type, $entity_id);
        
        error_log("Cache invalidated for $cache_type: $invalidated files removed");
        return $invalidated;
    }
    
    /**
     * Înregistrează timestamp-ul invalidării pentru sincronizare frontend
     */
    private function recordInvalidation($cache_type, $entity_id = null) {
        $sync_data = [];
        
        if (file_exists($this->sync_file)) {
            $sync_data = json_decode(file_get_contents($this->sync_file), true) ?: [];
        }
        
        $timestamp = time();
        $sync_data[$cache_type] = [
            'timestamp' => $timestamp,
            'entity_id' => $entity_id,
            'invalidated_at' => date('Y-m-d H:i:s')
        ];
        
        // Keep only last 100 invalidations to prevent file growth
        if (count($sync_data) > 100) {
            $sync_data = array_slice($sync_data, -50, null, true);
        }
        
        file_put_contents($this->sync_file, json_encode($sync_data));
    }
    
    /**
     * Obține timestamp-urile de invalidare pentru frontend
     */
    public function getInvalidationTimestamps() {
        if (!file_exists($this->sync_file)) {
            return [];
        }
        
        $sync_data = json_decode(file_get_contents($this->sync_file), true) ?: [];
        
        // Return only timestamps from last 24 hours
        $day_ago = time() - 86400;
        return array_filter($sync_data, function($item) use ($day_ago) {
            return $item['timestamp'] > $day_ago;
        });
    }
    
    /**
     * Curăță înregistrările vechi de sincronizare
     */
    public function cleanup() {
        if (!file_exists($this->sync_file)) {
            return 0;
        }
        
        $sync_data = json_decode(file_get_contents($this->sync_file), true) ?: [];
        $initial_count = count($sync_data);
        
        // Remove entries older than 24 hours
        $day_ago = time() - 86400;
        $sync_data = array_filter($sync_data, function($item) use ($day_ago) {
            return $item['timestamp'] > $day_ago;
        });
        
        file_put_contents($this->sync_file, json_encode($sync_data));
        
        $cleaned = $initial_count - count($sync_data);
        return $cleaned;
    }
    
    /**
     * Verifică dacă cache-ul frontend este valid
     */
    public function isCacheValid($cache_type, $frontend_timestamp) {
        $invalidations = $this->getInvalidationTimestamps();
        
        if (!isset($invalidations[$cache_type])) {
            return true; // No invalidation recorded
        }
        
        return $frontend_timestamp > $invalidations[$cache_type]['timestamp'];
    }
}

/**
 * Helper functions pentru invalidarea cache-ului în endpoint-uri
 */
function invalidateRelatedCache($entity_type, $entity_id = null) {
    $cache_sync = CacheSync::getInstance();
    
    switch ($entity_type) {
        case 'locations':
            $cache_sync->invalidateCache('locations', $entity_id);
            $cache_sync->invalidateCache('dashboard'); // Dashboard depends on locations
            break;
            
        case 'clients':
            $cache_sync->invalidateCache('clients', $entity_id);
            $cache_sync->invalidateCache('reservations'); // Reservations depend on clients
            $cache_sync->invalidateCache('dashboard');
            break;
            
        case 'reservations':
            $cache_sync->invalidateCache('reservations', $entity_id);
            $cache_sync->invalidateCache('dashboard');
            $cache_sync->invalidateCache('locations'); // Status might change
            break;
            
        case 'invoices':
            $cache_sync->invalidateCache('invoices', $entity_id);
            $cache_sync->invalidateCache('dashboard');
            break;
            
        case 'users':
            $cache_sync->invalidateCache('users', $entity_id);
            // Invalidate all user-specific caches
            $cache_sync->invalidateCache('locations');
            $cache_sync->invalidateCache('dashboard');
            break;
            
        default:
            error_log("Unknown entity type for cache invalidation: $entity_type");
    }
}

/**
 * Endpoint pentru sincronizarea frontend-ului
 */
function handleCacheSync($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthCached($pdo, $secretKey);
    
    if ($method === 'GET') {
        $cache_sync = CacheSync::getInstance();
        $timestamps = $cache_sync->getInvalidationTimestamps();
        
        echo json_encode([
            'success' => true,
            'invalidations' => $timestamps,
            'server_time' => time()
        ]);
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>
