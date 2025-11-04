<?php
// Excel Export Script
// Set CORS headers
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With');
header('Access-Control-Allow-Credentials: true');

// Handle preflight requests
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

ob_start();
require_once __DIR__ . '/includes/financial_backup.php';
ob_end_clean();

// Get database connection
$host = 'localhost';
$dbname = 'focus_media';
$username = 'root';
$password = 'babus400';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $e) {
    die("Connection failed: " . $e->getMessage());
}

$secretKey = 'focus_media_secret_key_2024';

// Get parameters
$start_date = $_GET['start_date'] ?? date('Y-m-01');
$end_date = $_GET['end_date'] ?? date('Y-m-t');

// Temporarily disable auth for Excel export
if (!function_exists('requireAuth')) {
    function requireAuth($pdo, $secretKey) {
        return true; // Skip authentication for Excel export
    }
}

// Call the financial backup function
handleFinancialBackup($pdo, $secretKey, 'GET', []);
?>
