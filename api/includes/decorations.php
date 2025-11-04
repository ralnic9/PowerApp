<?php
// Decorations API endpoints
function handleDecorations($pdo, $secretKey, $method, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            // Check if decoration_types table exists, otherwise use decorari table
            $stmt = $pdo->prepare("SHOW TABLES LIKE 'decoration_types'");
            $stmt->execute();
            $table_exists = $stmt->fetch();
            
            if ($table_exists) {
                $stmt = $pdo->prepare("SELECT * FROM decoration_types ORDER BY id");
                $stmt->execute();
                $decorations = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                $formatted_decorations = array_map(function($decoration) {
                    return [
                        'id' => (int)$decoration['id'],
                        'nume' => $decoration['nume'],
                        'descriere' => $decoration['descriere'] ?? null,
                        'pret' => (float)($decoration['pret'] ?? 0),
                        'status' => $decoration['status'] ?? 'active'
                    ];
                }, $decorations);
            } else {
                // Use decorari table with aggregated data
                $stmt = $pdo->prepare("
                    SELECT 
                        d.id,
                        CONCAT('Decorare ', d.id) as nume,
                        CONCAT('Cost decorare: ', COALESCE(d.decor_cost, 0), ' RON, Cost producție: ', COALESCE(d.prod_cost, 0), ' RON') as descriere,
                        CAST(COALESCE(d.decor_cost, 0) + COALESCE(d.prod_cost, 0) AS DECIMAL(10,2)) as pret,
                        'active' as status
                    FROM decorari d
                    ORDER BY d.id
                ");
                $stmt->execute();
                $decorations = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                $formatted_decorations = array_map(function($decoration) {
                    return [
                        'id' => (int)$decoration['id'],
                        'nume' => $decoration['nume'],
                        'descriere' => $decoration['descriere'],
                        'pret' => (float)$decoration['pret'],
                        'status' => $decoration['status']
                    ];
                }, $decorations);
            }
            
            echo json_encode($formatted_decorations);
        } catch (Exception $e) {
            error_log("Error getting decorations: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                INSERT INTO decoration_types (nume, descriere, pret, status)
                VALUES (?, ?, ?, ?)
            ");
            $stmt->execute([
                $data['nume'],
                $data['descriere'] ?? null,
                $data['pret'] ?? null,
                $data['status'] ?? 'active'
            ]);
            $decoration_id = $pdo->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'id' => $decoration_id,
                'nume' => $data['nume'],
                'descriere' => $data['descriere'] ?? null,
                'pret' => $data['pret'] ?? null,
                'status' => $data['status'] ?? 'active'
            ]);
        } catch (Exception $e) {
            error_log("Error creating decoration: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual decoration operations
function handleDecorationById($pdo, $secretKey, $method, $decorationId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM decoration_types WHERE id = ?");
            $stmt->execute([$decorationId]);
            $decoration = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$decoration) {
                http_response_code(404);
                echo json_encode(['error' => 'Decoration not found']);
                return;
            }
            
            echo json_encode([
                'id' => $decoration['id'],
                'nume' => $decoration['nume'],
                'descriere' => $decoration['descriere'] ?? null,
                'pret' => $decoration['pret'] ?? null,
                'status' => $decoration['status'] ?? 'active'
            ]);
        } catch (Exception $e) {
            error_log("Error getting decoration: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'PUT') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                UPDATE decoration_types SET 
                    nume = ?, descriere = ?, pret = ?, status = ?
                WHERE id = ?
            ");
            $stmt->execute([
                $data['nume'],
                $data['descriere'] ?? null,
                $data['pret'] ?? null,
                $data['status'] ?? 'active',
                $decorationId
            ]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Decoration not found']);
                return;
            }
            
            echo json_encode([
                'success' => true,
                'id' => $decorationId,
                'nume' => $data['nume'],
                'descriere' => $data['descriere'] ?? null,
                'pret' => $data['pret'] ?? null,
                'status' => $data['status'] ?? 'active'
            ]);
        } catch (Exception $e) {
            error_log("Error updating decoration: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            $stmt = $pdo->prepare("DELETE FROM decoration_types WHERE id = ?");
            $stmt->execute([$decorationId]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Decoration not found']);
                return;
            }
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error deleting decoration: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

