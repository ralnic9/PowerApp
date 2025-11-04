<?php
// Users API endpoints
function handleUsers($pdo, $secretKey, $method, $input = []) {
    $user = requireAuth($pdo, $secretKey);
    
    // Check permissions based on user role
    if ($user['role'] === 'alpinist') {
        requirePermission($user, 'users.view_alpinists');
    } else {
        requirePermission($user, 'users.view');
    }
    
    if ($method === 'GET') {
        try {
            if ($user['role'] === 'alpinist') {
                // Alpinistii văd doar alpinistii pentru asignare
                $stmt = $pdo->prepare("SELECT id, username, role, comune, created_at FROM users WHERE role = 'alpinist' ORDER BY username");
            } else {
                // Adminii și managerii văd toți utilizatorii
                $stmt = $pdo->prepare("SELECT id, username, role, comune, created_at FROM users ORDER BY role, username");
            }
            $stmt->execute();
            $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'users' => $users
            ]);
        } catch (Exception $e) {
            error_log("Error getting users: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        requirePermission($user, 'users.create');
        try {
            $data = $input;
            
            // Validări
            if (empty($data['username']) || empty($data['password']) || empty($data['role'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Username, password și rol sunt obligatorii']);
                exit();
            }
            
            // Verifică dacă username-ul există deja
            $checkStmt = $pdo->prepare("SELECT id FROM users WHERE username = ?");
            $checkStmt->execute([$data['username']]);
            if ($checkStmt->fetch()) {
                http_response_code(400);
                echo json_encode(['error' => 'Username-ul există deja']);
                exit();
            }
            
            // Hash password
            $hashedPassword = hashPassword($data['password']);
            
            $stmt = $pdo->prepare("INSERT INTO users (username, password, role, comune) VALUES (?, ?, ?, ?)");
            $stmt->execute([
                $data['username'],
                $hashedPassword,
                $data['role'],
                $data['comune'] ?? ''
            ]);
            
            $newUserId = $pdo->lastInsertId();
            
            // CRITICAL: Invalidate cache AFTER creation
            invalidateRelatedCache('users', $newUserId);
            
            // Log activitatea
            logActivity($pdo, $user['id'], 'CREATE_USER', 'users', $newUserId, null, [
                'username' => $data['username'],
                'role' => $data['role']
            ]);
            
            echo json_encode([
                'success' => true,
                'message' => 'Utilizator creat cu succes',
                'user_id' => $newUserId
            ]);
        } catch (Exception $e) {
            error_log("Error creating user: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Eroare la crearea utilizatorului']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual user operations
function handleUserById($pdo, $secretKey, $method, $userId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'users.view');
    
    if ($method === 'PUT') {
        requirePermission($user, 'users.edit');
        try {
            $data = $input;
            
            // Nu permitem modificarea propriului rol de către admin
            if ($user['id'] == $userId && isset($data['role']) && $data['role'] !== $user['role']) {
                http_response_code(400);
                echo json_encode(['error' => 'Nu poți să îți modifici propriul rol']);
                exit();
            }
            
            // Construiește query-ul dinamic
            $updates = [];
            $params = [];
            
            if (isset($data['username'])) {
                // Verifică dacă username-ul există deja
                $checkStmt = $pdo->prepare("SELECT id FROM users WHERE username = ? AND id != ?");
                $checkStmt->execute([$data['username'], $userId]);
                if ($checkStmt->fetch()) {
                    http_response_code(400);
                    echo json_encode(['error' => 'Username-ul există deja']);
                    exit();
                }
                $updates[] = "username = ?";
                $params[] = $data['username'];
            }
            
            if (isset($data['password']) && !empty($data['password'])) {
                $updates[] = "password = ?";
                $params[] = hashPassword($data['password']);
            }
            
            if (isset($data['role'])) {
                $updates[] = "role = ?";
                $params[] = $data['role'];
            }
            
            if (isset($data['comune'])) {
                $updates[] = "comune = ?";
                $params[] = $data['comune'];
            }
            
            if (empty($updates)) {
                http_response_code(400);
                echo json_encode(['error' => 'Nu au fost furnizate date pentru actualizare']);
                exit();
            }
            
            $params[] = $userId;
            $sql = "UPDATE users SET " . implode(', ', $updates) . " WHERE id = ?";
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            
            // CRITICAL: Invalidate cache AFTER update
            invalidateRelatedCache('users', $userId);
            
            // Log activitatea
            logActivity($pdo, $user['id'], 'UPDATE_USER', 'users', $userId, null, $data);
            
            echo json_encode([
                'success' => true,
                'message' => 'Utilizator actualizat cu succes'
            ]);
        } catch (Exception $e) {
            error_log("Error updating user: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Eroare la actualizarea utilizatorului']);
        }
    } elseif ($method === 'DELETE') {
        requirePermission($user, 'users.delete');
        try {
            // Nu permitem ștergerea propriului cont
            if ($user['id'] == $userId) {
                http_response_code(400);
                echo json_encode(['error' => 'Nu poți să îți ștergi propriul cont']);
                exit();
            }
            
            // Verifică dacă utilizatorul există
            $checkStmt = $pdo->prepare("SELECT username, role FROM users WHERE id = ?");
            $checkStmt->execute([$userId]);
            $targetUser = $checkStmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$targetUser) {
                http_response_code(404);
                echo json_encode(['error' => 'Utilizatorul nu a fost găsit']);
                exit();
            }
            
            // CRITICAL: Invalidate cache ÎNAINTE de ștergere
            invalidateRelatedCache('users', $userId);
            
            $stmt = $pdo->prepare("DELETE FROM users WHERE id = ?");
            $stmt->execute([$userId]);
            
            // Log activitatea
            logActivity($pdo, $user['id'], 'DELETE_USER', 'users', $userId, $targetUser, null);
            
            echo json_encode([
                'success' => true,
                'message' => 'Utilizator șters cu succes'
            ]);
        } catch (Exception $e) {
            error_log("Error deleting user: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Eroare la ștergerea utilizatorului']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Get alpinists for decoration tasks assignment
function handleAlpinists($pdo, $secretKey, $method, $input = []) {
    $user = requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT id, username FROM users WHERE role = 'alpinist' ORDER BY username");
            $stmt->execute();
            $alpinists = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'alpinists' => $alpinists
            ]);
        } catch (Exception $e) {
            error_log("Error getting alpinists: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

