<?php
// Received Invoices API endpoints
function handleReceivedInvoices($pdo, $secretKey, $method, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("
                SELECT ri.*, l.city, l.address 
                FROM received_invoices ri 
                LEFT JOIN locatii l ON ri.location_id = l.id 
                ORDER BY ri.due_date ASC
            ");
            $stmt->execute();
            $invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Calculate overdue status
            $today = date('Y-m-d');
            $formatted_invoices = array_map(function($invoice) use ($today) {
                $due_date = $invoice['due_date'];
                $is_overdue = $due_date < $today;
                $days_overdue = $is_overdue ? (strtotime($today) - strtotime($due_date)) / (60 * 60 * 24) : 0;
                
                return [
                    'id' => $invoice['id'],
                    'invoice_name' => $invoice['invoice_name'],
                    'vendor_name' => $invoice['vendor_name'],
                    'amount' => (float)$invoice['amount'],
                    'penalty_amount' => (float)($invoice['penalty_amount'] ?? 0),
                    'total_with_penalties' => (float)($invoice['total_with_penalties'] ?? $invoice['amount']),
                    'issue_date' => $invoice['issue_date'],
                    'due_date' => $invoice['due_date'],
                    'status' => $invoice['status'],
                    'category' => $invoice['category'],
                    'description' => $invoice['description'],
                    'location_id' => $invoice['location_id'],
                    'location_name' => $invoice['city'] ? ($invoice['city'] . ' - ' . $invoice['address']) : null,
                    'is_overdue' => $is_overdue,
                    'days_overdue' => (int)$days_overdue,
                    'created_at' => $invoice['created_at']
                ];
            }, $invoices);
            
            echo json_encode($formatted_invoices);
        } catch (Exception $e) {
            error_log("Error getting received invoices: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            
            // Validate required fields
            if (empty($data['invoice_name']) || empty($data['vendor_name']) || 
                empty($data['amount']) || empty($data['issue_date']) || empty($data['due_date'])) {
                http_response_code(400);
                echo json_encode(['error' => 'Missing required fields']);
                exit();
            }
            
            $penaltyAmount = (float)($data['penalty_amount'] ?? 0);
            $totalAmount = (float)$data['amount'];
            $totalWithPenalties = $totalAmount + $penaltyAmount;

            $stmt = $pdo->prepare("
                INSERT INTO received_invoices (
                    invoice_name, vendor_name, amount, penalty_amount, total_with_penalties,
                    issue_date, due_date, status, category, description, location_id
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $data['invoice_name'],
                $data['vendor_name'],
                $totalAmount,
                $penaltyAmount,
                $totalWithPenalties,
                $data['issue_date'],
                $data['due_date'],
                $data['status'] ?? 'pending',
                $data['category'] ?? null,
                $data['description'] ?? null,
                !empty($data['location_id']) ? (int)$data['location_id'] : null
            ]);
            
            $invoice_id = $pdo->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'id' => $invoice_id,
                'invoice_name' => $data['invoice_name'],
                'vendor_name' => $data['vendor_name'],
                'amount' => (float)$data['amount'],
                'issue_date' => $data['issue_date'],
                'due_date' => $data['due_date'],
                'status' => $data['status'] ?? 'pending',
                'category' => $data['category'] ?? null,
                'description' => $data['description'] ?? null,
                'location_id' => !empty($data['location_id']) ? (int)$data['location_id'] : null
            ]);
        } catch (Exception $e) {
            error_log("Error creating received invoice: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual received invoice operations
function handleReceivedInvoiceById($pdo, $secretKey, $method, $invoiceId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'PUT') {
        try {
            $data = $input;
            
            $penaltyAmount = (float)($data['penalty_amount'] ?? 0);
            $totalAmount = (float)$data['amount'];
            $totalWithPenalties = $totalAmount + $penaltyAmount;

            $stmt = $pdo->prepare("
                UPDATE received_invoices SET 
                    invoice_name = ?, vendor_name = ?, amount = ?, penalty_amount = ?, total_with_penalties = ?,
                    issue_date = ?, due_date = ?, status = ?, 
                    category = ?, description = ?, location_id = ?,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = ?
            ");
            
            $stmt->execute([
                $data['invoice_name'],
                $data['vendor_name'],
                $totalAmount,
                $penaltyAmount,
                $totalWithPenalties,
                $data['issue_date'],
                $data['due_date'],
                $data['status'],
                $data['category'] ?? null,
                $data['description'] ?? null,
                !empty($data['location_id']) ? (int)$data['location_id'] : null,
                $invoiceId
            ]);
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error updating received invoice: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            $stmt = $pdo->prepare("DELETE FROM received_invoices WHERE id = ?");
            $stmt->execute([$invoiceId]);
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error deleting received invoice: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

