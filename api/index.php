<?php
// Temporarily enable error reporting
ini_set('display_errors', 1);
ini_set('display_startup_errors', 1);
error_reporting(E_ALL);

// Increase PHP limits for file uploads
ini_set('upload_max_filesize', '50M');
ini_set('post_max_size', '52M');
ini_set('max_execution_time', 300);
ini_set('memory_limit', '256M');

header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With");
header("Access-Control-Allow-Credentials: true");
header('Content-Type: application/json');

// Handle preflight OPTIONS requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Load environment variables
$env_file = __DIR__ . '/.env';
if (file_exists($env_file)) {
    $lines = file($env_file, FILE_IGNORE_NEW_LINES | FILE_SKIP_EMPTY_LINES);
    foreach ($lines as $line) {
        if (strpos($line, '=') !== false && strpos($line, '#') !== 0) {
            list($key, $value) = explode('=', $line, 2);
            $_ENV[trim($key)] = trim($value);
        }
    }
}

// Database configuration
$db_host = $_ENV['MYSQL_HOST'] ?? 'localhost';
$db_port = $_ENV['MYSQL_PORT'] ?? '3306';
$db_user = $_ENV['MYSQL_USER'] ?? 'root';
$db_pass = $_ENV['MYSQL_PASSWORD'] ?? '';
$db_name = $_ENV['MYSQL_DATABASE'] ?? 'focus_media';

