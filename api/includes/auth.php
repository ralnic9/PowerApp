<?php
// Cache pentru utilizatori autentificați (5 minute)
$user_cache = [];

// Helper function to hash passwords
function hashPassword($password) {
    return password_hash($password, PASSWORD_DEFAULT);
}

// Helper function to verify passwords (compatible with Python format)
function verifyPassword($password, $hash) {
    // First try PHP password_verify for new passwords
    if (password_verify($password, $hash)) {
        return true;
    }
    
    // If that fails, try Python PBKDF2 format: salt$hash
    if (strpos($hash, '$') !== false) {
        list($salt_hex, $hash_hex) = explode('$', $hash, 2);
        $salt = hex2bin($salt_hex);
        $computed_hash = hash_pbkdf2('sha256', $password, $salt, 100000, 0, true);
        return hash_equals($hash_hex, bin2hex($computed_hash));
    }
    
    // Fallback: try direct SHA256 comparison (legacy)
    return hash_equals($hash, hash('sha256', $password));
}

// Helper function to create simple auth token
function createAuthToken($userId, $secretKey) {
    $data = [
        'user_id' => $userId,
        'timestamp' => time(),
        'random' => bin2hex(random_bytes(16))
    ];
    return base64_encode(json_encode($data) . '|' . hash_hmac('sha256', json_encode($data), $secretKey));
}

// Helper function to verify auth token
function verifyAuthToken($token, $secretKey) {
    if (!$token) return false;
    
    $decoded = base64_decode($token);
    $parts = explode('|', $decoded);
    
    if (count($parts) !== 2) return false;
    
    $data = $parts[0];
    $hash = $parts[1];
    
    if (hash_hmac('sha256', $data, $secretKey) !== $hash) return false;
    
    $payload = json_decode($data, true);
    if (!$payload || !isset($payload['user_id'])) return false;
    
    // Token valid for 24 hours
    if (time() - $payload['timestamp'] > 86400) return false;
    
    return $payload['user_id'];
}

// Helper function to get auth token from request
function getAuthToken() {
    $headers = getallheaders();
    if (isset($headers['Authorization'])) {
        return str_replace('Bearer ', '', $headers['Authorization']);
    }
    return $_POST['token'] ?? $_GET['token'] ?? null;
}

// Helper function to get current user with caching
function getCurrentUser($pdo, $secretKey) {
    global $user_cache;
    
    $token = getAuthToken();
    if (!$token) return null;
    
    // Verifică cache-ul mai întâi
    $cache_key = md5($token);
    if (isset($user_cache[$cache_key])) {
        $cached_data = $user_cache[$cache_key];
        // Verifică dacă cache-ul nu a expirat (5 minute)
        if ($cached_data['expires'] > time()) {
            return $cached_data['user'];
        } else {
            // Șterge cache-ul expirat
            unset($user_cache[$cache_key]);
        }
    }
    
    // Verifică token-ul
    $userId = verifyAuthToken($token, $secretKey);
    if (!$userId) return null;
    
    // Obține utilizatorul din baza de date
    $stmt = $pdo->prepare("SELECT * FROM users WHERE id = ?");
    $stmt->execute([$userId]);
    $user = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($user) {
        // Salvează în cache pentru 5 minute
        $user_cache[$cache_key] = [
            'user' => $user,
            'expires' => time() + 300 // 5 minute
        ];
        
        // Limitează cache-ul la maximum 100 utilizatori
        if (count($user_cache) > 100) {
            // Șterge cel mai vechi cache
            $oldest_key = array_key_first($user_cache);
            unset($user_cache[$oldest_key]);
        }
    }
    
    return $user;
}

// Helper function to require authentication
function requireAuth($pdo, $secretKey) {
    $user = getCurrentUser($pdo, $secretKey);
    if (!$user) {
        http_response_code(401);
        echo json_encode(['error' => 'Authentication required']);
        exit();
    }
    return $user;
}

// Role permissions system
class RolePermissions {
    const PERMISSIONS = [
        // Dashboard permissions
        'dashboard.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari', 'vanzator', 'manager', 'seller'],
        
