<?php
// Approvals API endpoints
function handleApprovals($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'approvals.request');
    
    if ($method === 'GET') {
        try {
            // Managerii pot vedea toate aprobările, vânzătorii doar pe ale lor
            if (RolePermissions::hasPermission($user['role'], 'approvals.manage')) {
                $stmt = $pdo->prepare("
                    SELECT a.*, 
                           requestor.username as requestor_name,
                           approver.username as approver_name,
                           CASE 
                               WHEN a.entity_type = 'rezervari' THEN (
                                   SELECT CONCAT(r.client, ' - ', l.city) 
                                   FROM rezervari r 
                                   JOIN locatii l ON r.loc_id = l.id 
                                   WHERE r.id = a.entity_id
                               )
                               ELSE NULL
                           END as entity_description
                    FROM approvals a
                    LEFT JOIN users requestor ON a.requested_by_id = requestor.id
                    LEFT JOIN users approver ON a.approved_by_id = approver.id
                    ORDER BY a.created_at DESC
                ");
                $stmt->execute();
            } else {
                $stmt = $pdo->prepare("
                    SELECT a.*, 
                           requestor.username as requestor_name,
                           approver.username as approver_name,
                           CASE 
                               WHEN a.entity_type = 'rezervari' THEN (
                                   SELECT CONCAT(r.client, ' - ', l.city) 
                                   FROM rezervari r 
                                   JOIN locatii l ON r.loc_id = l.id 
                                   WHERE r.id = a.entity_id
                               )
                               ELSE NULL
                           END as entity_description
                    FROM approvals a
                    LEFT JOIN users requestor ON a.requested_by_id = requestor.id
                    LEFT JOIN users approver ON a.approved_by_id = approver.id
                    WHERE a.requested_by_id = ?
                    ORDER BY a.created_at DESC
                ");
                $stmt->execute([$user['id']]);
            }
            
            $approvals = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'success' => true,
                'approvals' => $approvals
            ]);
        } catch (Exception $e) {
            error_log("Error getting approvals: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            
            // Validări
            if (empty($data['type']) || empty($data['entity_type']) || empty($data['entity_id'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Type, entity_type și entity_id sunt obligatorii']);
                exit();
            }
            
            $stmt = $pdo->prepare("
                INSERT INTO approvals (type, entity_type, entity_id, requested_by_id, details) 
                VALUES (?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $data['type'],
                $data['entity_type'],
                $data['entity_id'],
                $user['id'],
                json_encode($data['details'] ?? [])
            ]);
            
            $approvalId = $pdo->lastInsertId();
            
            // Log activitatea
            logActivity($pdo, $user['id'], 'REQUEST_APPROVAL', 'approvals', $approvalId, null, $data);
            
            echo json_encode([
                'success' => true,
                'message' => 'Solicitare de aprobare trimisă cu succes',
                'approval_id' => $approvalId
            ]);
        } catch (Exception $e) {
            error_log("Error creating approval request: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Eroare la crearea solicitării de aprobare']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle approval actions (approve/reject)
function handleApprovalAction($pdo, $secretKey, $method, $approvalId, $action, $input = []) {
    $user = requireAuth($pdo, $secretKey);
    
    // Check permissions based on approval type
    $checkStmt = $pdo->prepare("SELECT * FROM approvals WHERE id = ?");
    $checkStmt->execute([$approvalId]);
    $approval = $checkStmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$approval) {
        http_response_code(404);
        echo json_encode(['error' => 'Solicitarea de aprobare nu a fost găsită']);
        exit();
    }
    
    // Check if user can approve this type of request
    $canApprove = false;
    if ($approval['type'] === 'price_approval') {
        $canApprove = RolePermissions::hasPermission($user['role'], 'approvals.price_approve');
    } else {
        $canApprove = RolePermissions::hasPermission($user['role'], 'approvals.manage');
    }
    
    if (!$canApprove) {
        http_response_code(403);
        echo json_encode(['error' => 'Nu aveți permisiunea să aprobați această solicitare']);
        exit();
    }
    
    if ($method === 'POST') {
        try {
            $data = $input;
            $reason = $data['reason'] ?? '';
            $newStatus = $action === 'approve' ? 'approved' : 'rejected';
            
            // Verifică dacă aprobarea este pending (nu mai verificăm din nou că există)
            if ($approval['status'] !== 'pending') {
                http_response_code(400);
                echo json_encode(['error' => 'Solicitarea de aprobare a fost deja procesată']);
                exit();
            }
            
            // Pentru aprobările bazate pe preț, implementează workflow-ul
            if ($approval['type'] === 'price_approval' && $action === 'approve') {
                $details = json_decode($approval['details'], true);
                
                // Dacă managerul aprobă și este necesară aprobarea CEO-ului
                if ($details['needs_ceo_approval'] && $user['role'] !== 'ceo' && $user['role'] !== 'admin') {
                    // Managerul aprobă, dar trebuie să treacă la CEO
                    $stmt = $pdo->prepare("
                        UPDATE approvals 
                        SET status = 'manager_approved', approved_by_id = ?, reason = ?, updated_at = NOW() 
                        WHERE id = ?
                    ");
                    $stmt->execute([$user['id'], $reason, $approvalId]);
                    
                    // Creează o nouă solicitare pentru CEO
                    $ceoApprovalStmt = $pdo->prepare("
                        INSERT INTO approvals (type, entity_type, entity_id, requested_by_id, details, parent_approval_id) 
                        VALUES (?, ?, ?, ?, ?, ?)
                    ");
                    $ceoApprovalStmt->execute([
                        'price_approval_ceo',
                        $approval['entity_type'],
                        $approval['entity_id'],
                        $approval['requested_by_id'],
                        json_encode(array_merge($details, ['manager_approved_by' => $user['id'], 'manager_approval_reason' => $reason])),
                        $approvalId
                    ]);
                    
                    echo json_encode([
                        'success' => true,
                        'message' => 'Aprobarea managerului a fost înregistrată. Solicitarea a fost trimisă către CEO pentru aprobare finală.'
                    ]);
                    return;
                }
            }
            
            // Actualizează statusul aprobării normal
            $stmt = $pdo->prepare("
                UPDATE approvals 
                SET status = ?, approved_by_id = ?, reason = ?, updated_at = NOW() 
                WHERE id = ?
            ");
            $stmt->execute([$newStatus, $user['id'], $reason, $approvalId]);
            
            // Dacă este o rezervare și a fost aprobată, actualizează rezervarea
            if ($approval['entity_type'] === 'rezervari' && $newStatus === 'approved') {
                $updateStmt = $pdo->prepare("
                    UPDATE rezervari 
                    SET approval_status = 'approved', approved_by_id = ? 
                    WHERE id = ?
                ");
                $updateStmt->execute([$user['id'], $approval['entity_id']]);
            } elseif ($approval['entity_type'] === 'rezervari' && $newStatus === 'rejected') {
                $updateStmt = $pdo->prepare("
                    UPDATE rezervari 
                    SET approval_status = 'rejected', approved_by_id = ? 
                    WHERE id = ?
                ");
                $updateStmt->execute([$user['id'], $approval['entity_id']]);
            }
            
            // Log activitatea
            logActivity($pdo, $user['id'], strtoupper($action) . '_APPROVAL', 'approvals', $approvalId, $approval, [
                'reason' => $reason,
                'new_status' => $newStatus
            ]);
            
            echo json_encode([
                'success' => true,
                'message' => $action === 'approve' ? 'Solicitarea a fost aprobată' : 'Solicitarea a fost respinsă'
            ]);
        } catch (Exception $e) {
            error_log("Error processing approval: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Eroare la procesarea aprobării']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle pending approvals stats
function handlePendingApprovals($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'approvals.manage');
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("
                SELECT COUNT(*) as count,
                       a.type,
                       MIN(a.created_at) as oldest_request
                FROM approvals a
                WHERE a.status = 'pending'
                GROUP BY a.type
            ");
            $stmt->execute();
            $pendingStats = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $totalPending = array_sum(array_column($pendingStats, 'count'));
            
            echo json_encode([
                'success' => true,
                'total_pending' => $totalPending,
                'by_type' => $pendingStats
            ]);
        } catch (Exception $e) {
            error_log("Error getting pending approvals: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

