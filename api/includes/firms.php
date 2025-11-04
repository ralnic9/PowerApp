<?php
// Firms API endpoints
function handleFirms($pdo, $secretKey, $method, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM firme ORDER BY id");
            $stmt->execute();
            $firms = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $formatted_firms = array_map(function($firm) {
                return [
                    'id' => $firm['id'],
                    'nume' => $firm['nume'],
                    'cui' => $firm['cui'],
                    'adresa' => $firm['adresa']
                ];
            }, $firms);
            
            echo json_encode($formatted_firms);
        } catch (Exception $e) {
            error_log("Error getting firms: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                INSERT INTO firme (nume, cui, adresa)
                VALUES (?, ?, ?)
            ");
            $stmt->execute([
                $data['nume'],
                $data['cui'] ?? null,
                $data['adresa'] ?? null
            ]);
            $firm_id = $pdo->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'id' => $firm_id,
                'nume' => $data['nume'],
                'cui' => $data['cui'] ?? null,
                'adresa' => $data['adresa'] ?? null
            ]);
        } catch (Exception $e) {
            error_log("Error creating firm: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual firm operations
function handleFirmById($pdo, $secretKey, $method, $firmId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM firme WHERE id = ?");
            $stmt->execute([$firmId]);
            $firm = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$firm) {
                http_response_code(404);
                echo json_encode(['error' => 'Firm not found']);
                return;
            }
            
            echo json_encode([
                'id' => $firm['id'],
                'nume' => $firm['nume'],
                'cui' => $firm['cui'],
                'adresa' => $firm['adresa']
            ]);
        } catch (Exception $e) {
            error_log("Error getting firm: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'PUT') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                UPDATE firme SET 
                    nume = ?, cui = ?, adresa = ?
                WHERE id = ?
            ");
            $stmt->execute([
                $data['nume'],
                $data['cui'] ?? null,
                $data['adresa'] ?? null,
                $firmId
            ]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Firm not found']);
                return;
            }
            
            echo json_encode([
                'success' => true,
                'id' => $firmId,
                'nume' => $data['nume'],
                'cui' => $data['cui'] ?? null,
                'adresa' => $data['adresa'] ?? null
            ]);
        } catch (Exception $e) {
            error_log("Error updating firm: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            $stmt = $pdo->prepare("DELETE FROM firme WHERE id = ?");
            $stmt->execute([$firmId]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Firm not found']);
                return;
            }
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error deleting firm: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

