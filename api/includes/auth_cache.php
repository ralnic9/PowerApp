<?php
// Enhanced authentication with Redis-like caching for better multi-user performance
// This significantly reduces database queries for authentication

class AuthCache {
    private static $instance = null;
    private $cache_dir;
    private $cache_duration = 1800; // 30 minutes for auth cache
    private $token_cache_duration = 86400; // 24 hours for token cache
    
    private function __construct() {
        $this->cache_dir = sys_get_temp_dir() . '/focus_media_auth/';
        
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
    
    private function getCacheFile($key) {
        return $this->cache_dir . hash('sha256', $key) . '.cache';
    }
    
    public function get($key) {
        $file = $this->getCacheFile($key);
        
        if (!file_exists($file)) {
            return null;
        }
        
        $data = file_get_contents($file);
        $cache_data = json_decode($data, true);
        
        if (!$cache_data || $cache_data['expires'] < time()) {
            unlink($file);
            return null;
        }
        
        return $cache_data['data'];
    }
    
    public function set($key, $data, $duration = null) {
        $duration = $duration ?: $this->cache_duration;
        $file = $this->getCacheFile($key);
        
        $cache_data = [
            'data' => $data,
            'expires' => time() + $duration,
            'created' => time()
        ];
        
        file_put_contents($file, json_encode($cache_data));
    }
    
    public function delete($key) {
        $file = $this->getCacheFile($key);
        if (file_exists($file)) {
            unlink($file);
        }
    }
    
    public function clear() {
        $files = glob($this->cache_dir . '*.cache');
        foreach ($files as $file) {
            unlink($file);
        }
    }
    
    public function cleanup() {
        $files = glob($this->cache_dir . '*.cache');
        $cleaned = 0;
        
        foreach ($files as $file) {
            $data = file_get_contents($file);
            $cache_data = json_decode($data, true);
            
            if (!$cache_data || $cache_data['expires'] < time()) {
                unlink($file);
                $cleaned++;
            }
        }
        
        return $cleaned;
    }
}

// Enhanced user cache with better invalidation
$auth_cache = AuthCache::getInstance();

// Optimized token verification with caching
function verifyAuthTokenCached($token, $secretKey) {
    global $auth_cache;
    
    if (!$token) return false;
    
    // Check token cache first
    $cache_key = "token_" . hash('sha256', $token);
    $cached_user_id = $auth_cache->get($cache_key);
    
    if ($cached_user_id !== null) {
        return $cached_user_id;
    }
    
    // Verify token normally
    $user_id = verifyAuthToken($token, $secretKey);
    
    if ($user_id) {
        // Cache valid token for 24 hours
        $auth_cache->set($cache_key, $user_id, 86400);
    }
    
    return $user_id;
}

// Enhanced getCurrentUser with multi-level caching
function getCurrentUserCached($pdo, $secretKey) {
    global $auth_cache;
    
    $token = getAuthToken();
    if (!$token) return null;
    
    // Level 1: Check user cache by token
    $token_hash = hash('sha256', $token);
    $cache_key = "user_" . $token_hash;
    $cached_user = $auth_cache->get($cache_key);
    
    if ($cached_user !== null) {
        return $cached_user;
    }
    
    // Level 2: Verify token (with token cache)
    $userId = verifyAuthTokenCached($token, $secretKey);
    if (!$userId) return null;
    
    // Level 3: Check user data cache by ID
    $user_cache_key = "user_data_" . $userId;
    $cached_user_data = $auth_cache->get($user_cache_key);
    
    if ($cached_user_data !== null) {
        // Update token -> user mapping cache
        $auth_cache->set($cache_key, $cached_user_data, 1800); // 30 minutes
        return $cached_user_data;
    }
    
    // Level 4: Fetch from database
    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        // Cache user data by ID for 30 minutes
        $auth_cache->set($user_cache_key, $user, 1800);
        
        // Cache user data by token for 30 minutes
        $auth_cache->set($cache_key, $user, 1800);
    }
    
    return $user;
}

// Enhanced permission checking with caching
function hasPermissionCached($user, $permission) {
    global $auth_cache;
    
    if (!$user || !isset($user['role'])) {
        return false;
    }
    
    $cache_key = "permissions_" . $user['role'];
    $cached_permissions = $auth_cache->get($cache_key);
    
    if ($cached_permissions === null) {
        $cached_permissions = RolePermissions::getUserPermissions($user['role']);
        // Cache permissions for 1 hour
        $auth_cache->set($cache_key, $cached_permissions, 3600);
    }
    
    return in_array($permission, $cached_permissions);
}

// Session management for concurrent users
class SessionManager {
    private static $instance = null;
    private $auth_cache;
    private $active_sessions = [];
    
