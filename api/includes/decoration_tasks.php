<?php
// Decoration Tasks API endpoints
function handleDecorationTasks($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'decorations.view');
    
    if ($method === 'GET') {
        try {
            // Cache pentru decoration tasks (3 minute)
            $cache_key = 'decoration_tasks_' . $user['role'] . '_' . $user['id'] . '_' . date('Y-m-d-H-i');
            $cache_file = sys_get_temp_dir() . '/focus_media_' . $cache_key . '.json';
            
            // Verifică dacă există cache valid
            if (file_exists($cache_file) && (time() - filemtime($cache_file)) < 180) {
                $cached_data = json_decode(file_get_contents($cache_file), true);
                if ($cached_data) {
                    echo json_encode($cached_data);
                    return;
                }
            }
            
            // Alpiniștii văd doar task-urile lor
            if ($user['role'] === 'alpinist') {
                $stmt = $pdo->prepare("
                    SELECT dt.*, l.city as location_name, l.address as location_address,
                           u_assigned.username as assigned_to_name,
                           u_created.username as created_by_name,
                           (SELECT COUNT(*) FROM decoration_photos dp WHERE dp.task_id = dt.id) as photos_count
                    FROM decorations_tasks dt
                    LEFT JOIN locatii l ON dt.location_id = l.id
                    LEFT JOIN users u_assigned ON dt.assigned_to = u_assigned.id
                    LEFT JOIN users u_created ON dt.created_by = u_created.id
                    WHERE dt.assigned_to = ?
                    ORDER BY dt.scheduled_date ASC, dt.priority DESC
                    LIMIT 100
                ");
                $stmt->execute([$user['id']]);
            } else {
                // Managerii și vânzătorii văd toate task-urile
                $stmt = $pdo->prepare("
                    SELECT dt.*, l.city as location_name, l.address as location_address,
                           u_assigned.username as assigned_to_name,
                           u_created.username as created_by_name,
                           (SELECT COUNT(*) FROM decoration_photos dp WHERE dp.task_id = dt.id) as photos_count
                    FROM decorations_tasks dt
                    LEFT JOIN locatii l ON dt.location_id = l.id
                    LEFT JOIN users u_assigned ON dt.assigned_to = u_assigned.id
                    LEFT JOIN users u_created ON dt.created_by = u_created.id
                    ORDER BY dt.scheduled_date ASC, dt.priority DESC
                    LIMIT 200
                ");
                $stmt->execute();
            }
            
            $tasks = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Salvează în cache
            file_put_contents($cache_file, json_encode($tasks));
            
            echo json_encode($tasks);
        } catch (Exception $e) {
            error_log("Error getting decoration tasks: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        requirePermission($user, 'decorations.create');
        try {
            $data = $input;
            
            // Validare date obligatorii
            if (!isset($data['location_id']) || !isset($data['assigned_to']) || !isset($data['title'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Missing required fields: location_id, assigned_to, title']);
                exit();
            }
            
            $stmt = $pdo->prepare("
                INSERT INTO decorations_tasks (
                    location_id, reservation_id, assigned_to, created_by, task_type,
                    title, description, priority, scheduled_date, start_time, end_time,
                    estimated_duration, production_cost, materials_needed, special_requirements,
                    access_instructions, safety_notes
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $data['location_id'],
                $data['reservation_id'] ?? null,
                $data['assigned_to'],
                $user['id'], // created_by
                $data['task_type'] ?? 'installation',
                $data['title'],
                $data['description'] ?? '',
                $data['priority'] ?? 'medium',
                $data['scheduled_date'] ?? null,
                $data['start_time'] ?? null,
                $data['end_time'] ?? null,
                $data['estimated_duration'] ?? null,
                $data['production_cost'] ?? 0.00,
                $data['materials_needed'] ?? '',
                $data['special_requirements'] ?? '',
                $data['access_instructions'] ?? '',
                $data['safety_notes'] ?? ''
            ]);
            
            $task_id = $pdo->lastInsertId();
            logActivity($pdo, $user['id'], 'decorations.create', 'decorations_tasks', $task_id, null, "Created decoration task: {$data['title']}");
            
            echo json_encode(['success' => true, 'id' => $task_id]);
        } catch (Exception $e) {
            error_log("Error creating decoration task: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual decoration task operations
function handleDecorationTaskById($pdo, $secretKey, $method, $taskId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'decorations.view');
    
    // Verifică dacă utilizatorul poate accesa acest task
    $stmt = $pdo->prepare("SELECT * FROM decorations_tasks WHERE id = ?");
    $stmt->execute([$taskId]);
    $task = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$task) {
        http_response_code(404);
        echo json_encode(['error' => 'Task not found']);
        exit();
    }
    
    // Alpiniștii pot accesa doar task-urile lor
    if ($user['role'] === 'alpinist' && $task['assigned_to'] != $user['id']) {
        http_response_code(403);
        echo json_encode(['error' => 'Access denied']);
        exit();
    }
    
    if ($method === 'GET') {
        try {
            // Obține task-ul cu detalii complete
            $stmt = $pdo->prepare("
                SELECT dt.*, l.city as location_name, l.address as location_address,
                       u_assigned.username as assigned_to_name,
                       u_created.username as created_by_name
                FROM decorations_tasks dt
                LEFT JOIN locatii l ON dt.location_id = l.id
                LEFT JOIN users u_assigned ON dt.assigned_to = u_assigned.id
                LEFT JOIN users u_created ON dt.created_by = u_created.id
                WHERE dt.id = ?
            ");
            $stmt->execute([$taskId]);
            $task_details = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Obține pozele asociate
            $stmt = $pdo->prepare("
                SELECT dp.*, u.username as uploaded_by_name
                FROM decoration_photos dp
                LEFT JOIN users u ON dp.uploaded_by = u.id
                WHERE dp.task_id = ?
                ORDER BY dp.upload_timestamp ASC
            ");
            $stmt->execute([$taskId]);
            $photos = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $task_details['photos'] = $photos;
            echo json_encode($task_details);
        } catch (Exception $e) {
            error_log("Error getting decoration task details: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'PUT') {
        try {
            $data = $input;
            
            // Alpiniștii pot actualiza doar status, completion_notes și actual_duration
            if ($user['role'] === 'alpinist') {
                $allowed_fields = ['status', 'completion_notes', 'actual_duration', 'weather_conditions'];
                $update_fields = [];
                $update_values = [];
                
                foreach ($allowed_fields as $field) {
                    if (isset($data[$field])) {
                        $update_fields[] = "$field = ?";
                        $update_values[] = $data[$field];
                    }
                }
                
                if (!empty($update_fields)) {
                    if (isset($data['status']) && $data['status'] === 'completed') {
                        $update_fields[] = "completed_at = CURRENT_TIMESTAMP";
                    }
                    
                    $update_fields[] = "updated_at = CURRENT_TIMESTAMP";
                    $update_values[] = $taskId;
                    
                    $stmt = $pdo->prepare("UPDATE decorations_tasks SET " . implode(', ', $update_fields) . " WHERE id = ?");
                    $stmt->execute($update_values);
                    
                    logActivity($pdo, $user['id'], 'decorations.update', 'decorations_tasks', $taskId, null, "Updated decoration task status");
                    
                    // Invalidează cache-ul pentru decoration tasks
                    $cache_pattern = sys_get_temp_dir() . '/focus_media_decoration_tasks_*.json';
                    $cache_files = glob($cache_pattern);
                    foreach ($cache_files as $cache_file) {
                        if (file_exists($cache_file)) {
                            unlink($cache_file);
                        }
                    }
                }
            } else {
                // Managerii pot actualiza toate câmpurile
                requirePermission($user, 'decorations.edit');
                
                $stmt = $pdo->prepare("
                    UPDATE decorations_tasks SET 
                        location_id = ?, assigned_to = ?, task_type = ?, title = ?, 
                        description = ?, priority = ?, status = ?, scheduled_date = ?,
                        start_time = ?, end_time = ?, estimated_duration = ?, production_cost = ?,
                        materials_needed = ?, special_requirements = ?, access_instructions = ?,
                        safety_notes = ?, completion_notes = ?, internal_notes = ?,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?
                ");
                
                $stmt->execute([
                    $data['location_id'] ?? $task['location_id'],
                    $data['assigned_to'] ?? $task['assigned_to'],
                    $data['task_type'] ?? $task['task_type'],
                    $data['title'] ?? $task['title'],
                    $data['description'] ?? $task['description'],
                    $data['priority'] ?? $task['priority'],
                    $data['status'] ?? $task['status'],
                    $data['scheduled_date'] ?? $task['scheduled_date'],
                    $data['start_time'] ?? $task['start_time'],
                    $data['end_time'] ?? $task['end_time'],
                    $data['estimated_duration'] ?? $task['estimated_duration'],
                    $data['production_cost'] ?? $task['production_cost'],
                    $data['materials_needed'] ?? $task['materials_needed'],
                    $data['special_requirements'] ?? $task['special_requirements'],
                    $data['access_instructions'] ?? $task['access_instructions'],
                    $data['safety_notes'] ?? $task['safety_notes'],
                    $data['completion_notes'] ?? $task['completion_notes'],
                    $data['internal_notes'] ?? $task['internal_notes'],
                    $taskId
                ]);
                
                logActivity($pdo, $user['id'], 'decorations.edit', 'decorations_tasks', $taskId, null, "Edited decoration task: {$task['title']}");
            }
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error updating decoration task: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        requirePermission($user, 'decorations.delete');
        try {
            $stmt = $pdo->prepare("DELETE FROM decorations_tasks WHERE id = ?");
            $stmt->execute([$taskId]);
            
            logActivity($pdo, $user['id'], 'decorations.delete', 'decorations_tasks', $taskId, null, "Deleted decoration task: {$task['title']}");
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error deleting decoration task: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

