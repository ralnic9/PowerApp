<?php
// Dashboard API endpoints
function handleDashboardStats($pdo, $secretKey, $method, $input = []) {
    $user = requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            // MULTI-FIRM SUPPORT: Get optional firm_id parameter
            $firm_id = isset($_GET['firm_id']) ? (int)$_GET['firm_id'] : null;
            
            // Test database connection first
            $testStmt = $pdo->prepare("SELECT 1 as test");
            $testStmt->execute();
            $test = $testStmt->fetch(PDO::FETCH_ASSOC);
            if (!$test) {
                throw new Exception("Database connection test failed");
            }
            // Enhanced cache pentru dashboard stats (2 minute) cu user-specific data
            $firm_suffix = $firm_id ? '_firm_' . $firm_id : '';
            $cache_key = 'dashboard_stats_' . $user['role'] . $firm_suffix . '_' . date('Y-m-d-H') . '_' . floor(date('i') / 2);
            $cache_dir = sys_get_temp_dir() . '/focus_media_cache/';
            if (!is_dir($cache_dir)) {
                mkdir($cache_dir, 0755, true);
            }
            $cache_file = $cache_dir . $cache_key . '.json';
            
            // Verifică dacă există cache valid (2 minute pentru date mai fresh)
            if (file_exists($cache_file) && (time() - filemtime($cache_file)) < 120) {
                $cached_data = json_decode(file_get_contents($cache_file), true);
                if ($cached_data && isset($cached_data['overdue_invoices'])) {
                    echo json_encode($cached_data);
                    return;
                }
            }
            
            $today = date('Y-m-d');
            $current_month = date('Y-m');
            $current_year = date('Y');
            $last_month = date('Y-m', strtotime('-1 month'));
            $last_year = date('Y', strtotime('-1 year'));
            
            // Get overdue invoices (emise către clienți) - with optional firm filter
            error_log("Dashboard: Getting overdue invoices for date: " . $today . ($firm_id ? " (firm_id: $firm_id)" : " (all firms)"));
            $firm_condition = $firm_id ? "AND (firm_id = ? OR firm_id IS NULL)" : "";
            $stmt = $pdo->prepare("
                SELECT COUNT(*) as count, SUM(amount) as total_amount
                FROM invoices 
                WHERE due_date < ? AND status != 'paid' $firm_condition
            ");
            $params = $firm_id ? [$today, $firm_id] : [$today];
            $stmt->execute($params);
            $overdue_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            error_log("Dashboard: Overdue stats result: " . json_encode($overdue_stats));
            
            // Validate overdue stats
            if (!$overdue_stats || $overdue_stats['count'] === null) {
                error_log("Warning: Overdue invoices query returned null or invalid data");
                $overdue_stats = ['count' => 0, 'total_amount' => 0];
            }
            
            // Get invoices due in next 7 days (emise către clienți) - with optional firm filter
            $next_week = date('Y-m-d', strtotime('+7 days'));
            $stmt = $pdo->prepare("
                SELECT COUNT(*) as count, SUM(amount) as total_amount
                FROM invoices 
                WHERE due_date BETWEEN ? AND ? AND status != 'paid' $firm_condition
            ");
            $params = $firm_id ? [$today, $next_week, $firm_id] : [$today, $next_week];
            $stmt->execute($params);
            $upcoming_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Validate upcoming stats
            if (!$upcoming_stats || $upcoming_stats['count'] === null) {
                error_log("Warning: Upcoming invoices query returned null or invalid data");
                $upcoming_stats = ['count' => 0, 'total_amount' => 0];
            }
            
            // Calculate total penalties - with optional firm filter
            $stmt = $pdo->prepare("
                SELECT i.amount, i.due_date, c.penalty_rate
                FROM invoices i
                LEFT JOIN clienti c ON i.client_id = c.id
                WHERE i.due_date < ? AND i.status != 'paid' $firm_condition
            ");
            $params_penalties = $firm_id ? [$today, $firm_id] : [$today];
            $stmt->execute($params_penalties);
            $overdue_invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $total_penalties = 0;
            if ($overdue_invoices && is_array($overdue_invoices)) {
                foreach ($overdue_invoices as $invoice) {
                    if (isset($invoice['amount']) && isset($invoice['due_date'])) {
                        $days_overdue = (strtotime($today) - strtotime($invoice['due_date'])) / (60 * 60 * 24);
                        $penalty_rate = $invoice['penalty_rate'] ?? 0.1;
                        $total_penalties += $invoice['amount'] * ($penalty_rate / 100) * $days_overdue;
                    }
                }
            }
            
            // Get overdue received invoices (primite de la furnizori) - with optional firm filter
            $stmt = $pdo->prepare("
                SELECT COUNT(*) as count, SUM(amount) as total_amount
                FROM received_invoices 
                WHERE due_date < ? AND status != 'paid' $firm_condition
            ");
            $params_overdue_received = $firm_id ? [$today, $firm_id] : [$today];
            $stmt->execute($params_overdue_received);
            $overdue_received_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Validate overdue received stats
            if (!$overdue_received_stats || $overdue_received_stats['count'] === null) {
                error_log("Warning: Overdue received invoices query returned null or invalid data");
                $overdue_received_stats = ['count' => 0, 'total_amount' => 0];
            }
            
            // Get received invoices due in next 7 days - with optional firm filter
            $stmt = $pdo->prepare("
                SELECT COUNT(*) as count, SUM(amount) as total_amount
                FROM received_invoices 
                WHERE due_date BETWEEN ? AND ? AND status != 'paid' $firm_condition
            ");
            $params_upcoming_received = $firm_id ? [$today, $next_week, $firm_id] : [$today, $next_week];
            $stmt->execute($params_upcoming_received);
            $upcoming_received_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Validate upcoming received stats
            if (!$upcoming_received_stats || $upcoming_received_stats['count'] === null) {
                error_log("Warning: Upcoming received invoices query returned null or invalid data");
                $upcoming_received_stats = ['count' => 0, 'total_amount' => 0];
            }
            
            // Get location statistics
            error_log("Dashboard: Getting location statistics");
            $stmt = $pdo->prepare("
                SELECT 
                    COUNT(*) as total_locations,
                    COUNT(CASE WHEN status = 'disponibil' THEN 1 END) as available_locations,
                    COUNT(CASE WHEN status = 'inchiriat' THEN 1 END) as rented_locations,
                    COUNT(CASE WHEN status = 'rezervat' THEN 1 END) as reserved_locations,
                    SUM(CASE WHEN status = 'disponibil' THEN ratecard ELSE 0 END) as max_sales_potential,
                    SUM(CASE WHEN status = 'disponibil' THEN pret_vanzare ELSE 0 END) as min_sales_potential
                FROM locatii
            ");
            $stmt->execute();
            $location_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            error_log("Dashboard: Location stats result: " . json_encode($location_stats));
            
            // Validate location stats
            if (!$location_stats || $location_stats['total_locations'] === null) {
                error_log("Warning: Location stats query returned null or invalid data");
                $location_stats = [
                    'total_locations' => 0,
                    'available_locations' => 0,
                    'rented_locations' => 0,
                    'reserved_locations' => 0,
                    'max_sales_potential' => 0,
                    'min_sales_potential' => 0
                ];
            }
            
            // Get current month sales
            $stmt = $pdo->prepare("
                SELECT 
                    COUNT(*) as current_month_reservations,
                    SUM(suma) as current_month_sales,
                    AVG(suma) as average_rental_value
                FROM rezervari 
                WHERE DATE_FORMAT(data_start, '%Y-%m') = ?
            ");
            $stmt->execute([$current_month]);
            $current_month_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Validate current month stats
            if (!$current_month_stats || $current_month_stats['current_month_sales'] === null) {
                error_log("Warning: Current month sales query returned null or invalid data");
                $current_month_stats = [
                    'current_month_reservations' => 0,
                    'current_month_sales' => 0,
                    'average_rental_value' => 0
                ];
            }
            
            // Get last month sales for comparison
            $stmt = $pdo->prepare("
                SELECT 
                    COUNT(*) as last_month_reservations,
                    SUM(suma) as last_month_sales
                FROM rezervari 
                WHERE DATE_FORMAT(data_start, '%Y-%m') = ?
            ");
            $stmt->execute([$last_month]);
            $last_month_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Validate last month stats
            if (!$last_month_stats || $last_month_stats['last_month_sales'] === null) {
                error_log("Warning: Last month sales query returned null or invalid data");
                $last_month_stats = [
                    'last_month_reservations' => 0,
                    'last_month_sales' => 0
                ];
            }
            
            // Get yearly sales
            $stmt = $pdo->prepare("
                SELECT 
                    COUNT(*) as yearly_reservations,
                    SUM(suma) as yearly_sales,
                    SUM(CASE WHEN decor_cost > 0 THEN decor_cost ELSE 0 END) as yearly_decoration_costs
                FROM rezervari 
                WHERE YEAR(data_start) = ?
            ");
            $stmt->execute([$current_year]);
            $yearly_stats = $stmt->fetch(PDO::FETCH_ASSOC);
            
            // Validate yearly stats
            if (!$yearly_stats || $yearly_stats['yearly_sales'] === null) {
                error_log("Warning: Yearly sales query returned null or invalid data");
                $yearly_stats = [
                    'yearly_reservations' => 0,
                    'yearly_sales' => 0,
                    'yearly_decoration_costs' => 0
                ];
            }
            
            // Calculate growth percentages
            $rented_growth = 0;
            $available_growth = 0;
            $sales_growth = 0;
            
            if ($last_month_stats['last_month_sales'] > 0) {
                $sales_growth = (($current_month_stats['current_month_sales'] - $last_month_stats['last_month_sales']) / $last_month_stats['last_month_sales']) * 100;
            }
            
            // Calculate occupancy rate
            $occupancy_rate = 0;
            if ($location_stats['total_locations'] > 0) {
                $occupancy_rate = ($location_stats['rented_locations'] / $location_stats['total_locations']) * 100;
            }
            
            // Calculate sales achievement rate
            $sales_achievement_rate = 0;
            if ($location_stats['max_sales_potential'] > 0) {
                $sales_achievement_rate = ($current_month_stats['current_month_sales'] / $location_stats['max_sales_potential']) * 100;
            }
            
            $stats_data = [
                'overdue_invoices' => [
                    'count' => (int)$overdue_stats['count'],
                    'amount' => (float)$overdue_stats['total_amount'],
                    'penalties' => round($total_penalties, 2)
                ],
                'upcoming_invoices' => [
                    'count' => (int)$upcoming_stats['count'],
                    'amount' => (float)$upcoming_stats['total_amount']
                ],
                'overdue_received_invoices' => [
                    'count' => (int)$overdue_received_stats['count'],
                    'amount' => (float)$overdue_received_stats['total_amount']
                ],
                'upcoming_received_invoices' => [
                    'count' => (int)$upcoming_received_stats['count'],
                    'amount' => (float)$upcoming_received_stats['total_amount']
                ],
                'location_stats' => [
                    'total_locations' => (int)$location_stats['total_locations'],
                    'available_locations' => (int)$location_stats['available_locations'],
                    'rented_locations' => (int)$location_stats['rented_locations'],
                    'reserved_locations' => (int)$location_stats['reserved_locations'],
                    'occupancy_rate' => round($occupancy_rate, 1),
                    'max_sales_potential' => (float)$location_stats['max_sales_potential'],
                    'min_sales_potential' => (float)$location_stats['min_sales_potential']
                ],
                'sales_stats' => [
                    'current_month_sales' => (float)$current_month_stats['current_month_sales'],
                    'current_month_reservations' => (int)$current_month_stats['current_month_reservations'],
                    'average_rental_value' => (float)$current_month_stats['average_rental_value'],
                    'sales_growth' => round($sales_growth, 1),
                    'sales_achievement_rate' => round($sales_achievement_rate, 1),
                    'yearly_sales' => (float)$yearly_stats['yearly_sales'],
                    'yearly_reservations' => (int)$yearly_stats['yearly_reservations'],
                    'yearly_decoration_costs' => (float)$yearly_stats['yearly_decoration_costs']
                ],
                'metadata' => [
                    'generated_at' => date('Y-m-d H:i:s'),
                    'cache_expires_at' => date('Y-m-d H:i:s', time() + 120),
                    'data_freshness' => 'real_time',
                    'firm_id' => $firm_id,
                    'firm_filter_applied' => $firm_id !== null
                ]
            ];
            
            // Salvează în cache
            file_put_contents($cache_file, json_encode($stats_data));
            
            // Log pentru monitoring
            error_log("Dashboard stats generated successfully for user {$user['username']} (role: {$user['role']}) at " . date('Y-m-d H:i:s'));
            error_log("Dashboard data summary: " . json_encode([
                'total_locations' => $location_stats['total_locations'],
                'rented_locations' => $location_stats['rented_locations'],
                'current_month_sales' => $current_month_stats['current_month_sales'],
                'overdue_invoices_count' => $overdue_stats['count'],
                'overdue_invoices_amount' => $overdue_stats['total_amount'],
                'penalties_calculated' => $total_penalties
            ]));
            
            echo json_encode($stats_data);
        } catch (Exception $e) {
            error_log("Error getting dashboard stats: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
            http_response_code(500);
            echo json_encode([
                'error' => 'Server error',
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

