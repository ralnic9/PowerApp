<?php
// Documents API endpoints
function handleDocuments($pdo, $secretKey, $method, $path, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'clients.view');
    
    if ($method === 'GET') {
        try {
            $clientId = $input['client_id'] ?? null;
            
            // Debug logging
            error_log("Documents API - Input data: " . json_encode($input));
            error_log("Documents API - Client ID: " . var_export($clientId, true));
            
            if (!$clientId) {
                http_response_code(400);
                echo json_encode(['error' => 'Client ID is required', 'received_input' => $input]);
                return;
            }
            
            $stmt = $pdo->prepare("
                SELECT 
                    cd.*,
                    u.username as uploaded_by_name
                FROM client_documents cd
                LEFT JOIN users u ON cd.uploaded_by = u.id
                WHERE cd.client_id = ?
                ORDER BY cd.upload_date DESC
            ");
            $stmt->execute([$clientId]);
            $documents = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Format documents for frontend
            $formatted_documents = array_map(function($doc) {
                return [
                    'id' => $doc['id'],
                    'name' => $doc['document_name'],
                    'file_path' => $doc['file_path'],
                    'file_size' => (int)$doc['file_size'],
                    'mime_type' => $doc['mime_type'],
                    'document_type' => $doc['document_type'],
                    'upload_date' => $doc['upload_date'],
                    'uploaded_by' => $doc['uploaded_by'],
                    'uploaded_by_name' => $doc['uploaded_by_name'],
                    'description' => $doc['description'],
                    'url' => 'uploads/documents/' . basename($doc['file_path'])
                ];
            }, $documents);
            
            echo json_encode($formatted_documents);
        } catch (Exception $e) {
            error_log("Error getting documents: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleDocumentUpload($pdo, $secretKey, $method, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'clients.edit');
    
    if ($method === 'POST') {
        try {
            // Check if file was uploaded
            if (!isset($_FILES['document']) || $_FILES['document']['error'] !== UPLOAD_ERR_OK) {
                http_response_code(400);
                echo json_encode(['error' => 'No file uploaded or upload error']);
                return;
            }
            
            $file = $_FILES['document'];
            $clientId = $_POST['client_id'] ?? null;
            $documentType = $_POST['document_type'] ?? 'contract';
            $description = $_POST['description'] ?? null;
            
            if (!$clientId) {
                http_response_code(400);
                echo json_encode(['error' => 'Client ID is required']);
                return;
            }
            
            // Validate file type
            $allowedTypes = ['application/pdf'];
            if (!in_array($file['type'], $allowedTypes)) {
                http_response_code(400);
                echo json_encode(['error' => 'Only PDF files are allowed']);
                return;
            }
            
            // Validate file size (10MB max)
            $maxSize = 10 * 1024 * 1024; // 10MB
            if ($file['size'] > $maxSize) {
                http_response_code(400);
                echo json_encode(['error' => 'File too large. Maximum 10MB allowed']);
                return;
            }
            
            // Generate unique filename
            $fileExtension = pathinfo($file['name'], PATHINFO_EXTENSION);
            $fileName = uniqid('doc_') . '_' . time() . '.' . $fileExtension;
            $uploadDir = __DIR__ . '/../uploads/documents/';
            $uploadPath = $uploadDir . $fileName;
            
            // Create uploads directory if it doesn't exist
            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0755, true);
            }
            
            // Move uploaded file
            if (!move_uploaded_file($file['tmp_name'], $uploadPath)) {
                http_response_code(500);
                echo json_encode(['error' => 'Failed to save file']);
                return;
            }
            
            // Save document info to database
            $stmt = $pdo->prepare("
                INSERT INTO client_documents (
                    client_id, document_name, file_path, file_size, 
                    mime_type, document_type, uploaded_by, description
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $clientId,
                $file['name'],
                'uploads/documents/' . $fileName,
                $file['size'],
                $file['type'],
                $documentType,
                $user['id'],
                $description
            ]);
            
            $documentId = $pdo->lastInsertId();
            
            // Log activity
            logActivity($pdo, $user['id'], 'create', 'client_documents', $documentId, null, [
                'client_id' => $clientId,
                'document_name' => $file['name'],
                'document_type' => $documentType
            ]);
            
            echo json_encode([
                'success' => true,
                'id' => $documentId,
                'message' => 'Document uploaded successfully',
                'document' => [
                    'id' => $documentId,
                    'name' => $file['name'],
                    'file_size' => $file['size'],
                    'document_type' => $documentType,
                    'upload_date' => date('Y-m-d H:i:s'),
                    'url' => 'uploads/documents/' . $fileName
                ]
            ]);
            
        } catch (Exception $e) {
            error_log("Error uploading document: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleDocumentDownload($pdo, $secretKey, $method, $documentId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'clients.view');
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("
                SELECT cd.*, c.nume_client, c.nume_firma
                FROM client_documents cd
                JOIN clienti c ON cd.client_id = c.id
                WHERE cd.id = ?
            ");
            $stmt->execute([$documentId]);
            $document = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$document) {
                http_response_code(404);
                echo json_encode(['error' => 'Document not found']);
                return;
            }
            
            $filePath = __DIR__ . '/../' . $document['file_path'];
            
            if (!file_exists($filePath)) {
                http_response_code(404);
                echo json_encode(['error' => 'File not found on server']);
                return;
            }
            
            // Set headers for file download
            header('Content-Type: ' . $document['mime_type']);
            header('Content-Disposition: attachment; filename="' . $document['document_name'] . '"');
            header('Content-Length: ' . $document['file_size']);
            header('Cache-Control: no-cache, must-revalidate');
            header('Expires: Sat, 26 Jul 1997 05:00:00 GMT');
            
            // Output file
            readfile($filePath);
            exit;
            
        } catch (Exception $e) {
            error_log("Error downloading document: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

function handleDocumentDelete($pdo, $secretKey, $method, $documentId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'clients.edit');
    
    if ($method === 'DELETE') {
        try {
            // Get document info before deletion
            $stmt = $pdo->prepare("SELECT * FROM client_documents WHERE id = ?");
            $stmt->execute([$documentId]);
            $document = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$document) {
                http_response_code(404);
                echo json_encode(['error' => 'Document not found']);
                return;
            }
            
            // Delete file from filesystem
            $filePath = __DIR__ . '/../' . $document['file_path'];
            if (file_exists($filePath)) {
                unlink($filePath);
            }
            
            // Delete from database
            $stmt = $pdo->prepare("DELETE FROM client_documents WHERE id = ?");
            $stmt->execute([$documentId]);
            
            // Log activity
            logActivity($pdo, $user['id'], 'delete', 'client_documents', $documentId, $document, null);
            
            echo json_encode([
                'success' => true,
                'message' => 'Document deleted successfully'
            ]);
            
        } catch (Exception $e) {
            error_log("Error deleting document: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>
