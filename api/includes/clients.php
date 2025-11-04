<?php
// Clients API endpoints
function handleClients($pdo, $secretKey, $method, $path, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM clienti ORDER BY id");
            $stmt->execute();
            $clients = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Format clients with billing information
            $formatted_clients = array_map(function($client) {
                return [
                    'id' => $client['id'],
                    'nume' => $client['nume_client'] ?: $client['nume_firma'] ?: 'Client',
                    'nume_client' => $client['nume_client'],
                    'nume_firma' => $client['nume_firma'],
                    'email' => $client['email'],
                    'telefon' => $client['phone'],
                    'adresa' => $client['adresa'],
                    'contact' => $client['contact'],
                    'cui' => $client['cui'],
                    'tip_client' => $client['tip_client'],
                    'observatii' => $client['observatii'],
                    // Billing information
                    'payment_terms' => $client['payment_terms'] ?? 30,
                    'billing_type' => $client['billing_type'] ?? 'end_of_month',
                    'penalty_rate' => $client['penalty_rate'] ?? 0.1,
                    'vat_payer' => (bool)($client['vat_payer'] ?? true)
                ];
            }, $clients);
            
            echo json_encode($formatted_clients);
        } catch (Exception $e) {
            error_log("Error getting clients: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                INSERT INTO clienti (
                    nume, nume_client, nume_firma, email, phone, adresa,
                    contact, cui, tip_client, observatii, payment_terms,
                    billing_type, penalty_rate, vat_payer
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $nume = $data['nume_client'] ?? $data['nume_firma'] ?? 'Client';
            
            $stmt->execute([
                $nume,
                $data['nume_client'] ?? null,
                $data['nume_firma'] ?? null,
                $data['email'] ?? null,
                $data['telefon'] ?? null,
                $data['adresa'] ?? null,
                $data['contact'] ?? null,
                $data['cui'] ?? null,
                $data['tip_client'] ?? 'client_direct',
                $data['observatii'] ?? null,
                $data['payment_terms'] ?? 30,
                $data['billing_type'] ?? 'end_of_month',
                $data['penalty_rate'] ?? 0.1,
                isset($data['vat_payer']) ? (int)$data['vat_payer'] : 1
            ]);
            
            $client_id = $pdo->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'id' => $client_id,
                'nume_client' => $data['nume_client'] ?? null,
                'nume_firma' => $data['nume_firma'] ?? null,
                'email' => $data['email'] ?? null,
                'telefon' => $data['telefon'] ?? null,
                'adresa' => $data['adresa'] ?? null,
                'cui' => $data['cui'] ?? null,
                'tip_client' => $data['tip_client'] ?? 'client_direct',
                'observatii' => $data['observatii'] ?? null,
                'payment_terms' => $data['payment_terms'] ?? 30,
                'billing_type' => $data['billing_type'] ?? 'end_of_month',
                'penalty_rate' => $data['penalty_rate'] ?? 0.1,
                'vat_payer' => isset($data['vat_payer']) ? (bool)$data['vat_payer'] : true
            ]);
        } catch (Exception $e) {
            error_log("Error adding client: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual client operations
function handleClientById($pdo, $secretKey, $method, $clientId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'PUT') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                UPDATE clienti SET 
                    nume = ?, nume_client = ?, nume_firma = ?, email = ?, 
                    phone = ?, adresa = ?, contact = ?, cui = ?, 
                    tip_client = ?, observatii = ?, payment_terms = ?,
                    billing_type = ?, penalty_rate = ?, vat_payer = ?
                WHERE id = ?
            ");
            
            $nume = $data['nume_client'] ?? $data['nume_firma'] ?? 'Client';
            
            $stmt->execute([
                $nume,
                $data['nume_client'] ?? null,
                $data['nume_firma'] ?? null,
                $data['email'] ?? null,
                $data['telefon'] ?? null,
                $data['adresa'] ?? null,
                $data['contact'] ?? null,
                $data['cui'] ?? null,
                $data['tip_client'] ?? 'client_direct',
                $data['observatii'] ?? null,
                $data['payment_terms'] ?? 30,
                $data['billing_type'] ?? 'end_of_month',
                $data['penalty_rate'] ?? 0.1,
                isset($data['vat_payer']) ? (int)$data['vat_payer'] : 1,
                $clientId
            ]);
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error updating client: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            // CRITICAL: Invalidate cache ÎNAINTE de ștergere
            invalidateRelatedCache('clients', $clientId);
            
            $stmt = $pdo->prepare("DELETE FROM clienti WHERE id = ?");
            $stmt->execute([$clientId]);
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error deleting client: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle client search
function handleClientSearch($pdo, $secretKey, $method, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $query = $_GET['q'] ?? '';
            if (empty($query)) {
                echo json_encode([]);
                return;
            }
            
            $stmt = $pdo->prepare("
                SELECT * FROM clienti 
                WHERE nume_client LIKE ? OR nume_firma LIKE ? OR email LIKE ?
                ORDER BY id
            ");
            $search = "%$query%";
            $stmt->execute([$search, $search, $search]);
            $clients = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $formatted_clients = array_map(function($client) {
                return [
                    'id' => $client['id'],
                    'nume' => $client['nume_client'] ?: $client['nume_firma'] ?: 'Client',
                    'email' => $client['email'],
                    'telefon' => $client['phone']
                ];
            }, $clients);
            
            echo json_encode($formatted_clients);
        } catch (Exception $e) {
            error_log("Error searching clients: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle client contacts
function handleClientContacts($pdo, $secretKey, $method, $clientId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM client_contacts WHERE client_id = ?");
            $stmt->execute([$clientId]);
            $contacts = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $formatted_contacts = array_map(function($contact) {
                return [
                    'id' => $contact['id'],
                    'client_id' => $contact['client_id'],
                    'nume' => $contact['nume'],
                    'rol' => $contact['rol'],
                    'email' => $contact['email'],
                    'phone' => $contact['phone']
                ];
            }, $contacts);
            
            echo json_encode($formatted_contacts);
        } catch (Exception $e) {
            error_log("Error getting client contacts: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                INSERT INTO client_contacts (client_id, nume, rol, email, phone)
                VALUES (?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $clientId,
                $data['nume'],
                $data['rol'],
                $data['email'],
                $data['phone']
            ]);
            $contact_id = $pdo->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'id' => $contact_id,
                'client_id' => $clientId,
                'nume' => $data['nume'],
                'rol' => $data['rol'],
                'email' => $data['email'],
                'phone' => $data['phone']
            ]);
        } catch (Exception $e) {
            error_log("Error adding client contact: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'PUT') {
        try {
            $data = $input;
            $contact_id = $data['contact_id'] ?? null;
            
            if (!$contact_id) {
                http_response_code(400);
                echo json_encode(['error' => 'Contact ID is required']);
                return;
            }
            
            $stmt = $pdo->prepare("
                UPDATE client_contacts SET 
                    nume = ?, rol = ?, email = ?, phone = ?
                WHERE id = ? AND client_id = ?
            ");
            $stmt->execute([
                $data['nume'],
                $data['rol'],
                $data['email'],
                $data['phone'],
                $contact_id,
                $clientId
            ]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Contact not found']);
                return;
            }
            
            echo json_encode([
                'success' => true,
                'id' => $contact_id,
                'client_id' => $clientId,
                'nume' => $data['nume'],
                'rol' => $data['rol'],
                'email' => $data['email'],
                'phone' => $data['phone']
            ]);
        } catch (Exception $e) {
            error_log("Error updating client contact: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            $contact_id = $input['contact_id'] ?? null;
            
            if (!$contact_id) {
                http_response_code(400);
                echo json_encode(['error' => 'Contact ID is required']);
                return;
            }
            
            $stmt = $pdo->prepare("DELETE FROM client_contacts WHERE id = ? AND client_id = ?");
            $stmt->execute([$contact_id, $clientId]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Contact not found']);
                return;
            }
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error deleting client contact: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual client contact operations
function handleClientContactById($pdo, $secretKey, $method, $clientId, $contactId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM client_contacts WHERE id = ? AND client_id = ?");
            $stmt->execute([$contactId, $clientId]);
            $contact = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$contact) {
                http_response_code(404);
                echo json_encode(['error' => 'Contact not found']);
                return;
            }
            
            echo json_encode([
                'id' => $contact['id'],
                'client_id' => $contact['client_id'],
                'nume' => $contact['nume'],
                'rol' => $contact['rol'],
                'email' => $contact['email'],
                'phone' => $contact['phone']
            ]);
        } catch (Exception $e) {
            error_log("Error getting client contact: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'PUT') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                UPDATE client_contacts SET 
                    nume = ?, rol = ?, email = ?, phone = ?
                WHERE id = ? AND client_id = ?
            ");
            $stmt->execute([
                $data['nume'],
                $data['rol'],
                $data['email'],
                $data['phone'],
                $contactId,
                $clientId
            ]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Contact not found']);
                return;
            }
            
            echo json_encode([
                'success' => true,
                'id' => $contactId,
                'client_id' => $clientId,
                'nume' => $data['nume'],
                'rol' => $data['rol'],
                'email' => $data['email'],
                'phone' => $data['phone']
            ]);
        } catch (Exception $e) {
            error_log("Error updating client contact: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        try {
            $stmt = $pdo->prepare("DELETE FROM client_contacts WHERE id = ? AND client_id = ?");
            $stmt->execute([$contactId, $clientId]);
            
            if ($stmt->rowCount() === 0) {
                http_response_code(404);
                echo json_encode(['error' => 'Contact not found']);
                return;
            }
            
            echo json_encode(['success' => true]);
        } catch (Exception $e) {
            error_log("Error deleting client contact: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle client contract
function handleClientContract($pdo, $secretKey, $method, $clientId, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM client_contracts WHERE client_id = ?");
            $stmt->execute([$clientId]);
            $contract = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$contract) {
                http_response_code(404);
                echo json_encode(['error' => 'Contract not found']);
                return;
            }
            
            echo json_encode([
                'id' => $contract['id'],
                'client_id' => $contract['client_id'],
                'contract_number' => $contract['contract_number'],
                'contract_date' => $contract['contract_date'],
                'payment_terms' => $contract['payment_terms'],
                'billing_day' => $contract['billing_day'],
                'billing_type' => $contract['billing_type'],
                'vat_payer' => (bool)$contract['vat_payer'],
                'status' => $contract['status'],
                'created_at' => $contract['created_at']
            ]);
        } catch (Exception $e) {
            error_log("Error getting client contract: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        try {
            $data = $input;
            $stmt = $pdo->prepare("
                INSERT INTO client_contracts (
                    client_id, contract_number, contract_date, payment_terms,
                    billing_day, billing_type, vat_payer, status
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ");
            $stmt->execute([
                $clientId,
                $data['contract_number'],
                $data['contract_date'],
                $data['payment_terms'],
                $data['billing_day'],
                $data['billing_type'],
                $data['vat_payer'],
                'active'
            ]);
            $contract_id = $pdo->lastInsertId();
            
            echo json_encode([
                'success' => true,
                'id' => $contract_id,
                'client_id' => $clientId,
                'contract_number' => $data['contract_number'],
                'contract_date' => $data['contract_date'],
                'payment_terms' => $data['payment_terms'],
                'billing_day' => $data['billing_day'],
                'billing_type' => $data['billing_type'],
                'vat_payer' => $data['vat_payer'],
                'status' => 'active'
            ]);
        } catch (Exception $e) {
            error_log("Error creating client contract: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