try {
    $pdo = new PDO("mysql:host=$db_host;port=$db_port;dbname=$db_name;charset=utf8mb4", 
                   $db_user, $db_pass, 
                   [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database connection failed: ' . $e->getMessage()]);
    exit();
}

// Get request method and path
$method = $_SERVER['REQUEST_METHOD'];
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

// Remove /api prefix from path if present
if (strpos($path, '/api') === 0) {
    $path = substr($path, 4);
}

// Get input data
$input = json_decode(file_get_contents('php://input'), true) ?? [];

// For GET requests, also include query parameters
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $input = array_merge($input, $_GET);
}

// Secret key for JWT
$secret_key = $_ENV['SECRET_KEY'] ?? 'focus_media_secret_2025';

// Include modules
require_once 'includes/auth.php';
require_once 'includes/auth_cache.php'; // Enhanced auth with caching
require_once 'includes/connection_pool.php'; // Database connection pooling
require_once 'includes/cache_sync.php'; // Multi-user cache synchronization
require_once 'includes/locations.php';
require_once 'includes/location_groups.php';
require_once 'includes/dashboard.php';
require_once 'includes/clients.php';
require_once 'includes/users.php';
require_once 'includes/reservations.php';
require_once 'includes/firms.php';
require_once 'includes/invoices.php';
require_once 'includes/received_invoices.php';
require_once 'includes/decorations.php';
require_once 'includes/decoration_tasks.php';
require_once 'includes/approvals.php';
require_once 'includes/uploads.php';
require_once 'includes/financial_backup.php';
require_once 'includes/documents.php';
require_once 'includes/location_downtime.php';
require_once 'includes/rentals.php';

// Route handling
try {
    // Test API route
    if ($path === '' || $path === '/') {
        try {
            // Test database connection
            $stmt = $pdo->query("SELECT COUNT(*) as user_count FROM users");
            $result = $stmt->fetch(PDO::FETCH_ASSOC);
            
            echo json_encode([
                'message' => 'Focus Media API', 
                'status' => 'running', 
                'path' => $path, 
                'method' => $method,
                'database_connected' => true,
                'user_count' => $result['user_count'],
                'timestamp' => date('Y-m-d H:i:s')
            ]);
        } catch (Exception $e) {
            echo json_encode([
                'message' => 'Focus Media API', 
                'status' => 'running', 
                'path' => $path, 
                'method' => $method,
                'database_connected' => false,
                'database_error' => $e->getMessage(),
                'timestamp' => date('Y-m-d H:i:s')
            ]);
        }
    }
    // User permissions route
    elseif ($path === '/user/permissions') {
        $user = requireAuth($pdo, $secret_key);
        if ($method === 'GET') {
            echo json_encode([
                'user' => [
                    'id' => $user['id'],
                    'username' => $user['username'],
                    'role' => $user['role']
                ],
                'permissions' => RolePermissions::getUserPermissions($user['role'])
            ]);
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
    }
    // Authentication routes with enhanced session management
    elseif ($path === '/login') {
        if ($method === 'POST') {
            try {
                $username = $input['username'] ?? '';
                $password = $input['password'] ?? '';
                
                if (empty($username) || empty($password)) {
                    http_response_code(400);
                    echo json_encode(['error' => 'Username and password required']);
                    exit();
                }
                
                $result = loginWithSession($pdo, $secret_key, $username, $password);
                
                if ($result['success']) {
                    echo json_encode($result);
                } else {
                    http_response_code(401);
                    echo json_encode(['error' => $result['error']]);
                }
            } catch (Exception $e) {
                error_log("Login error: " . $e->getMessage());
                http_response_code(500);
                echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
            }
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
    }
    // Logout route with cleanup
    elseif ($path === '/logout') {
        if ($method === 'POST') {
            $token = getAuthToken();
            if ($token) {
                $result = logoutWithCleanup($token);
                echo json_encode($result);
            } else {
                echo json_encode(['success' => true, 'message' => 'Logout successful']);
            }
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
    }
    // Me route with caching
    elseif ($path === '/me') {
        if ($method === 'GET') {
            $user = getCurrentUserCached($pdo, $secret_key);
            if (!$user) {
                http_response_code(401);
                echo json_encode(['error' => 'Authentication required']);
                exit();
            }
            echo json_encode([
                'user' => [
                    'id' => $user['id'],
                    'username' => $user['username'],
                    'role' => $user['role']
                ]
            ]);
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
    }
    // Locations routes
    elseif ($path === '/locations') {
        handleLocations($pdo, $secret_key, $method, $path, $input);
    }
    elseif (preg_match('/^\/locations\/(\d+)$/', $path, $matches)) {
        $location_id = (int)$matches[1];
        handleLocationById($pdo, $secret_key, $method, $location_id, $input);
    }
    // Location Groups routes
    elseif ($path === '/location-groups') {
        handleLocationGroups($pdo, $secret_key, $method, $path, $input);
    }
    elseif (preg_match('/^\/location-groups\/([^\/]+)$/', $path, $matches)) {
        $group_name = urldecode($matches[1]);
        handleLocationGroupDetails($pdo, $secret_key, $method, $group_name, $input);
    }
    elseif (preg_match('/^\/location-groups\/([^\/]+)\/members$/', $path, $matches)) {
        $group_name = urldecode($matches[1]);
        handleLocationGroupMembership($pdo, $secret_key, $method, $group_name, $input);
    }
    // Clients routes
    elseif ($path === '/clients') {
        handleClients($pdo, $secret_key, $method, $path, $input);
    }
    elseif (preg_match('/^\/clients\/(\d+)$/', $path, $matches)) {
        $client_id = (int)$matches[1];
        handleClientById($pdo, $secret_key, $method, $client_id, $input);
    }
    elseif ($path === '/clients/search') {
        handleClientSearch($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/clients\/(\d+)\/contacts$/', $path, $matches)) {
        $client_id = (int)$matches[1];
        handleClientContacts($pdo, $secret_key, $method, $client_id, $input);
    }
    elseif (preg_match('/^\/clients\/(\d+)\/contract$/', $path, $matches)) {
        $client_id = (int)$matches[1];
        handleClientContract($pdo, $secret_key, $method, $client_id, $input);
    }
    elseif (preg_match('/^\/clients\/(\d+)\/contacts\/(\d+)$/', $path, $matches)) {
        $client_id = (int)$matches[1];
        $contact_id = (int)$matches[2];
        handleClientContactById($pdo, $secret_key, $method, $client_id, $contact_id, $input);
    }
    // Users routes
    elseif ($path === '/users') {
        handleUsers($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/users\/(\d+)$/', $path, $matches)) {
        $user_id = (int)$matches[1];
        handleUserById($pdo, $secret_key, $method, $user_id, $input);
    }
    // Reservations routes
    elseif ($path === '/reservations') {
        handleReservations($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/reservations\/(\d+)$/', $path, $matches)) {
        $reservation_id = (int)$matches[1];
        handleReservationById($pdo, $secret_key, $method, $reservation_id, $input);
    }
    // Firms routes
    elseif ($path === '/firms') {
        handleFirms($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/firms\/(\d+)$/', $path, $matches)) {
        $firm_id = (int)$matches[1];
        handleFirmById($pdo, $secret_key, $method, $firm_id, $input);
    }
    // Invoices routes
    elseif ($path === '/invoices') {
        handleInvoices($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/invoices\/(\d+)$/', $path, $matches)) {
        $invoice_id = (int)$matches[1];
        handleInvoiceById($pdo, $secret_key, $method, $invoice_id, $input);
    }
    // Received invoices routes
    elseif ($path === '/received-invoices') {
        handleReceivedInvoices($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/received-invoices\/(\d+)$/', $path, $matches)) {
        $invoice_id = (int)$matches[1];
        handleReceivedInvoiceById($pdo, $secret_key, $method, $invoice_id, $input);
    }
    // Decorations routes
    elseif ($path === '/decorations') {
        handleDecorations($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/decorations\/(\d+)$/', $path, $matches)) {
        $decoration_id = (int)$matches[1];
        handleDecorationById($pdo, $secret_key, $method, $decoration_id, $input);
    }
    // Decoration tasks routes
    elseif ($path === '/decorations-tasks') {
        handleDecorationTasks($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/decorations-tasks\/(\d+)$/', $path, $matches)) {
        $task_id = (int)$matches[1];
        handleDecorationTaskById($pdo, $secret_key, $method, $task_id, $input);
    }
    elseif (preg_match('/^\/decorations-tasks\/(\d+)\/upload-photo$/', $path, $matches)) {
        $task_id = (int)$matches[1];
        handleDecorationPhotoUpload($pdo, $secret_key, $method, $task_id, $input);
    }
    elseif (preg_match('/^\/decorations-tasks\/(\d+)\/photos$/', $path, $matches)) {
        $task_id = (int)$matches[1];
        handleDecorationPhotos($pdo, $secret_key, $method, $task_id, $input);
    }
    // Approvals routes
    elseif ($path === '/approvals') {
        handleApprovals($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/approvals\/(\d+)\/(approve|reject)$/', $path, $matches)) {
        $approval_id = (int)$matches[1];
        $action = $matches[2];
        handleApprovalAction($pdo, $secret_key, $method, $approval_id, $action, $input);
    }
    elseif ($path === '/dashboard/pending-approvals') {
        handlePendingApprovals($pdo, $secret_key, $method, $input);
    }
    // Upload routes
    elseif ($path === '/upload-location-image') {
        handleLocationImageUpload($pdo, $secret_key, $method, $input);
    }
    // Financial backup route
    elseif ($path === '/financial-backup') {
        handleFinancialBackup($pdo, $secret_key, $method, $input);
    }
    // Dashboard routes
    elseif ($path === '/dashboard/stats') {
        handleDashboardStats($pdo, $secret_key, $method, $input);
    }
    // Documents routes
    elseif ($path === '/documents') {
        handleDocuments($pdo, $secret_key, $method, $path, $input);
    }
    // Cache synchronization route
    elseif ($path === '/cache/sync') {
        handleCacheSync($pdo, $secret_key, $method, $input);
    }
    elseif ($path === '/documents/upload') {
        handleDocumentUpload($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/documents\/(\d+)\/download$/', $path, $matches)) {
        $document_id = (int)$matches[1];
        handleDocumentDownload($pdo, $secret_key, $method, $document_id, $input);
    }
    elseif (preg_match('/^\/documents\/(\d+)$/', $path, $matches)) {
        $document_id = (int)$matches[1];
        handleDocumentDelete($pdo, $secret_key, $method, $document_id, $input);
    }
    // Location downtime routes
    elseif ($path === '/location-downtime') {
        handleLocationDowntime($pdo, $secret_key, $method, $path, $input);
    }
    elseif ($path === '/location-downtime/create') {
        handleLocationDowntimeCreate($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/location-downtime\/(\d+)$/', $path, $matches)) {
        $downtime_id = (int)$matches[1];
        if ($method === 'PUT') {
            handleLocationDowntimeUpdate($pdo, $secret_key, $method, $downtime_id, $input);
        } elseif ($method === 'DELETE') {
            handleLocationDowntimeDelete($pdo, $secret_key, $method, $downtime_id, $input);
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
    }
    // Rental routes
    elseif ($path === '/rentals') {
        handleRentals($pdo, $secret_key, $method, $input);
    }
    elseif (preg_match('/^\/rentals\/(\d+)$/', $path, $matches)) {
        $rental_id = (int)$matches[1];
        handleRentalById($pdo, $secret_key, $method, $rental_id, $input);
    }
    elseif ($path === '/rentals/stats') {
        handleRentalStats($pdo, $secret_key, $method, $input);
    }
    // Default route
    else {
        http_response_code(404);
        echo json_encode(['error' => 'Endpoint not found']);
    }
    
} catch (Exception $e) {
    error_log("API Error: " . $e->getMessage());
    http_response_code(500);
    echo json_encode(['error' => 'Internal server error']);
}
?>
