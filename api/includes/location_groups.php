<?php
// Location Groups API endpoints
// Funcționalitate pentru gestionarea grupurilor de locații folosind câmpul grup existent

function handleLocationGroups($pdo, $secretKey, $method, $path, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.view');
    
    if ($method === 'GET') {
        try {
            // Get all groups from location_groups table with location counts
            $sql = "
                SELECT 
                    lg.id,
                    lg.name,
                    lg.description,
                    lg.color,
                    lg.created_at,
                    lg.updated_at,
                    COUNT(l.id) as location_count
                FROM location_groups lg
                LEFT JOIN locatii l ON lg.name = l.grup
                GROUP BY lg.id, lg.name, lg.description, lg.color, lg.created_at, lg.updated_at
                ORDER BY lg.name ASC
            ";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute();
            $groups = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Format groups data
            $formatted_groups = array_map(function($group) {
                return [
                    'id' => (int)$group['id'],
                    'name' => $group['name'],
                    'description' => $group['description'],
                    'color' => $group['color'],
                    'location_count' => (int)$group['location_count'],
                    'created_at' => $group['created_at'],
                    'updated_at' => $group['updated_at']
                ];
            }, $groups);
            
            echo json_encode($formatted_groups);
        } catch (Exception $e) {
            error_log("Error getting location groups: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data || !isset($data['name']) || empty(trim($data['name']))) {
                http_response_code(400);
                echo json_encode(['error' => 'Group name is required']);
                return;
            }
            
            $name = trim($data['name']);
            $description = isset($data['description']) ? trim($data['description']) : '';
            $color = isset($data['color']) ? trim($data['color']) : '#667eea';
            
            // Check if group name already exists
            $check_sql = "SELECT id FROM location_groups WHERE name = ?";
            $check_stmt = $pdo->prepare($check_sql);
            $check_stmt->execute([$name]);
            
            if ($check_stmt->fetch()) {
                http_response_code(409);
                echo json_encode(['error' => 'Group name already exists']);
                return;
            }
            
            // Create new group
            $sql = "
                INSERT INTO location_groups (name, description, color, created_at, updated_at)
                VALUES (?, ?, ?, NOW(), NOW())
            ";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$name, $description, $color]);
            
            $groupId = $pdo->lastInsertId();
            
            // Return created group
            echo json_encode([
                'id' => (int)$groupId,
                'name' => $name,
                'description' => $description,
                'color' => $color,
                'location_count' => 0,
                'created_at' => date('Y-m-d H:i:s'),
                'updated_at' => date('Y-m-d H:i:s')
            ]);
        } catch (Exception $e) {
            error_log("Error creating location group: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLocationGroupDetails($pdo, $secretKey, $method, $groupName, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.view');
    
    if ($method === 'GET') {
        try {
            // Get locations in this group
            $locations_sql = "
                SELECT 
                    id, city, address, county, sqm, ratecard, pret_vanzare, pret_flotant,
                    status, observatii, type, client, photo_link, gps, code, size,
                    illumination, face, is_mobile, decoration_cost, grup
                FROM locatii 
                WHERE grup = ?
                ORDER BY city, address
            ";
            
            $locations_stmt = $pdo->prepare($locations_sql);
            $locations_stmt->execute([$groupName]);
            $locations = $locations_stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Format locations
            $formatted_locations = [];
            foreach ($locations as $loc) {
                $formatted_locations[] = [
                    'id' => (int)$loc['id'],
                    'nume' => $loc['city'] . ' - ' . $loc['address'],
                    'oras' => $loc['city'],
                    'adresa' => (!empty($loc['address']) && !empty($loc['city'])) ?
                               $loc['address'] . ', ' . $loc['city'] . ', ' . $loc['county'] :
                               ($loc['address'] ?: 'Fără adresă'),
                    'capacitate' => (int)$loc['sqm'],
                    'pret' => (float)($loc['ratecard'] ?: $loc['pret_vanzare']),
                    'status' => $loc['status'] ?: 'disponibil',
                    'descriere' => $loc['observatii'],
                    'imagine' => $loc['photo_link'],
                    'tip' => $loc['type'],
                    'grup' => $loc['grup'],
                    'client' => $loc['client'],
                    'gps' => $loc['gps'],
                    'cod' => $loc['code'],
                    'dimensiune' => $loc['size'],
                    'linkFoto' => $loc['photo_link'],
                    'iluminare' => !empty($loc['illumination']) && strtolower($loc['illumination']) !== 'nu',
                    'pretRatecard' => (float)$loc['ratecard'],
                    'pretVanzare' => (float)$loc['pret_vanzare'],
                    'pretFlotant' => (float)$loc['pret_flotant'],
                    'judet' => $loc['county'],
                    'fata' => $loc['face'] === 'Fața B' ? 'B' : 'A',
                    'esteMobila' => (bool)$loc['is_mobile'],
                    'suprafata' => (int)$loc['sqm'],
                    'tipSuport' => $loc['type'],
                    'material' => 'Blockout',
                    'costuriDecorare' => (float)$loc['decoration_cost']
                ];
            }
            
            echo json_encode([
                'name' => $groupName,
                'location_count' => count($formatted_locations),
                'locations' => $formatted_locations
            ]);
        } catch (Exception $e) {
            error_log("Error getting location group details: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            // Check if group exists
            $check_sql = "SELECT id FROM location_groups WHERE name = ?";
            $check_stmt = $pdo->prepare($check_sql);
            $check_stmt->execute([$groupName]);
            
            if (!$check_stmt->fetch()) {
                http_response_code(404);
                echo json_encode(['error' => 'Group not found']);
                return;
            }
            
            // Remove grup from all locations in this group
            $update_locations_sql = "UPDATE locatii SET grup = NULL WHERE grup = ?";
            $update_locations_stmt = $pdo->prepare($update_locations_sql);
            $update_locations_stmt->execute([$groupName]);
            
            $affectedRows = $update_locations_stmt->rowCount();
            
            // Delete the group from location_groups table
            $delete_sql = "DELETE FROM location_groups WHERE name = ?";
            $delete_stmt = $pdo->prepare($delete_sql);
            $delete_stmt->execute([$groupName]);
            
            echo json_encode([
                'message' => "Group '$groupName' deleted successfully. $affectedRows locations removed from group.",
                'affected_locations' => $affectedRows
            ]);
        } catch (Exception $e) {
            error_log("Error deleting location group: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLocationGroupMembership($pdo, $secretKey, $method, $groupName, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.edit');
    
    if ($method === 'POST') {
        try {
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data || !isset($data['location_ids']) || !is_array($data['location_ids'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Location IDs array is required']);
                return;
            }
            
            $locationIds = array_map('intval', $data['location_ids']);
            
            if (empty($locationIds)) {
                http_response_code(400);
                echo json_encode(['error' => 'At least one location ID is required']);
                return;
            }
            
            // Update locations to belong to this group
            $placeholders = str_repeat('?,', count($locationIds) - 1) . '?';
            $sql = "UPDATE locatii SET grup = ? WHERE id IN ($placeholders)";
            
            $params = array_merge([$groupName], $locationIds);
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            
            $affectedRows = $stmt->rowCount();
            
            echo json_encode([
                'message' => "Successfully added $affectedRows locations to group '$groupName'",
                'affected_locations' => $affectedRows
            ]);
        } catch (Exception $e) {
            error_log("Error adding locations to group: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            $data = json_decode(file_get_contents('php://input'), true);
            
            if (!$data || !isset($data['location_ids']) || !is_array($data['location_ids'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Location IDs array is required']);
                return;
            }
            
            $locationIds = array_map('intval', $data['location_ids']);
            
            if (empty($locationIds)) {
                http_response_code(400);
                echo json_encode(['error' => 'At least one location ID is required']);
                return;
            }
            
            // Remove grup from locations
            $placeholders = str_repeat('?,', count($locationIds) - 1) . '?';
            $sql = "UPDATE locatii SET grup = NULL WHERE id IN ($placeholders) AND grup = ?";
            
            $params = array_merge($locationIds, [$groupName]);
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            
            $affectedRows = $stmt->rowCount();
            
            echo json_encode([
                'message' => "Successfully removed $affectedRows locations from group '$groupName'",
                'affected_locations' => $affectedRows
            ]);
        } catch (Exception $e) {
            error_log("Error removing locations from group: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>
