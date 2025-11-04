<?php
// Invoices API endpoints
function handleInvoices($pdo, $secretKey, $method, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("
                SELECT i.*, c.nume_client, c.nume_firma, c.payment_terms, c.penalty_rate
                FROM invoices i 
                LEFT JOIN clienti c ON i.client_id = c.id 
                ORDER BY i.due_date ASC
            ");
            $stmt->execute();
            $invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Calculate penalties for overdue invoices
            $today = date('Y-m-d');
            $formatted_invoices = array_map(function($invoice) use ($today) {
                $due_date = $invoice['due_date'];
                $is_overdue = $due_date < $today;
                $days_overdue = $is_overdue ? (strtotime($today) - strtotime($due_date)) / (60 * 60 * 24) : 0;
                $penalty_amount = 0;
                
                if ($is_overdue && $invoice['status'] !== 'paid') {
                    $penalty_rate = $invoice['penalty_rate'] ?? 0.1;
                    $penalty_amount = $invoice['amount'] * ($penalty_rate / 100) * $days_overdue;
                }
                
                return [
                    'id' => $invoice['id'],
                    'invoice_number' => $invoice['invoice_number'],
                    'client_id' => $invoice['client_id'],
                    'client_name' => $invoice['nume_client'] ?: $invoice['nume_firma'] ?: 'Client',
                    'reservation_id' => $invoice['reservation_id'],
                    'amount' => (float)$invoice['amount'],
                    'issue_date' => $invoice['issue_date'],
                    'due_date' => $invoice['due_date'],
                    'status' => $invoice['status'],
                    'type' => $invoice['type'],
                    'description' => $invoice['description'],
                    'is_overdue' => $is_overdue,
                    'days_overdue' => (int)$days_overdue,
                    'penalty_amount' => round($penalty_amount, 2),
                    'total_with_penalties' => round($invoice['amount'] + $penalty_amount, 2)
                ];
            }, $invoices);
            
            echo json_encode($formatted_invoices);
        } catch (Exception $e) {
            error_log("Error getting invoices: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            
            // Validate required fields
            if (!isset($data['client_id']) || !isset($data['amount'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Missing required fields: client_id and amount']);
                exit();
            }
            
            // Validate data types
            if (!is_numeric($data['client_id']) || !is_numeric($data['amount'])) {
                http_response_code(400);
                echo json_encode(['error' => 'client_id and amount must be numeric']);
                exit();
            }
            
            // Generate invoice number if not provided
            $invoice_number = $data['invoice_number'] ?? 'INV-' . date('Y') . '-' . str_pad(rand(1, 9999), 4, '0', STR_PAD_LEFT);
            
            $stmt = $pdo->prepare("
                INSERT INTO invoices (
                    invoice_number, client_id, reservation_id, amount, 
                    issue_date, due_date, status, type, description
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $invoice_number,
                $data['client_id'],
                $data['reservation_id'] ?? null,
                $data['amount'],
                $data['issue_date'] ?? date('Y-m-d'),
                $data['due_date'] ?? date('Y-m-d', strtotime('+30 days')),
                $data['status'] ?? 'pending',
                $data['type'] ?? 'rental',
                $data['description'] ?? ''
            ]);
            
            echo json_encode(['success' => true, 'id' => $pdo->lastInsertId(), 'invoice_number' => $invoice_number]);
        } catch (Exception $e) {
            error_log("Error creating invoice: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual invoice operations
function handleInvoiceById($pdo, $secretKey, $method, $invoiceId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'PUT') {
        try {
            $data = $input;
            
            // Validate required fields if provided
            if (isset($data['client_id']) && !is_numeric($data['client_id'])) {
                http_response_code(400);
                echo json_encode(['error' => 'client_id must be numeric']);
                exit();
            }
            
            if (isset($data['amount']) && !is_numeric($data['amount'])) {
                http_response_code(400);
                echo json_encode(['error' => 'amount must be numeric']);
                exit();
            }
            
            $stmt = $pdo->prepare("
                UPDATE invoices SET 
                    client_id = ?, reservation_id = ?, amount = ?, 
                    issue_date = ?, due_date = ?, status = ?, 
                    type = ?, description = ?, updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ");
            $stmt->execute([
                $data['client_id'] ?? null,
                $data['reservation_id'] ?? null,
                $data['amount'] ?? null,
                $data['issue_date'] ?? date('Y-m-d'),
                $data['due_date'] ?? date('Y-m-d', strtotime('+30 days')),
                $data['status'] ?? 'pending',
                $data['type'] ?? 'rental',
                $data['description'] ?? '',
                $invoiceId
            ]);
            
            echo json_encode(['success' => true, 'message' => 'Invoice updated successfully']);
        } catch (Exception $e) {
            error_log("Error updating invoice: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            // CRITICAL: Invalidate cache ÎNAINTE de ștergere
            invalidateRelatedCache('invoices', $invoiceId);
            
            $stmt = $pdo->prepare("DELETE FROM invoices WHERE id = ?");
            $stmt->execute([$invoiceId]);
            
            echo json_encode(['success' => true, 'message' => 'Invoice deleted successfully']);
        } catch (Exception $e) {
            error_log("Error deleting invoice: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