        // Locations permissions
        'locations.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari', 'vanzator', 'manager', 'seller'],
        'locations.create' => ['admin', 'manager_agentie'],
        'locations.edit' => ['admin', 'manager_agentie'],
        'locations.delete' => ['admin'],
        
        // Reservations permissions
        'reservations.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari', 'vanzator'],
        'reservations.create' => ['admin', 'manager_vanzari', 'vanzator'],
        'reservations.edit' => ['admin', 'manager_vanzari', 'vanzator'],
        'reservations.delete' => ['admin', 'manager_vanzari'],
        'reservations.delete_own' => ['admin', 'manager_vanzari', 'vanzator'],
        'reservations.approve' => ['admin', 'manager_agentie', 'manager_vanzari'],
        
        // Clients permissions
        'clients.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari', 'vanzator'],
        'clients.create' => ['admin', 'manager_agentie', 'manager_vanzari', 'vanzator'],
        'clients.edit' => ['admin', 'manager_agentie', 'manager_vanzari', 'vanzator'],
        'clients.delete' => ['admin', 'manager_agentie'],
        'clients.transfer' => ['admin', 'manager_agentie'],
        
        // Firms permissions
        'firms.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari', 'vanzator'],
        'firms.create' => ['admin', 'manager_agentie', 'manager_vanzari'],
        'firms.edit' => ['admin', 'manager_agentie', 'manager_vanzari'],
        'firms.delete' => ['admin', 'manager_agentie'],
        
        // Decorations permissions
        'decorations.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari', 'vanzator', 'alpinist'],
        'decorations.create' => ['admin', 'manager_vanzari', 'vanzator', 'alpinist'],
        'decorations.edit' => ['admin', 'manager_agentie', 'manager_vanzari'],
        'decorations.delete' => ['admin', 'manager_agentie'],
        'decorations.assign' => ['admin', 'manager_agentie', 'manager_vanzari'],
        'decorations.execute' => ['admin', 'alpinist'],
        'decorations.upload_photos' => ['admin', 'alpinist'],
        'decorations.monitoring' => ['admin', 'alpinist'],
        
        // Invoices permissions
        'invoices.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari', 'manager', 'seller'],
        'invoices.create' => ['admin', 'manager_vanzari'],
        'invoices.edit' => ['admin', 'manager_vanzari'],
        'invoices.delete' => ['admin'],
        'invoices.export_bkp' => ['admin', 'manager_vanzari', 'vanzator'],
        
        // Received invoices permissions
        'received_invoices.view' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari'],
        'received_invoices.create' => ['admin', 'manager_agentie'],
        'received_invoices.edit' => ['admin', 'manager_agentie'],
        'received_invoices.delete' => ['admin'],
        
        // Users permissions
        'users.view' => ['admin', 'manager'],
        'users.view_alpinists' => ['admin', 'manager', 'alpinist'],
        'users.create' => ['admin'],
        'users.edit' => ['admin'],
        'users.delete' => ['admin'],
        
        // Statistics permissions
        'stats.view_internal' => ['admin', 'ceo', 'manager_agentie', 'manager_vanzari'],
        'stats.view_sellers' => ['admin', 'manager_vanzari'],
        
        // Approvals permissions
        'approvals.request' => ['admin', 'manager_vanzari', 'vanzator'],
        'approvals.manage' => ['admin', 'manager_agentie', 'manager_vanzari'],
        'approvals.ceo_approve' => ['admin', 'ceo'],
        'approvals.price_approve' => ['admin', 'manager_agentie', 'manager_vanzari', 'ceo'],
        
        // Export permissions
        'export.availability' => ['admin', 'manager_vanzari', 'vanzator'],
        'export.offers' => ['admin', 'manager_vanzari', 'vanzator'],
        'export.contracts' => ['admin', 'manager_vanzari', 'vanzator'],
        'export.bkp' => ['admin', 'manager_vanzari', 'vanzator'],
    ];
    
    public static function hasPermission($userRole, $permission) {
        return in_array($userRole, self::PERMISSIONS[$permission] ?? []);
    }
    
    public static function getUserPermissions($userRole) {
        $permissions = [];
        foreach (self::PERMISSIONS as $permission => $roles) {
            if (in_array($userRole, $roles)) {
                $permissions[] = $permission;
            }
        }
        return $permissions;
    }
}

// Helper function to check permissions
function requirePermission($user, $permission) {
    if (!$user || !RolePermissions::hasPermission($user['role'], $permission)) {
        http_response_code(403);
        echo json_encode([
            'error' => 'Insufficient permissions',
            'required_permission' => $permission,
            'user_role' => $user['role'] ?? 'unknown'
        ]);
        exit();
    }
}

// Helper function to check if user owns entity
function canAccessOwnEntity($user, $entityCreatorId) {
    return $user['id'] == $entityCreatorId;
}

// Helper function for auth + permission check
function requireAuthAndPermission($pdo, $secretKey, $permission) {
    $user = requireAuth($pdo, $secretKey);
    requirePermission($user, $permission);
    return $user;
}

// Helper function to log activities
function logActivity($pdo, $userId, $action, $entityType, $entityId, $oldValues = null, $newValues = null) {
    try {
        $stmt = $pdo->prepare("
            INSERT INTO activity_logs (user_id, action, entity_type, entity_id, old_values, new_values, ip_address, user_agent) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->execute([
            $userId,
            $action,
            $entityType,
            $entityId,
            $oldValues ? json_encode($oldValues) : null,
            $newValues ? json_encode($newValues) : null,
            $_SERVER['REMOTE_ADDR'] ?? null,
            $_SERVER['HTTP_USER_AGENT'] ?? null
        ]);
    } catch (Exception $e) {
        error_log("Error logging activity: " . $e->getMessage());
    }
}
?>
