<?php
// Rentals API endpoints
// Complete rental management functionality for locations

function handleRentals($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'reservations.view');
    
    if ($method === 'GET') {
        try {
            // Get all active rentals with enhanced details
            $sql = "
                SELECT 
                    r.*,
                    l.city as location_city,
                    l.address as location_address,
                    l.ratecard as location_ratecard,
                    l.photo_link as location_photo,
                    c.nume as client_name,
                    c.email as client_email,
                    c.telefon as client_phone,
                    f.nume as firma_name,
                    f.cui as firma_cui,
                    u.username as created_by_name
                FROM rezervari r
                LEFT JOIN locatii l ON r.loc_id = l.id
                LEFT JOIN clienti c ON r.client_id = c.id
                LEFT JOIN firme f ON r.firma_id = f.id
                LEFT JOIN users u ON r.created_by = u.id
                WHERE r.status = 'active' OR r.status = 'confirmed'
                ORDER BY r.data_start DESC, r.created_at DESC
            ";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute();
            $rentals = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Format rental data with additional calculations
            $formatted_rentals = array_map(function($rental) {
                $startDate = new DateTime($rental['data_start']);
                $endDate = new DateTime($rental['data_end']);
                $now = new DateTime();
                
                $totalDays = $startDate->diff($endDate)->days;
                $daysRemaining = $now > $endDate ? 0 : $now->diff($endDate)->days;
                $progressPercent = $totalDays > 0 ? max(0, min(100, (($totalDays - $daysRemaining) / $totalDays) * 100)) : 0;
                
                return [
                    'id' => (int)$rental['id'],
                    'location_id' => (int)$rental['loc_id'],
                    'location_name' => $rental['location_city'] . ' - ' . $rental['location_address'],
                    'location_photo' => $rental['location_photo'],
                    'client_id' => (int)$rental['client_id'],
                    'client_name' => $rental['client_name'],
                    'client_email' => $rental['client_email'],
                    'client_phone' => $rental['client_phone'],
                    'firma_id' => $rental['firma_id'] ? (int)$rental['firma_id'] : null,
                    'firma_name' => $rental['firma_name'],
                    'firma_cui' => $rental['firma_cui'],
                    'data_start' => $rental['data_start'],
                    'data_end' => $rental['data_end'],
                    'suma' => (float)$rental['suma'],
                    'campaign' => $rental['campaign'],
                    'status' => $rental['status'],
                    'observatii' => $rental['observatii'],
                    'created_by' => $rental['created_by_name'],
                    'created_at' => $rental['created_at'],
                    
                    // Calculated fields
                    'total_days' => $totalDays,
                    'days_remaining' => $daysRemaining,
                    'progress_percent' => round($progressPercent, 1),
                    'is_active' => $now >= $startDate && $now <= $endDate,
                    'is_upcoming' => $now < $startDate,
                    'is_expired' => $now > $endDate,
                    'daily_rate' => $totalDays > 0 ? round((float)$rental['suma'] / $totalDays, 2) : 0,
                    
                    // Additional costs
                    'decor_cost' => (float)($rental['decor_cost'] ?? 0),
                    'prod_cost' => (float)($rental['prod_cost'] ?? 0),
                    'total_cost' => (float)$rental['suma'] + (float)($rental['decor_cost'] ?? 0) + (float)($rental['prod_cost'] ?? 0),
                ];
            }, $rentals);
            
            echo json_encode($formatted_rentals);
        } catch (Exception $e) {
            error_log("Error getting rentals: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        requirePermission($user, 'reservations.create');
        
        try {
            $data = $input;
            
            // Validate required fields
            $required_fields = ['loc_id', 'client_id', 'data_start', 'data_end', 'suma'];
            foreach ($required_fields as $field) {
                if (empty($data[$field])) {
                    http_response_code(400);
                    echo json_encode(['error' => "Câmpul $field este obligatoriu"]);
                    return;
                }
            }
            
            // Validate dates
            $startDate = DateTime::createFromFormat('Y-m-d', $data['data_start']);
            $endDate = DateTime::createFromFormat('Y-m-d', $data['data_end']);
            
            if (!$startDate || !$endDate) {
                http_response_code(400);
                echo json_encode(['error' => 'Format dată invalid. Folosește YYYY-MM-DD']);
                return;
            }
            
            if ($startDate >= $endDate) {
                http_response_code(400);
                echo json_encode(['error' => 'Data de început trebuie să fie înainte de data de sfârșit']);
                return;
            }
            
            // Check if location is available for the period
            $conflictSql = "
                SELECT id FROM rezervari 
                WHERE loc_id = ? 
                AND approval_status NOT IN ('rejected', 'expired')
                AND (
                    (data_start < ? AND data_end > ?) OR
                    (data_start < ? AND data_end > ?) OR
                    (data_start >= ? AND data_end <= ?)
                )
            ";
            
            $conflictStmt = $pdo->prepare($conflictSql);
            $conflictStmt->execute([
                $data['loc_id'],
                $data['data_start'], $data['data_start'],
                $data['data_end'], $data['data_end'],
                $data['data_start'], $data['data_end']
            ]);
            
            if ($conflictStmt->fetch()) {
                http_response_code(400);
                echo json_encode(['error' => 'Locația nu este disponibilă în perioada selectată']);
                return;
            }
            
            // Determine approval requirements
            $interval = $startDate->diff($endDate);
            $durationDays = $interval->days;
            
            $requiresApproval = false;
            $approvalStatus = 'approved';
            $approvalLevel = 'none';
            
            // For now, disable approval requirements - all rentals are confirmed immediately
            // TODO: Re-enable approval logic if needed in the future
            
            // Check pricing against ratecard - disabled for now
            /*
            $locationStmt = $pdo->prepare("SELECT ratecard, pret_vanzare FROM locatii WHERE id = ?");
            $locationStmt->execute([$data['loc_id']]);
            $location = $locationStmt->fetch(PDO::FETCH_ASSOC);
            
            if ($location) {
                $ratecard = (float)$location['ratecard'];
                $sellingPrice = (float)$location['pret_vanzare'];
                $proposedPrice = (float)$data['suma'];
                
                // If price is significantly below ratecard, requires approval
                if ($ratecard > 0 && $proposedPrice < ($ratecard * 0.8)) {
                    $requiresApproval = true;
                    $approvalStatus = 'pending';
                    $approvalLevel = 'manager';
                }
            }
            */
            
            // Get client name for the client field
            $clientName = '';
            if (isset($data['client_id'])) {
                $clientStmt = $pdo->prepare("SELECT nume_client, nume_firma, nume FROM clienti WHERE id = ?");
                $clientStmt->execute([$data['client_id']]);
                $client = $clientStmt->fetch(PDO::FETCH_ASSOC);
                if ($client) {
                    $clientName = $client['nume_client'] ?: $client['nume_firma'] ?: $client['nume'] ?: '';
                }
            }
            
            // Insert rental record
            $insertSql = "
                INSERT INTO rezervari (
                    loc_id, client_id, client, firma_id, data_start, data_end, suma,
                    campaign, billing_notes, approval_status, requires_approval,
                    decor_cost, prod_cost, created_by_id, created_on
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())
            ";
            
            $stmt = $pdo->prepare($insertSql);
            $stmt->execute([
                $data['loc_id'],
                $data['client_id'],
                $clientName,
                $data['firma_id'] ?? null,
                $data['data_start'],
                $data['data_end'],
                $data['suma'],
                $data['campaign'] ?? '',
                $data['observatii'] ?? '',
                $approvalStatus,
                $requiresApproval ? 1 : 0,
                $data['decor_cost'] ?? 0,
                $data['prod_cost'] ?? 0,
                $user['id']
            ]);
            
            $rentalId = $pdo->lastInsertId();
            
            // Update location status if confirmed
            if (!$requiresApproval) {
                $updateLocationStmt = $pdo->prepare("UPDATE locatii SET status = 'inchiriat' WHERE id = ?");
                $updateLocationStmt->execute([$data['loc_id']]);
                
                // Invalidate cache to ensure frontend sees the update immediately
                invalidateRelatedCache('locations', $data['loc_id']);
                invalidateRelatedCache('reservations', $rentalId);
            }
            
            // Log activity
            logActivity($pdo, $user['id'], 'create', 'rentals', $rentalId, null, [
                'location_id' => $data['loc_id'],
                'client_id' => $data['client_id'],
                'amount' => $data['suma'],
                'duration_days' => $durationDays,
                'requires_approval' => $requiresApproval,
                'approval_level' => $approvalLevel
            ]);
            
            // Send notifications if approval is required
            if ($requiresApproval) {
                // TODO: Create notifications table first
                // Create approval notification
                /*
                $notificationSql = "
                    INSERT INTO notifications (
                        user_id, type, title, message, data, created_at
                    ) 
                    SELECT 
                        u.id, 'rental_approval', 
                        'Închiriere Necesită Aprobare',
                        CONCAT('Închirierea locației pentru ', ?, ' zile necesită aprobare'),
                        ?,
                        NOW()
                    FROM users u 
                    WHERE u.role IN (
                        CASE 
                            WHEN ? = 'manager' THEN 'manager_agentie,manager_vanzari'
                            WHEN ? = 'ceo' THEN 'admin,ceo'
                            ELSE 'admin'
                        END
                    )
                ";
                
                $notificationData = json_encode([
                    'rental_id' => $rentalId,
                    'location_id' => $data['loc_id'],
                    'amount' => $data['suma'],
                    'approval_level' => $approvalLevel
                ]);
                
                $notificationStmt = $pdo->prepare($notificationSql);
                $notificationStmt->execute([
                    $durationDays,
                    $notificationData,
                    $approvalLevel,
                    $approvalLevel
                ]);
                */
            }
            
            echo json_encode([
                'success' => true,
                'id' => $rentalId,
                'message' => $requiresApproval ? 
                    'Închirierea a fost creată și trimisă pentru aprobare' : 
                    'Închirierea a fost confirmată cu succes',
                'requires_approval' => $requiresApproval,
                'approval_level' => $approvalLevel,
                'status' => $approvalStatus
            ]);
            
        } catch (Exception $e) {
            error_log("Error creating rental: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual rental operations
function handleRentalById($pdo, $secretKey, $method, $rentalId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'reservations.view');
    
    if ($method === 'GET') {
        try {
            $sql = "
                SELECT 
                    r.*,
                    l.city as location_city,
                    l.address as location_address,
                    l.ratecard as location_ratecard,
                    l.photo_link as location_photo,
                    c.nume as client_name,
                    c.email as client_email,
                    c.telefon as client_phone,
                    f.nume as firma_name,
                    f.cui as firma_cui,
                    u.username as created_by_name,
                    u2.username as approved_by_name
                FROM rezervari r
                LEFT JOIN locatii l ON r.loc_id = l.id
                LEFT JOIN clienti c ON r.client_id = c.id
                LEFT JOIN firme f ON r.firma_id = f.id
                LEFT JOIN users u ON r.created_by = u.id
                LEFT JOIN users u2 ON r.approved_by = u2.id
                WHERE r.id = ?
            ";
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute([$rentalId]);
            $rental = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$rental) {
                http_response_code(404);
                echo json_encode(['error' => 'Rental not found']);
                return;
            }
            
            // Calculate additional data
            $startDate = new DateTime($rental['data_start']);
            $endDate = new DateTime($rental['data_end']);
            $now = new DateTime();
            
            $totalDays = $startDate->diff($endDate)->days;
            $daysRemaining = $now > $endDate ? 0 : $now->diff($endDate)->days;
            $progressPercent = $totalDays > 0 ? max(0, min(100, (($totalDays - $daysRemaining) / $totalDays) * 100)) : 0;
            
            $formatted_rental = [
                'id' => (int)$rental['id'],
                'location_id' => (int)$rental['loc_id'],
                'location_name' => $rental['location_city'] . ' - ' . $rental['location_address'],
                'location_photo' => $rental['location_photo'],
                'client_id' => (int)$rental['client_id'],
                'client_name' => $rental['client_name'],
                'client_email' => $rental['client_email'],
                'client_phone' => $rental['client_phone'],
                'firma_id' => $rental['firma_id'] ? (int)$rental['firma_id'] : null,
                'firma_name' => $rental['firma_name'],
                'firma_cui' => $rental['firma_cui'],
                'data_start' => $rental['data_start'],
                'data_end' => $rental['data_end'],
                'suma' => (float)$rental['suma'],
                'campaign' => $rental['campaign'],
                'status' => $rental['status'],
                'approval_status' => $rental['approval_status'],
                'approval_level' => $rental['approval_level'],
                'observatii' => $rental['observatii'],
                'created_by' => $rental['created_by_name'],
                'approved_by' => $rental['approved_by_name'],
                'created_at' => $rental['created_at'],
                'approved_at' => $rental['approved_at'],
                
                // Calculated fields
                'total_days' => $totalDays,
                'days_remaining' => $daysRemaining,
                'progress_percent' => round($progressPercent, 1),
                'is_active' => $now >= $startDate && $now <= $endDate,
                'is_upcoming' => $now < $startDate,
                'is_expired' => $now > $endDate,
                'daily_rate' => $totalDays > 0 ? round((float)$rental['suma'] / $totalDays, 2) : 0,
                
                // Additional costs
                'decor_cost' => (float)($rental['decor_cost'] ?? 0),
                'prod_cost' => (float)($rental['prod_cost'] ?? 0),
                'total_cost' => (float)$rental['suma'] + (float)($rental['decor_cost'] ?? 0) + (float)($rental['prod_cost'] ?? 0),
            ];
            
            echo json_encode($formatted_rental);
            
        } catch (Exception $e) {
            error_log("Error getting rental: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'PUT') {
        requirePermission($user, 'reservations.edit');
        
        try {
            $data = $input;
            
            // Get current rental
            $stmt = $pdo->prepare("SELECT * FROM rezervari WHERE id = ?");
            $stmt->execute([$rentalId]);
            $currentRental = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$currentRental) {
                http_response_code(404);
                echo json_encode(['error' => 'Rental not found']);
                return;
            }
            
            // Check permissions for status changes
            if (isset($data['status']) && $data['status'] !== $currentRental['status']) {
                if ($data['status'] === 'cancelled') {
                    requirePermission($user, 'reservations.cancel');
                } elseif ($data['status'] === 'confirmed' && $currentRental['approval_status'] === 'pending') {
                    requirePermission($user, 'reservations.approve');
                }
            }
            
            // Update rental
            $updateFields = [];
            $updateValues = [];
            
            $allowedFields = ['data_start', 'data_end', 'suma', 'campaign', 'observatii', 'status', 'decor_cost', 'prod_cost'];
            
            foreach ($allowedFields as $field) {
                if (isset($data[$field])) {
                    $updateFields[] = "$field = ?";
                    $updateValues[] = $data[$field];
                }
            }
            
            // Handle approval
            if (isset($data['status']) && $data['status'] === 'confirmed') {
                $updateFields[] = "approval_status = ?";
                $updateFields[] = "approved_by = ?";
                $updateFields[] = "approved_at = NOW()";
                $updateValues[] = 'approved';
                $updateValues[] = $user['id'];
                
                // Update location status
                $updateLocationStmt = $pdo->prepare("UPDATE locatii SET status = 'inchiriat' WHERE id = ?");
                $updateLocationStmt->execute([$currentRental['loc_id']]);
            }
            
            if (isset($data['status']) && $data['status'] === 'cancelled') {
                $updateFields[] = "cancelled_by = ?";
                $updateFields[] = "cancelled_at = NOW()";
                $updateValues[] = $user['id'];
                
                // Update location status back to available
                $updateLocationStmt = $pdo->prepare("UPDATE locatii SET status = 'disponibil' WHERE id = ?");
                $updateLocationStmt->execute([$currentRental['loc_id']]);
            }
            
            if (!empty($updateFields)) {
                $updateValues[] = $rentalId;
                
                $updateSql = "UPDATE rezervari SET " . implode(', ', $updateFields) . " WHERE id = ?";
                $updateStmt = $pdo->prepare($updateSql);
                $updateStmt->execute($updateValues);
            }
            
            // Log activity
            logActivity($pdo, $user['id'], 'update', 'rentals', $rentalId, $currentRental, $data);
            
            echo json_encode(['success' => true, 'message' => 'Rental updated successfully']);
            
        } catch (Exception $e) {
            error_log("Error updating rental: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        requirePermission($user, 'reservations.delete');
        
        try {
            // Get rental details before deletion
            $stmt = $pdo->prepare("SELECT * FROM rezervari WHERE id = ?");
            $stmt->execute([$rentalId]);
            $rental = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$rental) {
                http_response_code(404);
                echo json_encode(['error' => 'Rental not found']);
                return;
            }
            
            // Check if user can delete this rental
            if ($rental['created_by'] !== $user['id'] && !RolePermissions::hasPermission($user['role'], 'reservations.delete_all')) {
                http_response_code(403);
                echo json_encode(['error' => 'Permission denied']);
                return;
            }
            
            // Update location status back to available
            $updateLocationStmt = $pdo->prepare("UPDATE locatii SET status = 'disponibil' WHERE id = ?");
            $updateLocationStmt->execute([$rental['loc_id']]);
            
            // Delete rental
            $deleteStmt = $pdo->prepare("DELETE FROM rezervari WHERE id = ?");
            $deleteStmt->execute([$rentalId]);
            
            // Log activity
            logActivity($pdo, $user['id'], 'delete', 'rentals', $rentalId, $rental, null);
            
            echo json_encode(['success' => true, 'message' => 'Rental deleted successfully']);
            
        } catch (Exception $e) {
            error_log("Error deleting rental: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Get rental statistics
function handleRentalStats($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'reservations.view');
    
    if ($method === 'GET') {
        try {
            $timeframe = $_GET['timeframe'] ?? 'month';
            
            // Calculate date range based on timeframe
            $dateCondition = "";
            switch ($timeframe) {
                case 'week':
                    $dateCondition = "AND r.created_at >= DATE_SUB(NOW(), INTERVAL 1 WEEK)";
                    break;
                case 'month':
                    $dateCondition = "AND r.created_at >= DATE_SUB(NOW(), INTERVAL 1 MONTH)";
                    break;
                case 'quarter':
                    $dateCondition = "AND r.created_at >= DATE_SUB(NOW(), INTERVAL 3 MONTH)";
                    break;
                case 'year':
                    $dateCondition = "AND r.created_at >= DATE_SUB(NOW(), INTERVAL 1 YEAR)";
                    break;
            }
            
            // Get basic statistics
            $statsSql = "
                SELECT 
                    COUNT(*) as total_rentals,
                    COUNT(CASE WHEN r.status = 'active' THEN 1 END) as active_rentals,
                    COUNT(CASE WHEN r.status = 'confirmed' THEN 1 END) as confirmed_rentals,
                    COUNT(CASE WHEN r.status = 'pending' THEN 1 END) as pending_rentals,
                    COUNT(CASE WHEN r.status = 'cancelled' THEN 1 END) as cancelled_rentals,
                    SUM(r.suma) as total_revenue,
                    AVG(r.suma) as average_rental_value,
                    AVG(DATEDIFF(r.data_end, r.data_start)) as average_duration
                FROM rezervari r 
                WHERE 1=1 $dateCondition
            ";
            
            $statsStmt = $pdo->prepare($statsSql);
            $statsStmt->execute();
            $stats = $statsStmt->fetch(PDO::FETCH_ASSOC);
            
            // Get top locations by rental count
            $topLocationsSql = "
                SELECT 
                    l.id,
                    CONCAT(l.city, ' - ', l.address) as location_name,
                    COUNT(r.id) as rental_count,
                    SUM(r.suma) as total_revenue,
                    AVG(r.suma) as average_revenue
                FROM rezervari r
                JOIN locatii l ON r.loc_id = l.id
                WHERE 1=1 $dateCondition
                GROUP BY l.id
                ORDER BY rental_count DESC
                LIMIT 10
            ";
            
            $topLocationsStmt = $pdo->prepare($topLocationsSql);
            $topLocationsStmt->execute();
            $topLocations = $topLocationsStmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get top clients by rental value
            $topClientsSql = "
                SELECT 
                    c.id,
                    c.nume as client_name,
                    COUNT(r.id) as rental_count,
                    SUM(r.suma) as total_value,
                    AVG(r.suma) as average_value
                FROM rezervari r
                JOIN clienti c ON r.client_id = c.id
                WHERE 1=1 $dateCondition
                GROUP BY c.id
                ORDER BY total_value DESC
                LIMIT 10
            ";
            
            $topClientsStmt = $pdo->prepare($topClientsSql);
            $topClientsStmt->execute();
            $topClients = $topClientsStmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get monthly revenue trend
            $revenueTrendSql = "
                SELECT 
                    DATE_FORMAT(r.data_start, '%Y-%m') as month,
                    COUNT(r.id) as rental_count,
                    SUM(r.suma) as revenue
                FROM rezervari r
                WHERE r.data_start >= DATE_SUB(NOW(), INTERVAL 12 MONTH)
                AND r.status IN ('active', 'confirmed')
                GROUP BY DATE_FORMAT(r.data_start, '%Y-%m')
                ORDER BY month
            ";
            
            $revenueTrendStmt = $pdo->prepare($revenueTrendSql);
            $revenueTrendStmt->execute();
            $revenueTrend = $revenueTrendStmt->fetchAll(PDO::FETCH_ASSOC);
            
            $response = [
                'overview' => [
                    'total_rentals' => (int)$stats['total_rentals'],
                    'active_rentals' => (int)$stats['active_rentals'],
                    'confirmed_rentals' => (int)$stats['confirmed_rentals'],
                    'pending_rentals' => (int)$stats['pending_rentals'],
                    'cancelled_rentals' => (int)$stats['cancelled_rentals'],
                    'total_revenue' => (float)$stats['total_revenue'],
                    'average_rental_value' => (float)$stats['average_rental_value'],
                    'average_duration' => (float)$stats['average_duration'],
                ],
                'top_locations' => array_map(function($loc) {
                    return [
                        'id' => (int)$loc['id'],
                        'name' => $loc['location_name'],
                        'rental_count' => (int)$loc['rental_count'],
                        'total_revenue' => (float)$loc['total_revenue'],
                        'average_revenue' => (float)$loc['average_revenue'],
                    ];
                }, $topLocations),
                'top_clients' => array_map(function($client) {
                    return [
                        'id' => (int)$client['id'],
                        'name' => $client['client_name'],
                        'rental_count' => (int)$client['rental_count'],
                        'total_value' => (float)$client['total_value'],
                        'average_value' => (float)$client['average_value'],
                    ];
                }, $topClients),
                'revenue_trend' => array_map(function($trend) {
                    return [
                        'month' => $trend['month'],
                        'rental_count' => (int)$trend['rental_count'],
                        'revenue' => (float)$trend['revenue'],
                    ];
                }, $revenueTrend),
                'timeframe' => $timeframe
            ];
            
            echo json_encode($response);
            
        } catch (Exception $e) {
            error_log("Error getting rental stats: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>