    private function __construct() {
        $this->auth_cache = AuthCache::getInstance();
    }
    
    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }
    
    public function createSession($user_id, $token) {
        $session_id = hash('sha256', $token);
        $session_data = [
            'user_id' => $user_id,
            'token' => $token,
            'created_at' => time(),
            'last_activity' => time(),
            'ip_address' => $_SERVER['REMOTE_ADDR'] ?? 'unknown',
            'user_agent' => $_SERVER['HTTP_USER_AGENT'] ?? 'unknown'
        ];
        
        $this->auth_cache->set("session_" . $session_id, $session_data, 86400);
        return $session_id;
    }
    
    public function updateSessionActivity($token) {
        $session_id = hash('sha256', $token);
        $session_data = $this->auth_cache->get("session_" . $session_id);
        
        if ($session_data) {
            $session_data['last_activity'] = time();
            $this->auth_cache->set("session_" . $session_id, $session_data, 86400);
        }
    }
    
    public function destroySession($token) {
        $session_id = hash('sha256', $token);
        $this->auth_cache->delete("session_" . $session_id);
        
        // Also clear related caches
        $token_hash = hash('sha256', $token);
        $this->auth_cache->delete("token_" . $token_hash);
        $this->auth_cache->delete("user_" . $token_hash);
    }
    
    public function getActiveSessions($user_id = null) {
        // This would require Redis or database for production
        // For now, return basic stats
        return [
            'total_active' => $this->countActiveSessions(),
            'cleanup_needed' => $this->auth_cache->cleanup()
        ];
    }
    
    private function countActiveSessions() {
        $cache_files = glob($this->auth_cache->cache_dir . '*.cache');
        $active = 0;
        
        foreach ($cache_files as $file) {
            if (strpos(basename($file), hash('sha256', 'session_')) === 0) {
                $data = file_get_contents($file);
                $cache_data = json_decode($data, true);
                
                if ($cache_data && $cache_data['expires'] > time()) {
                    $active++;
                }
            }
        }
        
        return $active;
    }
}

// Enhanced auth functions
function requireAuthCached($pdo, $secretKey) {
    $user = getCurrentUserCached($pdo, $secretKey);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit();
    }
    
    // Update session activity
    $session_manager = SessionManager::getInstance();
    $token = getAuthToken();
    if ($token) {
        $session_manager->updateSessionActivity($token);
    }
    
    return $user;
}

function requirePermissionCached($user, $permission) {
    if (!$user || !hasPermissionCached($user, $permission)) {
        http_response_code(403);
        echo json_encode([
            'error' => 'Insufficient permissions',
            'required_permission' => $permission,
            'user_role' => $user['role'] ?? 'unknown'
        ]);
        exit();
    }
}

function requireAuthAndPermissionCached($pdo, $secretKey, $permission) {
    $user = requireAuthCached($pdo, $secretKey);
    requirePermissionCached($user, $permission);
    return $user;
}

// Cache invalidation functions
function invalidateUserCache($user_id) {
    global $auth_cache;
    
    // Clear user data cache
    $auth_cache->delete("user_data_" . $user_id);
    
    // Clear all token-based user caches (this is expensive, consider Redis for production)
    $cache_files = glob($auth_cache->cache_dir . '*.cache');
    foreach ($cache_files as $file) {
        $basename = basename($file, '.cache');
        if (strpos($basename, hash('sha256', 'user_')) === 0) {
            $data = file_get_contents($file);
            $cache_data = json_decode($data, true);
            if ($cache_data && isset($cache_data['data']['id']) && $cache_data['data']['id'] == $user_id) {
                unlink($file);
            }
        }
    }
}

function invalidateRolePermissions($role) {
    global $auth_cache;
    $auth_cache->delete("permissions_" . $role);
}

// Login with session management
function loginWithSession($pdo, $secretKey, $username, $password) {
    try {
        $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ?");
        $stmt->execute([$username]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($user && verifyPassword($password, $user['password'])) {
            $token = createAuthToken($user['id'], $secretKey);
            
            // Create session
            $session_manager = SessionManager::getInstance();
            $session_id = $session_manager->createSession($user['id'], $token);
            
            return [
                'success' => true,
                'message' => 'Login successful',
                'token' => $token,
                'session_id' => $session_id,
                'user' => [
                    'id' => $user['id'],
                    'username' => $user['username'],
                    'role' => $user['role']
                ]
            ];
        } else {
            return [
                'success' => false,
                'error' => 'Invalid credentials'
            ];
        }
    } catch (Exception $e) {
        error_log("Login error: " . $e->getMessage());
        return [
            'success' => false,
            'error' => 'Server error'
        ];
    }
}

// Logout with cleanup
function logoutWithCleanup($token) {
    $session_manager = SessionManager::getInstance();
    $session_manager->destroySession($token);
    
    return [
        'success' => true,
        'message' => 'Logout successful'
    ];
}

// Cleanup function to run periodically
function cleanupAuthCache() {
    $auth_cache = AuthCache::getInstance();
    $cleaned = $auth_cache->cleanup();
    
    error_log("Auth cache cleanup: removed $cleaned expired entries");
    return $cleaned;
}

// Register cleanup on shutdown
register_shutdown_function('cleanupAuthCache');
?>
