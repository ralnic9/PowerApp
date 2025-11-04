<?php
// Reservations API endpoints
function handleReservations($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'reservations.view');
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM rezervari ORDER BY id DESC");
            $stmt->execute();
            $reservations = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Format like Python version
            $formatted_reservations = array_map(function($res) {
                // Determine status based on approval status and current date
                $status = 'pending';
                if (!empty($res['approval_status']) && $res['approval_status'] !== 'approved') {
                    $status = $res['approval_status'];
                } elseif (!empty($res['status'])) {
                    $status = $res['status'];
                } else {
                    $status = 'confirmed';
                }

                // Determine if reservation is active based on dates
                $now = new DateTime();
                $startDate = new DateTime($res['data_start']);
                $endDate = new DateTime($res['data_end']);
                $endDate->setTime(23, 59, 59);
                if ($now >= $startDate && $now <= $endDate) {
                    $status = 'active';
                } elseif ($now > $endDate) {
                    $status = 'expired';
                } elseif ($now < $startDate && $status === 'confirmed') {
                    $status = 'upcoming';
                }

                return [
                    'id' => $res['id'],
                    'loc_id' => $res['loc_id'],
                    'locatie_id' => $res['loc_id'], // Pentru compatibilitate
                    'client_id' => $res['client_id'],
                    'client' => $res['client'],
                    'client_name' => $res['client'],
                    'data_start' => $res['data_start'],
                    'data_end' => $res['data_end'],
                    'suma' => $res['suma'],
                    'status' => $status,
                    'pret' => $res['suma'],
                    'observatii' => $res['campaign'],
                    'campaign' => $res['campaign'],
                    'firma_id' => $res['firma_id'],
                    'firma_nume' => null, // Will be populated if needed
                    'decor_cost' => $res['decor_cost'],
                    'prod_cost' => $res['prod_cost'],
                    'approval_status' => $res['approval_status'] ?? 'approved',
                    'billing_date' => $res['billing_date'],
                    'invoice_id' => $res['invoice_id']
                ];
            }, $reservations);
            
            echo json_encode($formatted_reservations);
        } catch (Exception $e) {
            error_log("Error getting reservations: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        requirePermission($user, 'reservations.create');
        try {
            $data = $input;
            
            // Validate required fields
            if (empty($data['data_start']) || empty($data['data_end'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Data de început și data de sfârșit sunt obligatorii']);
                exit();
            }
            
            if (empty($data['client_id']) || empty($data['loc_id'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Client și locația sunt obligatorii']);
                exit();
            }
            
            // Validate date format
            $startDate = DateTime::createFromFormat('Y-m-d', $data['data_start']);
            $endDate = DateTime::createFromFormat('Y-m-d', $data['data_end']);
            
            if (!$startDate || !$endDate) {
                http_response_code(400);
                echo json_encode(['error' => 'Formatul datei este invalid. Folosește YYYY-MM-DD']);
                exit();
            }
            
            // Validate date logic
            if ($startDate >= $endDate) {
                http_response_code(400);
                echo json_encode(['error' => 'Data de început trebuie să fie înainte de data de sfârșit']);
                exit();
            }
            
            // Verifică dacă locația este deja rezervată în perioada respectivă
            // Ignoră rezervările rejected sau expired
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
                $data['data_start'], $data['data_start'], // Check if new start overlaps existing reservation
                $data['data_end'], $data['data_end'],     // Check if new end overlaps existing reservation
                $data['data_start'], $data['data_end']   // Check if new reservation completely contains existing reservation
            ]);
            
            $conflictingReservations = $conflictStmt->fetchAll(PDO::FETCH_ASSOC);
            
            if (!empty($conflictingReservations)) {
                http_response_code(400);
                echo json_encode([
                    'error' => 'Locația este deja rezervată în perioada specificată',
                    'conflicts' => array_map(function($conflict) {
                        return [
                            'id' => $conflict['id'],
                            'loc_id' => $conflict['loc_id'] ?? null,
                            'data_start' => $conflict['data_start'] ?? null,
                            'data_end' => $conflict['data_end'] ?? null,
                            'approval_status' => $conflict['approval_status'] ?? null,
                            'status' => $conflict['status'] ?? null
                        ];
                    }, $conflictingReservations)
                ]);
                exit();
            }
            
            // Calculează durata rezervării în zile
            $interval = $startDate->diff($endDate);
            $durationDays = $interval->days;
            
            // Verifică dacă utilizatorul poate face rezervări lungi
            $requiresApproval = false;
            $approvalStatus = 'approved';
            $approvedById = $user['id'];
            
            // Dacă rezervarea este >5 zile și utilizatorul nu e manager
            if ($durationDays > 5 && !RolePermissions::hasPermission($user['role'], 'reservations.approve')) {
                $requiresApproval = true;
                $approvalStatus = 'pending';
                $approvedById = null;
            }
            
            // Verifică dacă are discount și necesită aprobare
            $originalPrice = floatval($data['pret_original'] ?? $data['suma'] ?? 0);
            $finalPrice = floatval($data['suma'] ?? 0);
            $hasDiscount = $originalPrice > $finalPrice && $originalPrice > 0;
            $discountPercent = $hasDiscount ? (($originalPrice - $finalPrice) / $originalPrice) * 100 : 0;
            
            // Dacă discountul este >10% și utilizatorul nu poate aproba discounturi
            if ($hasDiscount && $discountPercent > 10 && !RolePermissions::hasPermission($user['role'], 'approvals.manage')) {
                $requiresApproval = true;
                $approvalStatus = 'pending';
                $approvedById = null;
            }
            
            // Verifică prețul de vânzare vs prețul de închiriere pentru aprobare
            $sellingPrice = null;
            if (isset($data['loc_id'])) {
                $locationStmt = $pdo->prepare("SELECT pret_vanzare, ratecard FROM locatii WHERE id = ?");
                $locationStmt->execute([$data['loc_id']]);
                $location = $locationStmt->fetch(PDO::FETCH_ASSOC);
                if ($location) {
                    $sellingPrice = floatval($location['pret_vanzare'] ?? 0);
                }
            }
            
            // Logica de aprobare bazată pe preț
            $needsManagerApproval = false;
            $needsCEOApproval = false;
            
            if ($sellingPrice > 0) {
                if ($finalPrice < $sellingPrice) {
                    // Preț mai mic decât prețul de vânzare - necesită aprobare de la manageri
                    $needsManagerApproval = true;
                    $requiresApproval = true;
                    $approvalStatus = 'pending';
                    $approvedById = null;
                } else {
                    // Preț egal sau mai mare - CEO primește notificare
                    $needsCEOApproval = true;
                    $requiresApproval = true;
                    $approvalStatus = 'pending';
                    $approvedById = null;
                }
            }
            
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

            $stmt = $pdo->prepare("
                INSERT INTO rezervari (
                    client_id, loc_id, data_start, data_end, suma, campaign, firma_id,
                    created_by_id, requires_approval, approval_status, approved_by_id, client
                ) 
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $data['client_id'] ?? null,
                $data['loc_id'] ?? null,
                $data['data_start'] ?? '',
                $data['data_end'] ?? '',
                $data['suma'] ?? 0,
                $data['campaign'] ?? '',
                $data['firma_id'] ?? null,
                $user['id'],
                $requiresApproval ? 1 : 0,
                $approvalStatus,
                $approvedById,
                $clientName
            ]);
            
            $reservationId = $pdo->lastInsertId();

            // Update location status to reflect reservation
            if (!empty($data['loc_id'])) {
                try {
                    $reservationStatus = $requiresApproval ? 'rezervat' : 'inchiriat';
                    $updateLocationStmt = $pdo->prepare("UPDATE locatii SET status = ? WHERE id = ?");
                    $updateLocationStmt->execute([$reservationStatus, $data['loc_id']]);
                    
                    // Invalidate cache to ensure frontend sees the update immediately
                    invalidateRelatedCache('locations', $data['loc_id']);
                    invalidateRelatedCache('reservations', $reservationId);
                } catch (Exception $e) {
                    error_log("Warning: failed to update location status after reservation: " . $e->getMessage());
                }
            }
            
            // Dacă necesită aprobare, creează solicitarea
            if ($requiresApproval) {
                $approvalType = 'long_reservation';
                $details = [
                    'duration_days' => $durationDays,
                    'client_name' => $data['client_name'] ?? '',
                    'location_name' => $data['location_name'] ?? '',
                    'amount' => $finalPrice
                ];
                
                if ($hasDiscount) {
                    $approvalType = 'discount';
                    $details['original_price'] = $originalPrice;
                    $details['final_price'] = $finalPrice;
                    $details['discount_percent'] = round($discountPercent, 2);
                }
                
                // Adaugă informații despre aprobarea bazată pe preț
                if ($needsManagerApproval || $needsCEOApproval) {
                    $approvalType = 'price_approval';
                    $details['selling_price'] = $sellingPrice;
                    $details['rental_price'] = $finalPrice;
                    $details['price_difference'] = $finalPrice - $sellingPrice;
                    $details['price_percentage'] = $sellingPrice > 0 ? round(($finalPrice / $sellingPrice) * 100, 2) : 0;
                    $details['needs_manager_approval'] = $needsManagerApproval;
                    $details['needs_ceo_approval'] = $needsCEOApproval;
                    $details['approval_level'] = $needsManagerApproval ? 'manager' : 'ceo';
                }
                
                $approvalStmt = $pdo->prepare("
                    INSERT INTO approvals (type, entity_type, entity_id, requested_by_id, details) 
                    VALUES (?, ?, ?, ?, ?)
                ");
                $approvalStmt->execute([
                    $approvalType,
                    'rezervari',
                    $reservationId,
                    $user['id'],
                    json_encode($details)
                ]);
                
                // Log activitatea
                logActivity($pdo, $user['id'], 'CREATE_RESERVATION_PENDING', 'rezervari', $reservationId, null, $data);
                
                echo json_encode([
                    'success' => true, 
                    'id' => $reservationId,
                    'requires_approval' => true,
                    'message' => 'Rezervarea a fost creată și trimisă pentru aprobare'
                ]);
            } else {
                // Log activitatea
                logActivity($pdo, $user['id'], 'CREATE_RESERVATION', 'rezervari', $reservationId, null, $data);
                
                echo json_encode([
                    'success' => true, 
                    'id' => $reservationId,
                    'requires_approval' => false,
                    'message' => 'Rezervarea a fost creată cu succes'
                ]);
            }
        } catch (Exception $e) {
            error_log("Error adding reservation: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleReservationById($pdo, $secretKey, $method, $reservationId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'reservations.view');
    
    if ($method === 'DELETE') {
        requirePermission($user, 'reservations.delete');
        
        try {
            // Get reservation details before deleting
            $stmt = $pdo->prepare("SELECT loc_id FROM rezervari WHERE id = ?");
            $stmt->execute([$reservationId]);
            $reservation = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$reservation) {
                http_response_code(404);
                echo json_encode(['error' => 'Rezervarea nu a fost găsită']);
                return;
            }
            
            // Delete the reservation
            $deleteStmt = $pdo->prepare("DELETE FROM rezervari WHERE id = ?");
            $deleteStmt->execute([$reservationId]);
            
            echo json_encode(['success' => true, 'message' => 'Rezervarea a fost ștearsă cu succes']);
        } catch (Exception $e) {
            error_log("Error deleting reservation: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

