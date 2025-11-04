<?php
// Upload API endpoints
function handleLocationImageUpload($pdo, $secretKey, $method, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'POST') {
        try {
            // Verifică upload-ul
            if (!isset($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
                http_response_code(400);
                echo json_encode(['error' => 'No image uploaded or upload error']);
                exit();
            }
            
            $file = $_FILES['image'];
            $location_id = $_POST['location_id'] ?? null;
            
            // Validare tip fișier
            $allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
            if (!in_array($file['type'], $allowed_types)) {
                http_response_code(400);
                echo json_encode(['error' => 'Invalid file type. Only JPEG, PNG, GIF, WebP allowed']);
                exit();
            }
            
            // Validare dimensiune (max 10MB)
            $max_size = 10 * 1024 * 1024; // 10MB
            if ($file['size'] > $max_size) {
                http_response_code(400);
                echo json_encode(['error' => 'File too large. Maximum size is 10MB']);
                exit();
            }
            
            // Generare nume unic pentru fișier
            $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
            $filename = 'location_' . ($location_id ? $location_id . '_' : '') . uniqid() . '_' . time() . '.' . $extension;
            $upload_dir = __DIR__ . '/../uploads/locations/';
            $file_path = $upload_dir . $filename;
            
            // Creare director dacă nu există
            if (!file_exists($upload_dir)) {
                mkdir($upload_dir, 0755, true);
            }
            
            // Mutare fișier
            if (!move_uploaded_file($file['tmp_name'], $file_path)) {
                http_response_code(500);
                echo json_encode(['error' => 'Failed to save file']);
                exit();
            }
            
            // Generare URL relativ
            $relative_path = 'uploads/locations/' . $filename;
            
            echo json_encode([
                'success' => true,
                'filename' => $filename,
                'file_path' => $relative_path,
                'url' => $relative_path
            ]);
        } catch (Exception $e) {
            error_log("Error uploading location image: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle decoration photo upload
function handleDecorationPhotoUpload($pdo, $secretKey, $method, $taskId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'decorations.upload_photos');
    
    if ($method === 'POST') {
        try {
            // Verifică dacă task-ul există și utilizatorul are acces
            $stmt = $pdo->prepare("SELECT * FROM decorations_tasks WHERE id = ?");
            $stmt->execute([$taskId]);
            $task = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$task) {
                http_response_code(404);
                echo json_encode(['error' => 'Task not found']);
                exit();
            }
            
            // Alpiniștii pot uploada doar la task-urile lor
            if ($user['role'] === 'alpinist' && $task['assigned_to'] != $user['id']) {
                http_response_code(403);
                echo json_encode(['error' => 'Access denied']);
                exit();
            }
            
            // Verifică upload-ul
            if (!isset($_FILES['photo']) || $_FILES['photo']['error'] !== UPLOAD_ERR_OK) {
                http_response_code(400);
                echo json_encode(['error' => 'No photo uploaded or upload error']);
                exit();
            }
            
            $file = $_FILES['photo'];
            $photo_type = $_POST['photo_type'] ?? 'during';
            $description = $_POST['description'] ?? '';
            
            // Validare tip fișier
            $allowed_types = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
            if (!in_array($file['type'], $allowed_types)) {
                http_response_code(400);
                echo json_encode(['error' => 'Invalid file type. Only JPEG, PNG, GIF allowed']);
                exit();
            }
            
            // Validare dimensiune (max 10MB)
            if ($file['size'] > 10 * 1024 * 1024) {
                http_response_code(400);
                echo json_encode(['error' => 'File too large. Maximum 10MB allowed']);
                exit();
            }
            
            // Generare nume unic pentru fișier
            $extension = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
            $filename = $taskId . '_' . uniqid() . '_' . time() . '.' . $extension;
            $upload_dir = __DIR__ . '/../uploads/decorations/';
            $file_path = $upload_dir . $filename;
            
            // Creare director dacă nu există
            if (!file_exists($upload_dir)) {
                mkdir($upload_dir, 0755, true);
            }
            
            // Mutare fișier
            if (!move_uploaded_file($file['tmp_name'], $file_path)) {
                http_response_code(500);
                echo json_encode(['error' => 'Failed to save file']);
                exit();
            }
            
            // Salvare în baza de date
            $stmt = $pdo->prepare("
                INSERT INTO decoration_photos (
                    task_id, photo_type, file_name, file_path, file_size, 
                    mime_type, description, uploaded_by
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $taskId,
                $photo_type,
                $file['name'],
                'uploads/decorations/' . $filename,
                $file['size'],
                $file['type'],
                $description,
                $user['id']
            ]);
            
            $photo_id = $pdo->lastInsertId();
            logActivity($pdo, $user['id'], 'decorations.upload_photos', 'decoration_photos', $photo_id, null, "Uploaded photo for task: {$task['title']}");
            
            echo json_encode([
                'success' => true, 
                'photo_id' => $photo_id,
                'filename' => $filename,
                'file_path' => 'uploads/decorations/' . $filename
            ]);
        } catch (Exception $e) {
            error_log("Error uploading decoration photo: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle getting decoration photos
function handleDecorationPhotos($pdo, $secretKey, $method, $taskId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'decorations.view');
    
    if ($method === 'GET') {
        try {
            // Verifică acces la task
            $stmt = $pdo->prepare("SELECT * FROM decorations_tasks WHERE id = ?");
            $stmt->execute([$taskId]);
            $task = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$task) {
                http_response_code(404);
                echo json_encode(['error' => 'Task not found']);
                exit();
            }
            
            // Alpiniștii pot vedea doar pozele task-urilor lor
            if ($user['role'] === 'alpinist' && $task['assigned_to'] != $user['id']) {
                http_response_code(403);
                echo json_encode(['error' => 'Access denied']);
                exit();
            }
            
            $stmt = $pdo->prepare("
                SELECT dp.*, u.username as uploaded_by_name
                FROM decoration_photos dp
                LEFT JOIN users u ON dp.uploaded_by = u.id
                WHERE dp.task_id = ?
                ORDER BY dp.photo_type ASC, dp.upload_timestamp ASC
            ");
            $stmt->execute([$taskId]);
            $photos = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode($photos);
        } catch (Exception $e) {
            error_log("Error getting decoration photos: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

