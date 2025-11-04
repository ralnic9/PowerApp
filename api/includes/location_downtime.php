<?php
// Location Downtime API endpoints
// Funcționalitate pentru tracking-ul perioadelor de nefuncționare ale locațiilor

function handleLocationDowntime($pdo, $secretKey, $method, $path, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.view');
    
    if ($method === 'GET') {
        try {
            $locationId = $input['location_id'] ?? null;
            $status = $input['status'] ?? 'all';
            
            $sql = "
                SELECT 
                    ld.*,
                    l.city,
                    l.address,
                    l.client,
                    l.ratecard,
                    l.rental_fee,
                    u1.username as reported_by_name,
                    u2.username as resolved_by_name
                FROM location_downtime ld
                JOIN locatii l ON ld.location_id = l.id
                LEFT JOIN users u1 ON ld.reported_by_id = u1.id
                LEFT JOIN users u2 ON ld.resolved_by_id = u2.id
                WHERE 1=1
            ";
            
            $params = [];
            
            if ($locationId) {
                $sql .= " AND ld.location_id = ?";
                $params[] = $locationId;
            }
            
            if ($status !== 'all') {
                $sql .= " AND ld.status = ?";
                $params[] = $status;
            }
            
            $sql .= " ORDER BY ld.start_date DESC, ld.created_at DESC";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $downtimes = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Format downtime data
            $formatted_downtimes = array_map(function($downtime) {
                return [
                    'id' => $downtime['id'],
                    'location_id' => $downtime['location_id'],
                    'location_name' => $downtime['city'] . ' - ' . $downtime['address'],
                    'location_client' => $downtime['client'],
                    'start_date' => $downtime['start_date'],
                    'end_date' => $downtime['end_date'],
                    'reason' => $downtime['reason'],
                    'description' => $downtime['description'],
                    'reported_by_id' => $downtime['reported_by_id'],
                    'reported_by_name' => $downtime['reported_by_name'],
                    'resolved_by_id' => $downtime['resolved_by_id'],
                    'resolved_by_name' => $downtime['resolved_by_name'],
                    'status' => $downtime['status'],
                    'estimated_resolution_date' => $downtime['estimated_resolution_date'],
                    'cost_impact' => (float)$downtime['cost_impact'],
                    'client_notified' => (bool)$downtime['client_notified'],
                    'client_notification_date' => $downtime['client_notification_date'],
                    'created_at' => $downtime['created_at'],
                    'updated_at' => $downtime['updated_at'],
                    'duration_days' => $downtime['end_date'] ? 
                        (strtotime($downtime['end_date']) - strtotime($downtime['start_date'])) / (24 * 60 * 60) :
                        (time() - strtotime($downtime['start_date'])) / (24 * 60 * 60)
                ];
            }, $downtimes);
            
            echo json_encode($formatted_downtimes);
            
        } catch (Exception $e) {
            error_log("Error getting location downtime: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLocationDowntimeCreate($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.edit');
    
    if ($method === 'POST') {
        try {
            $locationId = $input['location_id'] ?? null;
            $startDate = $input['start_date'] ?? null;
            $endDate = $input['end_date'] ?? null;
            $reason = $input['reason'] ?? 'other';
            $description = $input['description'] ?? '';
            $estimatedResolutionDate = $input['estimated_resolution_date'] ?? null;
            $costImpact = $input['cost_impact'] ?? 0;
            
            if (!$locationId || !$startDate) {
                http_response_code(400);
                echo json_encode(['error' => 'Location ID and start date are required']);
                return;
            }
            
            // Validate reason
            $validReasons = ['material_broken', 'technical_issue', 'weather', 'maintenance', 'other'];
            if (!in_array($reason, $validReasons)) {
                http_response_code(400);
                echo json_encode(['error' => 'Invalid reason']);
                return;
            }
            
            // Check for overlapping downtime periods
            $overlapSql = "
                SELECT id FROM location_downtime 
                WHERE location_id = ? 
                AND status = 'active'
                AND (
                    (start_date <= ? AND (end_date IS NULL OR end_date >= ?)) OR
                    (start_date <= ? AND end_date IS NULL)
                )
            ";
            $overlapStmt = $pdo->prepare($overlapSql);
            $overlapStmt->execute([$locationId, $startDate, $startDate, $endDate ?: $startDate]);
            
            if ($overlapStmt->fetch()) {
                http_response_code(400);
                echo json_encode(['error' => 'Overlapping downtime period exists']);
                return;
            }
            
            // Insert new downtime record
            $stmt = $pdo->prepare("
                INSERT INTO location_downtime (
                    location_id, start_date, end_date, reason, description,
                    reported_by_id, status, estimated_resolution_date, cost_impact
                ) VALUES (?, ?, ?, ?, ?, ?, 'active', ?, ?)
            ");
            
            $stmt->execute([
                $locationId,
                $startDate,
                $endDate,
                $reason,
                $description,
                $user['id'],
                $estimatedResolutionDate,
                $costImpact
            ]);
            
            $downtimeId = $pdo->lastInsertId();
            
            // Log activity
            logActivity($pdo, $user['id'], 'create', 'location_downtime', $downtimeId, null, [
                'location_id' => $locationId,
                'start_date' => $startDate,
                'reason' => $reason
            ]);
            
            echo json_encode([
                'success' => true,
                'id' => $downtimeId,
                'message' => 'Downtime period created successfully'
            ]);
            
        } catch (Exception $e) {
            error_log("Error creating location downtime: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLocationDowntimeUpdate($pdo, $secretKey, $method, $downtimeId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.edit');
    
    if ($method === 'PUT') {
        try {
            // Get current downtime record
            $stmt = $pdo->prepare("SELECT * FROM location_downtime WHERE id = ?");
            $stmt->execute([$downtimeId]);
            $currentDowntime = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$currentDowntime) {
                http_response_code(404);
                echo json_encode(['error' => 'Downtime record not found']);
                return;
            }
            
            $endDate = $input['end_date'] ?? null;
            $description = $input['description'] ?? $currentDowntime['description'];
            $estimatedResolutionDate = $input['estimated_resolution_date'] ?? $currentDowntime['estimated_resolution_date'];
            $costImpact = $input['cost_impact'] ?? $currentDowntime['cost_impact'];
            $clientNotified = $input['client_notified'] ?? $currentDowntime['client_notified'];
            
            // If end_date is provided, mark as resolved
            $status = $endDate ? 'resolved' : $currentDowntime['status'];
            $resolvedById = $endDate ? $user['id'] : $currentDowntime['resolved_by_id'];
            $clientNotificationDate = $clientNotified && !$currentDowntime['client_notified'] ? 
                date('Y-m-d H:i:s') : $currentDowntime['client_notification_date'];
            
            $updateStmt = $pdo->prepare("
                UPDATE location_downtime SET
                    end_date = ?,
                    description = ?,
                    estimated_resolution_date = ?,
                    cost_impact = ?,
                    client_notified = ?,
                    client_notification_date = ?,
                    status = ?,
                    resolved_by_id = ?
                WHERE id = ?
            ");
            
            $updateStmt->execute([
                $endDate,
                $description,
                $estimatedResolutionDate,
                $costImpact,
                $clientNotified,
                $clientNotificationDate,
                $status,
                $resolvedById,
                $downtimeId
            ]);
            
            // Log activity
            logActivity($pdo, $user['id'], 'update', 'location_downtime', $downtimeId, $currentDowntime, [
                'end_date' => $endDate,
                'status' => $status,
                'client_notified' => $clientNotified
            ]);
            
            echo json_encode([
                'success' => true,
                'message' => 'Downtime record updated successfully'
            ]);
            
        } catch (Exception $e) {
            error_log("Error updating location downtime: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleLocationDowntimeDelete($pdo, $secretKey, $method, $downtimeId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.edit');
    
    if ($method === 'DELETE') {
        try {
            // Get downtime record before deletion
            $stmt = $pdo->prepare("SELECT * FROM location_downtime WHERE id = ?");
            $stmt->execute([$downtimeId]);
            $downtime = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$downtime) {
                http_response_code(404);
                echo json_encode(['error' => 'Downtime record not found']);
                return;
            }
            
            // Delete downtime record
            $deleteStmt = $pdo->prepare("DELETE FROM location_downtime WHERE id = ?");
            $deleteStmt->execute([$downtimeId]);
            
            // Log activity
            logActivity($pdo, $user['id'], 'delete', 'location_downtime', $downtimeId, $downtime, null);
            
            echo json_encode([
                'success' => true,
                'message' => 'Downtime record deleted successfully'
            ]);
            
        } catch (Exception $e) {
            error_log("Error deleting location downtime: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Function to get downtime statistics for billing
function getLocationDowntimeStats($pdo, $locationId, $startDate, $endDate) {
    try {
        $stmt = $pdo->prepare("
            SELECT 
                COUNT(*) as downtime_periods,
                SUM(
                    CASE 
                        WHEN end_date IS NULL THEN DATEDIFF(?, start_date)
                        ELSE DATEDIFF(LEAST(end_date, ?), GREATEST(start_date, ?))
                    END
                ) as total_downtime_days,
                SUM(cost_impact) as total_cost_impact
            FROM location_downtime 
            WHERE location_id = ? 
            AND status IN ('active', 'resolved')
            AND (
                (start_date <= ? AND (end_date IS NULL OR end_date >= ?)) OR
                (start_date <= ? AND end_date IS NULL)
            )
        ");
        
        $stmt->execute([
            $endDate, $endDate, $startDate, $locationId,
            $endDate, $startDate, $endDate
        ]);
        
        return $stmt->fetch(PDO::FETCH_ASSOC);
        
    } catch (Exception $e) {
        error_log("Error getting downtime stats: " . $e->getMessage());
        return null;
    }
}
?>



