<?php
// Locations API endpoints
function handleLocations($pdo, $secretKey, $method, $path, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.view');
    
    if ($method === 'GET') {
        try {
            // Get pagination parameters first for cache key
            $page = isset($_GET['page']) ? max(1, (int)$_GET['page']) : 1;
            $limit = isset($_GET['limit']) ? min(200, max(10, (int)$_GET['limit'])) : 1000; // Default 1000 for compatibility
            
            // Get search and filter parameters
            $search = isset($_GET['search']) ? trim($_GET['search']) : '';
            $status_filter = isset($_GET['status']) ? trim($_GET['status']) : '';
            $category_filter = isset($_GET['category']) ? trim($_GET['category']) : '';
            
            // Enhanced cache pentru locations (15 minute) - include pagination and filters in cache key
            $filter_hash = md5($search . '_' . $status_filter . '_' . $category_filter);
            $cache_key = 'locations_optimized_' . $user['role'] . '_' . md5($user['comune'] ?? '') . '_page_' . $page . '_limit_' . $limit . '_filters_' . $filter_hash;
            $cache_file = sys_get_temp_dir() . '/focus_media_cache/' . $cache_key . '.json';
            
            // Ensure cache directory exists
            $cache_dir = dirname($cache_file);
            if (!is_dir($cache_dir)) {
                mkdir($cache_dir, 0755, true);
            }
            
            // Verifică dacă există cache valid (15 minute)
            if (file_exists($cache_file) && (time() - filemtime($cache_file)) < 900) {
                $cached_data = json_decode(file_get_contents($cache_file), true);
                if ($cached_data) {
                    error_log("Using cached data for key: $cache_key");
                    echo json_encode($cached_data);
                    return;
                }
            }
            
            error_log("Cache miss or expired for key: $cache_key");
            
            // Calculate offset for pagination
            $offset = ($page - 1) * $limit;
            
            // Debug logging
            error_log("Search params: search='$search', status='$status_filter', group='$category_filter'");
            error_log("Pagination params: page=$page, limit=$limit");
            
            
            // Get total count for pagination
            $count_sql = "SELECT COUNT(*) as total FROM locatii WHERE 1=1";
            $count_params = [];
            
            // Add search filter
            if (!empty($search)) {
                $count_sql .= " AND (city LIKE ? OR address LIKE ? OR client LIKE ? OR type LIKE ?)";
                $search_param = '%' . $search . '%';
                $count_params[] = $search_param;
                $count_params[] = $search_param;
                $count_params[] = $search_param;
                $count_params[] = $search_param;
            }
            
            // Add status filter
            if (!empty($status_filter) && $status_filter !== 'toate') {
                $count_sql .= " AND status = ?";
                $count_params[] = $status_filter;
            }
            
            // Add group filter (based on grup field)
            if (!empty($category_filter) && $category_filter !== 'toate') {
                $count_sql .= " AND grup = ?";
                $count_params[] = $category_filter;
            }
            
            // Role-based filtering for count
            if ($user['role'] === 'vanzator' && !empty($user['comune'])) {
                $comune_list = explode(',', $user['comune']);
                $placeholders = str_repeat('?,', count($comune_list) - 1) . '?';
                $count_sql .= " AND county IN ($placeholders)";
                $count_params = array_merge($count_params, $comune_list);
            }
            
            $count_stmt = $pdo->prepare($count_sql);
            $count_stmt->execute($count_params);
            $total_count = $count_stmt->fetch(PDO::FETCH_ASSOC)['total'];
            
            // Optimized query - select only needed columns with pagination
            $sql = "
                SELECT 
                    id, city, address, county, sqm, ratecard, pret_vanzare, pret_flotant,
                    status, observatii, type, client, photo_link, gps, code, size,
                    illumination, face, is_mobile, decoration_cost, grup, name
                FROM locatii 
                WHERE 1=1
            ";
            
            $params = [];
            
            // Add search filter
            if (!empty($search)) {
                $sql .= " AND (city LIKE ? OR address LIKE ? OR client LIKE ? OR type LIKE ?)";
                $search_param = '%' . $search . '%';
                $params[] = $search_param;
                $params[] = $search_param;
                $params[] = $search_param;
                $params[] = $search_param;
            }
            
            // Add status filter
            if (!empty($status_filter) && $status_filter !== 'toate') {
                $sql .= " AND status = ?";
                $params[] = $status_filter;
            }
            
            // Add group filter (based on grup field)
            if (!empty($category_filter) && $category_filter !== 'toate') {
                $sql .= " AND grup = ?";
                $params[] = $category_filter;
            }
            
            // Role-based filtering for better performance
            if ($user['role'] === 'vanzator' && !empty($user['comune'])) {
                $comune_list = explode(',', $user['comune']);
                $placeholders = str_repeat('?,', count($comune_list) - 1) . '?';
                $sql .= " AND county IN ($placeholders)";
                $params = array_merge($params, $comune_list);
            }
            
            $sql .= " ORDER BY id LIMIT " . (int)$limit . " OFFSET " . (int)$offset;
            
            // Debug logging for final query
            error_log("Final SQL: $sql");
            error_log("Query params: " . json_encode($params));
            
            $stmt = $pdo->prepare($sql);
            $stmt->execute($params);
            $locations = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Optimized formatting with minimal processing
            $formatted_locations = [];
            foreach ($locations as $loc) {
                $formatted_locations[] = [
                    'id' => (int)$loc['id'],
                    'nume' => !empty($loc['name']) ? $loc['name'] : 
                             ((!empty($loc['city']) && !empty($loc['address'])) ? 
                             $loc['city'] . ' - ' . $loc['address'] : 
                             'Locația ' . $loc['id']),
                    'adresa' => (!empty($loc['address']) && !empty($loc['city'])) ?
                               $loc['address'] . ', ' . $loc['city'] . ', ' . $loc['county'] :
                               ($loc['address'] ?: 'Fără adresă'),
                    'capacitate' => (int)$loc['sqm'],
                    'pret' => (float)($loc['ratecard'] ?: $loc['pret_vanzare']),
                    'status' => $loc['status'] ?: 'disponibil',
                    'descriere' => $loc['observatii'],
                    'imagine' => $loc['photo_link'],
                    'tip' => $loc['type'],
                    'grup' => $loc['grup'],
                    'client' => $loc['client'],
                    // Câmpuri GPS și detalii complete
                    'gps' => $loc['gps'],
                    'cod' => $loc['code'],
                    'dimensiune' => $loc['size'],
                    'linkFoto' => $loc['photo_link'],
                    'iluminare' => !empty($loc['illumination']) && strtolower($loc['illumination']) !== 'nu',
                    'pretRatecard' => (float)$loc['ratecard'],
                    'pretVanzare' => (float)$loc['pret_vanzare'],
                    'pretFlotant' => (float)$loc['pret_flotant'],
                    'oras' => $loc['city'],
                    'judet' => $loc['county'],
                    'fata' => $loc['face'] === 'Fața B' ? 'B' : 'A',
                    'esteMobila' => (bool)$loc['is_mobile'],
                    'suprafata' => (int)$loc['sqm'],
                    'tipSuport' => $loc['type'],
                    'material' => 'Blockout', // Default material
                    'costuriDecorare' => (float)$loc['decoration_cost']
                ];
            }
            
            // Get status statistics for all locations (not just current page)
            $stats_sql = "
                SELECT 
                    COUNT(*) as total,
                    SUM(CASE WHEN status = 'disponibil' OR status IS NULL OR status = '' THEN 1 ELSE 0 END) as disponibile,
                    SUM(CASE WHEN status = 'inchiriat' THEN 1 ELSE 0 END) as inchiriate,
                    SUM(CASE WHEN status = 'rezervat' THEN 1 ELSE 0 END) as rezervate
                FROM locatii 
                WHERE 1=1
            ";
            
            $stats_params = [];
            
            // Apply same search and filter conditions for stats
            if (!empty($search)) {
                $stats_sql .= " AND (city LIKE ? OR address LIKE ? OR client LIKE ? OR type LIKE ?)";
                $search_param = '%' . $search . '%';
                $stats_params[] = $search_param;
                $stats_params[] = $search_param;
                $stats_params[] = $search_param;
                $stats_params[] = $search_param;
            }
            
            if (!empty($status_filter) && $status_filter !== 'toate') {
                $stats_sql .= " AND status = ?";
                $stats_params[] = $status_filter;
            }
            
            if (!empty($category_filter) && $category_filter !== 'toate') {
                $stats_sql .= " AND grup = ?";
                $stats_params[] = $category_filter;
            }
            
            // Apply same role-based filtering for stats
            if ($user['role'] === 'vanzator' && !empty($user['comune'])) {
                $comune_list = explode(',', $user['comune']);
                $placeholders = str_repeat('?,', count($comune_list) - 1) . '?';
                $stats_sql .= " AND county IN ($placeholders)";
                $stats_params = array_merge($stats_params, $comune_list);
            }
            
            $stats_stmt = $pdo->prepare($stats_sql);
            $stats_stmt->execute($stats_params);
            $stats = $stats_stmt->fetch(PDO::FETCH_ASSOC);

            // Prepare response with pagination metadata
            $response_data = [
                'data' => $formatted_locations,
                'pagination' => [
                    'current_page' => $page,
                    'per_page' => $limit,
                    'total' => $total_count,
                    'total_pages' => ceil($total_count / $limit),
                    'has_more' => ($page * $limit) < $total_count
                ],
                'statistics' => [
                    'total' => (int)$stats['total'],
                    'disponibile' => (int)$stats['disponibile'],
                    'inchiriate' => (int)$stats['inchiriate'],
                    'rezervate' => (int)$stats['rezervate']
                ]
            ];
            
            // For backwards compatibility - if no pagination requested, return just the data
            if (!isset($_GET['page']) && !isset($_GET['limit'])) {
                $response_data = $formatted_locations;
            }
            
            // Salvează în cache enhanced
            file_put_contents($cache_file, json_encode($response_data));
            
            echo json_encode($response_data);
        } catch (Exception $e) {
            error_log("Error getting locations: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'POST') {
        requirePermission($user, 'locations.create');
        
        try {
            $data = $input;
            
            // Validate required fields
            if (empty($data['city']) || empty($data['address'])) {
                http_response_code(400);
                echo json_encode(['error' => 'City and address are required']);
                exit();
            }
            
            $stmt = $pdo->prepare("
                INSERT INTO locatii (
                    city, address, county, sqm, ratecard, pret_vanzare, pret_flotant,
                    status, observatii, type, client, photo_link, gps, code, size,
                    illumination, face, is_mobile, decoration_cost, grup, name
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ");
            
            $stmt->execute([
                $data['city'],
                $data['address'],
                $data['county'] ?? null,
                $data['sqm'] ?? null,
                $data['ratecard'] ?? null,
                $data['pret_vanzare'] ?? null,
                $data['pret_flotant'] ?? null,
                $data['status'] ?? 'disponibil',
                $data['observatii'] ?? null,
                $data['type'] ?? null,
                $data['client'] ?? null,
                $data['photo_link'] ?? null,
                $data['gps'] ?? null, // Coordonate GPS
                $data['code'] ?? null,
                $data['size'] ?? null,
                $data['illumination'] ?? 'Nu',
                $data['face'] ?? 'Fața A',
                $data['is_mobile'] ?? 0,
                $data['decoration_cost'] ?? null,
                $data['grup'] ?? null,
                $data['name'] ?? null
            ]);
            
            $location_id = $pdo->lastInsertId();
            
            // Invalidate cache intelligent pentru toate locațiile
            invalidateRelatedCache('locations', $location_id);
            
            // Log activity
            logActivity($pdo, $user['id'], 'create', 'locations', $location_id, null, $data);
            
            echo json_encode([
                'success' => true,
                'id' => $location_id,
                'message' => 'Location created successfully'
            ]);
        } catch (Exception $e) {
            error_log("Error creating location: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}

// Handle individual location operations
function handleLocationById($pdo, $secretKey, $method, $locationId, $input = []) {
    $user = requireAuthAndPermission($pdo, $secretKey, 'locations.view');
    
    if ($method === 'GET') {
        try {
            $stmt = $pdo->prepare("SELECT * FROM locatii WHERE id = ?");
            $stmt->execute([$locationId]);
            $location = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$location) {
                http_response_code(404);
                echo json_encode(['error' => 'Location not found']);
                return;
            }
            
            echo json_encode($location);
        } catch (Exception $e) {
            error_log("Error getting location: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'PUT') {
        requirePermission($user, 'locations.edit');
        
        try {
            $data = $input;
            
            // Get old values for logging
            $stmt = $pdo->prepare("SELECT * FROM locatii WHERE id = ?");
            $stmt->execute([$locationId]);
            $oldLocation = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$oldLocation) {
                http_response_code(404);
                echo json_encode(['error' => 'Location not found']);
                return;
            }
            
            $stmt = $pdo->prepare("
                UPDATE locatii SET 
                    city = ?, address = ?, county = ?, sqm = ?, 
                    ratecard = ?, pret_vanzare = ?, pret_flotant = ?, status = ?, 
                    observatii = ?, type = ?, client = ?, 
                    photo_link = ?, gps = ?, code = ?, size = ?,
                    illumination = ?, face = ?, is_mobile = ?, decoration_cost = ?,
                    grup = ?, name = ?
                WHERE id = ?
            ");
            
            $params = [
                $data['city'] ?? $oldLocation['city'],
                $data['address'] ?? $oldLocation['address'],
                $data['county'] ?? $oldLocation['county'],
                $data['sqm'] ?? $oldLocation['sqm'],
                $data['ratecard'] ?? $oldLocation['ratecard'],
                $data['pret_vanzare'] ?? $oldLocation['pret_vanzare'],
                $data['pret_flotant'] ?? $oldLocation['pret_flotant'],
                $data['status'] ?? $oldLocation['status'],
                $data['observatii'] ?? $oldLocation['observatii'],
                $data['type'] ?? $oldLocation['type'],
                $data['client'] ?? $oldLocation['client'],
                $data['photo_link'] ?? $oldLocation['photo_link'],
                $data['gps'] ?? $oldLocation['gps'],
                $data['code'] ?? $oldLocation['code'],
                $data['size'] ?? $oldLocation['size'],
                $data['illumination'] ?? $oldLocation['illumination'],
                $data['face'] ?? $oldLocation['face'],
                $data['is_mobile'] ?? $oldLocation['is_mobile'],
                $data['decoration_cost'] ?? $oldLocation['decoration_cost'],
                $data['grup'] ?? $oldLocation['grup'],
                $data['name'] ?? $oldLocation['name'] ?? null,
                $locationId
            ];
            
            $stmt->execute($params);
            
            // Invalidate cache pentru modificare
            invalidateRelatedCache('locations', $locationId);
            
            // Log activity
            logActivity($pdo, $user['id'], 'update', 'locations', $locationId, $oldLocation, $data);
            
            echo json_encode(['success' => true, 'message' => 'Location updated successfully']);
        } catch (Exception $e) {
            error_log("Error updating location: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } elseif ($method === 'DELETE') {
        error_log("DELETE request for location ID: $locationId, User role: " . $user['role']);
        requirePermission($user, 'locations.delete');
        
        try {
            // Check if location exists
            $stmt = $pdo->prepare("SELECT * FROM locatii WHERE id = ?");
            $stmt->execute([$locationId]);
            $location = $stmt->fetch(PDO::FETCH_ASSOC);
            
            if (!$location) {
                http_response_code(404);
                echo json_encode(['error' => 'Location not found']);
                return;
            }
            
            // CRITICAL: Invalidate cache ÎNAINTE de ștergere (pentru siguranță)
            invalidateRelatedCache('locations', $locationId);
            
            $stmt = $pdo->prepare("DELETE FROM locatii WHERE id = ?");
            $stmt->execute([$locationId]);
            
            // Log activity
            logActivity($pdo, $user['id'], 'delete', 'locations', $locationId, $location, null);
            
            echo json_encode(['success' => true, 'message' => 'Location deleted successfully']);
        } catch (Exception $e) {
            error_log("Error deleting location: " . $e->getMessage());
            http_response_code(500);
            echo json_encode(['error' => 'Server error']);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

