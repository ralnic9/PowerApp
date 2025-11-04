<?php
// Financial Backup API endpoints
require_once __DIR__ . '/../vendor/autoload.php';

use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Font;

function handleFinancialBackup($pdo, $secretKey, $method, $input = []) {
    requireAuth($pdo, $secretKey);
    
    if ($method === 'GET') {
        try {
            // Get query parameters for filtering
            $start_date = $_GET['start_date'] ?? date('Y-m-01'); // Default to first day of current month
            $end_date = $_GET['end_date'] ?? date('Y-m-t'); // Default to last day of current month
            $format = $_GET['format'] ?? 'json'; // json, csv, excel
            
            // Get all invoices in the date range
            $stmt = $pdo->prepare("
                SELECT 
                    i.*,
                    c.nume_client, c.nume_firma, c.nume as client_nume,
                    c.payment_terms, c.penalty_rate, c.vat_payer,
                    c.cui as client_cui, c.adresa as client_address,
                    r.data_start, r.data_end, r.suma as reservation_amount,
                    r.campaign, r.billing_notes as reservation_notes,
                    f.nume as firma_nume,
                    l.address as location_name, l.city as oras, l.address as location_address,
                    l.code as location_code, l.type as tip_suport, l.size as dimensiune
                FROM invoices i 
                LEFT JOIN clienti c ON i.client_id = c.id 
                LEFT JOIN rezervari r ON i.reservation_id = r.id
                LEFT JOIN firme f ON r.firma_id = f.id
                LEFT JOIN locatii l ON r.loc_id = l.id
                WHERE i.issue_date BETWEEN ? AND ?
                ORDER BY i.issue_date DESC, i.invoice_number ASC
            ");
            $stmt->execute([$start_date, $end_date]);
            $invoices = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get all reservations that should be billed (not yet invoiced)
            $stmt = $pdo->prepare("
                SELECT 
                    r.*,
                    c.nume_client, c.nume_firma, c.nume as client_nume,
                    c.payment_terms, c.penalty_rate, c.vat_payer,
                    l.address as location_name,
                    f.nume as firma_nume
                FROM rezervari r
                LEFT JOIN clienti c ON r.client_id = c.id
                LEFT JOIN locatii l ON r.loc_id = l.id
                LEFT JOIN firme f ON r.firma_id = f.id
                WHERE r.data_end BETWEEN ? AND ?
                AND r.id NOT IN (
                    SELECT DISTINCT reservation_id 
                    FROM invoices 
                    WHERE reservation_id IS NOT NULL
                )
                AND r.approval_status = 'approved'
                ORDER BY r.data_end DESC
            ");
            $stmt->execute([$start_date, $end_date]);
            $unbilled_reservations = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Get all decoration costs in the date range, grouped by campaigns
            $stmt = $pdo->prepare("
                SELECT 
                    dt.*,
                    c.nume_client, c.nume_firma, c.nume as client_nume,
                    c.payment_terms, c.penalty_rate, c.vat_payer,
                    c.cui as client_cui, c.adresa as client_address,
                    r.data_start, r.data_end, r.campaign, r.billing_notes as reservation_notes,
                    f.nume as firma_nume,
                    l.address as location_name, l.city as oras, l.address as location_address,
                    l.code as location_code, l.type as tip_suport, l.size as dimensiune,
                    u.nume as assigned_to_name
                FROM decorations_tasks dt
                LEFT JOIN rezervari r ON dt.reservation_id = r.id
                LEFT JOIN clienti c ON r.client_id = c.id
                LEFT JOIN locatii l ON dt.location_id = l.id
                LEFT JOIN firme f ON r.firma_id = f.id
                LEFT JOIN users u ON dt.assigned_to = u.id
                WHERE dt.completed_at BETWEEN ? AND ?
                AND dt.status = 'completed'
                AND dt.production_cost > 0
                ORDER BY dt.completed_at DESC, r.campaign ASC
            ");
            $stmt->execute([$start_date, $end_date]);
            $decoration_costs = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            // Calculate summary statistics
            $total_invoiced = array_sum(array_column($invoices, 'amount'));
            $total_penalties = array_sum(array_column($invoices, 'penalty_amount'));
            $total_unbilled = array_sum(array_column($unbilled_reservations, 'suma'));
            $total_decoration_costs = array_sum(array_column($decoration_costs, 'production_cost'));
            
            // Group decoration costs by campaign and month
            $decoration_costs_by_campaign = [];
            $decoration_costs_by_month = [];
            
            foreach ($decoration_costs as $cost) {
                $campaign = $cost['campaign'] ?? 'Fără campanie';
                $month = $cost['completed_at'] ? date('Y-m', strtotime($cost['completed_at'])) : date('Y-m', strtotime($cost['created_at']));
                
                // Group by campaign
                if (!isset($decoration_costs_by_campaign[$campaign])) {
                    $decoration_costs_by_campaign[$campaign] = [
                        'campaign' => $campaign,
                        'client_name' => $cost['nume_client'] ?: $cost['nume_firma'] ?: $cost['client_nume'],
                        'client_cui' => $cost['client_cui'],
                        'client_address' => $cost['client_address'],
                        'total_cost' => 0,
                        'tasks' => []
                    ];
                }
                $decoration_costs_by_campaign[$campaign]['total_cost'] += $cost['production_cost'];
                $decoration_costs_by_campaign[$campaign]['tasks'][] = $cost;
                
                // Group by month
                if (!isset($decoration_costs_by_month[$month])) {
                    $decoration_costs_by_month[$month] = [
                        'month' => $month,
                        'month_name' => date('F Y', strtotime($month . '-01')),
                        'total_cost' => 0,
                        'tasks_count' => 0,
                        'campaigns' => []
                    ];
                }
                $decoration_costs_by_month[$month]['total_cost'] += $cost['production_cost'];
                $decoration_costs_by_month[$month]['tasks_count']++;
                
                if (!isset($decoration_costs_by_month[$month]['campaigns'][$campaign])) {
                    $decoration_costs_by_month[$month]['campaigns'][$campaign] = [
                        'campaign' => $campaign,
                        'cost' => 0,
                        'tasks' => 0
                    ];
                }
                $decoration_costs_by_month[$month]['campaigns'][$campaign]['cost'] += $cost['production_cost'];
                $decoration_costs_by_month[$month]['campaigns'][$campaign]['tasks']++;
            }
            
            $backup_data = [
                'metadata' => [
                    'generated_at' => date('Y-m-d H:i:s'),
                    'period' => [
                        'start_date' => $start_date,
                        'end_date' => $end_date
                    ],
                    'summary' => [
                        'total_invoices' => count($invoices),
                        'total_invoiced_amount' => $total_invoiced,
                        'total_penalties' => $total_penalties,
                        'unbilled_reservations' => count($unbilled_reservations),
                        'unbilled_amount' => $total_unbilled,
                        'total_decoration_costs' => $total_decoration_costs,
                        'decoration_campaigns' => count($decoration_costs_by_campaign)
                    ]
                ],
                'invoices' => $invoices,
                'unbilled_reservations' => $unbilled_reservations,
                'decoration_costs' => array_values($decoration_costs_by_campaign),
                'decoration_costs_by_month' => array_values($decoration_costs_by_month)
            ];
            
            if ($format === 'excel' || $format === 'csv') {
                if ($format === 'excel') {
                    // Generate Excel with proper formatting
                    $spreadsheet = new Spreadsheet();
                    $sheet = $spreadsheet->getActiveSheet();
                    
                    // Set document properties
                    $spreadsheet->getProperties()
                        ->setCreator('Focus Media Outdoor S.R.L.')
                        ->setTitle('Backup Financiar - ' . date('Y-m-d'))
                        ->setDescription('Export financiar pentru perioada ' . $start_date . ' - ' . $end_date);
                    
                    // Create header section (like in the image)
                    $row = 1;
                    
                    // Company header
                    $sheet->setCellValue('A' . $row, 'FOCUS MEDIA OUTDOOR S.R.L.');
                    $sheet->mergeCells('A' . $row . ':C' . $row);
                    $sheet->getStyle('A' . $row)->getFont()->setBold(true)->setSize(16);
                    $sheet->getStyle('A' . $row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                    $sheet->getStyle('A' . $row)->getFill()
                        ->setFillType(Fill::FILL_SOLID)
                        ->getStartColor()->setRGB('1f4e79');
                    $sheet->getStyle('A' . $row)->getFont()->getColor()->setRGB('FFFFFF');
                    $row += 2;
                    
                    // Company details
                    $sheet->setCellValue('A' . $row, 'Societatea care facturează: FOCUS MEDIA OUTDOOR S.R.L.');
                    $sheet->setCellValue('A' . ($row + 1), 'CUI: RO 40766474');
                    $sheet->setCellValue('A' . ($row + 2), 'Adresă: București, str. Stroe Postelnicu nr. 2-4 (număr provizoriu 4A) Corp B, sector 2');
                    
                    // Client details
                    $sheet->setCellValue('D' . $row, 'Client: ' . ($invoices[0]['nume_client'] ?? $invoices[0]['nume_firma'] ?? 'N/A'));
                    $sheet->setCellValue('D' . ($row + 1), 'CUI client: ' . ($invoices[0]['client_cui'] ?? 'N/A'));
                    $sheet->setCellValue('D' . ($row + 2), 'Adresă client: ' . ($invoices[0]['client_address'] ?? 'N/A'));
                    
                    // Campaign details
                    $sheet->setCellValue('G' . $row, 'Perioada campanie: ' . $start_date . ' - ' . $end_date);
                    $sheet->setCellValue('G' . ($row + 1), 'Denumire campanie: ' . ($invoices[0]['campaign'] ?? 'N/A'));
                    
                    $row += 4;
                    
                    // Create detailed table header (like in the image)
                    $headers = [
                        'Nr. Crt', 'Oraș', 'Adresă', 'Cod', 'Cod Față', 'Număr bucăți', 
                        'Tip Suport', 'Dimensiune', 'Data Început', 'Data Sfârșit', 
                        'Perioada (luni)', 'Valută', 'Preț chirie/lună', 'Chirie NET', 
                        'Preț Decorare', 'Preț Producție'
                    ];
                    
                    $col = 'A';
                    foreach ($headers as $header) {
                        $sheet->setCellValue($col . $row, $header);
                        $sheet->getStyle($col . $row)->getFont()->setBold(true);
                        $sheet->getStyle($col . $row)->getFill()
                            ->setFillType(Fill::FILL_SOLID)
                            ->getStartColor()->setRGB('1f4e79');
                        $sheet->getStyle($col . $row)->getFont()->getColor()->setRGB('FFFFFF');
                        $sheet->getStyle($col . $row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                        $col++;
                    }
                    
                    $row++;
                    
                    // Add invoice data
                    $crt = 1;
                    foreach ($invoices as $invoice) {
                        $sheet->setCellValue('A' . $row, $crt);
                        $sheet->setCellValue('B' . $row, $invoice['oras'] ?? 'București');
                        $sheet->setCellValue('C' . $row, $invoice['location_address'] ?? $invoice['location_name'] ?? 'N/A');
                        $sheet->setCellValue('D' . $row, $invoice['location_code'] ?? $invoice['location_name'] ?? 'N/A');
                        $sheet->setCellValue('E' . $row, 'Fața A'); // Default face
                        $sheet->setCellValue('F' . $row, '1,00');
                        $sheet->setCellValue('G' . $row, $invoice['tip_suport'] ?? 'Blockout');
                        $sheet->setCellValue('H' . $row, $invoice['dimensiune'] ?? '14X3');
                        $sheet->setCellValue('I' . $row, $invoice['data_start'] ?? $invoice['issue_date']);
                        $sheet->setCellValue('J' . $row, $invoice['data_end'] ?? $invoice['due_date']);
                        
                        // Calculate period in months
                        $start_date = $invoice['data_start'] ?? $invoice['issue_date'];
                        $end_date = $invoice['data_end'] ?? $invoice['due_date'];
                        $period_months = 1.0; // Default
                        if ($start_date && $end_date) {
                            $start = new DateTime($start_date);
                            $end = new DateTime($end_date);
                            $diff = $start->diff($end);
                            $period_months = round(($diff->days / 30.44), 2); // Average days per month
                        }
                        
                        $sheet->setCellValue('K' . $row, number_format($period_months, 2, ',', '.'));
                        $sheet->setCellValue('L' . $row, 'EUR');
                        $sheet->setCellValue('M' . $row, '€' . number_format($invoice['amount'], 2, ',', '.'));
                        $sheet->setCellValue('N' . $row, '€' . number_format($invoice['amount'], 2, ',', '.'));
                        $sheet->setCellValue('O' . $row, '€336,00'); // Default decoration price
                        $sheet->setCellValue('P' . $row, '€0,00'); // Default production price
                        
                        $row++;
                        $crt++;
                    }
                    
                    // Add summary row
                    $total_net = array_sum(array_column($invoices, 'amount'));
                    $total_decoration = count($invoices) * 336; // Default decoration price
                    $total_production = $total_decoration_costs; // Actual decoration costs
                    $grand_total = $total_net + $total_decoration + $total_production;
                    
                    $sheet->setCellValue('N' . $row, '€' . number_format($total_net, 2, ',', '.'));
                    $sheet->setCellValue('O' . $row, '€' . number_format($total_decoration, 2, ',', '.'));
                    $sheet->setCellValue('P' . $row, '€' . number_format($total_production, 2, ',', '.'));
                    
                    $row++;
                    $sheet->mergeCells('O' . $row . ':P' . $row);
                    $sheet->setCellValue('O' . $row, 'Total: €' . number_format($grand_total, 2, ',', '.'));
                    $sheet->getStyle('O' . $row)->getFont()->setBold(true);
                    $sheet->getStyle('O' . $row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                    
                    // Add decoration costs section
                    if (!empty($decoration_costs_by_campaign)) {
                        $row += 3;
                        $sheet->setCellValue('A' . $row, 'COSTURI DECORARE PE CAMPANII');
                        $sheet->mergeCells('A' . $row . ':P' . $row);
                        $sheet->getStyle('A' . $row)->getFont()->setBold(true)->setSize(14);
                        $sheet->getStyle('A' . $row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                        $sheet->getStyle('A' . $row)->getFill()
                            ->setFillType(Fill::FILL_SOLID)
                            ->getStartColor()->setRGB('4472C4');
                        $sheet->getStyle('A' . $row)->getFont()->getColor()->setRGB('FFFFFF');
                        $row++;
                        
                        // Decoration costs headers
                        $decoration_headers = [
                            'Campanie', 'Client', 'CUI Client', 'Locație', 'Tip Task', 
                            'Descriere', 'Cost Producție (RON)', 'Data Completare', 'Responsabil'
                        ];
                        
                        $col = 'A';
                        foreach ($decoration_headers as $header) {
                            $sheet->setCellValue($col . $row, $header);
                            $sheet->getStyle($col . $row)->getFont()->setBold(true);
                            $sheet->getStyle($col . $row)->getFill()
                                ->setFillType(Fill::FILL_SOLID)
                                ->getStartColor()->setRGB('4472C4');
                            $sheet->getStyle($col . $row)->getFont()->getColor()->setRGB('FFFFFF');
                            $sheet->getStyle($col . $row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                            $col++;
                        }
                        $row++;
                        
                        // Add decoration costs data
                        foreach ($decoration_costs_by_campaign as $campaign_data) {
                            foreach ($campaign_data['tasks'] as $task) {
                                $sheet->setCellValue('A' . $row, $task['campaign'] ?? 'Fără campanie');
                                $sheet->setCellValue('B' . $row, $task['nume_client'] ?: $task['nume_firma'] ?: $task['client_nume']);
                                $sheet->setCellValue('C' . $row, $task['client_cui']);
                                $sheet->setCellValue('D' . $row, $task['location_name']);
                                $sheet->setCellValue('E' . $row, ucfirst($task['task_type']));
                                $sheet->setCellValue('F' . $row, $task['title']);
                                $sheet->setCellValue('G' . $row, number_format($task['production_cost'], 2, ',', '.') . ' RON');
                                $sheet->setCellValue('H' . $row, $task['completed_at'] ? date('d.m.Y', strtotime($task['completed_at'])) : '');
                                $sheet->setCellValue('I' . $row, $task['assigned_to_name']);
                                $row++;
                            }
                        }
                        
                        // Add decoration costs summary
                        $row++;
                        $sheet->setCellValue('F' . $row, 'Total Costuri Decorare:');
                        $sheet->setCellValue('G' . $row, number_format($total_decoration_costs, 2, ',', '.') . ' RON');
                        $sheet->getStyle('F' . $row . ':G' . $row)->getFont()->setBold(true);
                        $sheet->getStyle('F' . $row . ':G' . $row)->getFill()
                            ->setFillType(Fill::FILL_SOLID)
                            ->getStartColor()->setRGB('E7E6E6');
                    }
                    
                    // Add monthly decoration costs summary
                    if (!empty($decoration_costs_by_month)) {
                        $row += 3;
                        $sheet->setCellValue('A' . $row, 'COSTURI DECORARE PE LUNI');
                        $sheet->mergeCells('A' . $row . ':P' . $row);
                        $sheet->getStyle('A' . $row)->getFont()->setBold(true)->setSize(14);
                        $sheet->getStyle('A' . $row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                        $sheet->getStyle('A' . $row)->getFill()
                            ->setFillType(Fill::FILL_SOLID)
                            ->getStartColor()->setRGB('8E24AA');
                        $sheet->getStyle('A' . $row)->getFont()->getColor()->setRGB('FFFFFF');
                        $row++;
                        
                        // Monthly costs headers
                        $monthly_headers = [
                            'Luna', 'Număr Task-uri', 'Cost Total (RON)', 'Campanii'
                        ];
                        
                        $col = 'A';
                        foreach ($monthly_headers as $header) {
                            $sheet->setCellValue($col . $row, $header);
                            $sheet->getStyle($col . $row)->getFont()->setBold(true);
                            $sheet->getStyle($col . $row)->getFill()
                                ->setFillType(Fill::FILL_SOLID)
                                ->getStartColor()->setRGB('8E24AA');
                            $sheet->getStyle($col . $row)->getFont()->getColor()->setRGB('FFFFFF');
                            $sheet->getStyle($col . $row)->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                            $col++;
                        }
                        $row++;
                        
                        // Add monthly costs data
                        foreach ($decoration_costs_by_month as $month_data) {
                            $sheet->setCellValue('A' . $row, $month_data['month_name']);
                            $sheet->setCellValue('B' . $row, $month_data['tasks_count']);
                            $sheet->setCellValue('C' . $row, number_format($month_data['total_cost'], 2, ',', '.') . ' RON');
                            
                            // List campaigns for this month
                            $campaigns_list = [];
                            foreach ($month_data['campaigns'] as $campaign_data) {
                                $campaigns_list[] = $campaign_data['campaign'] . ' (' . number_format($campaign_data['cost'], 2, ',', '.') . ' RON)';
                            }
                            $sheet->setCellValue('D' . $row, implode(', ', $campaigns_list));
                            $row++;
                        }
                        
                        // Add monthly summary
                        $row++;
                        $sheet->setCellValue('A' . $row, 'TOTAL GENERAL:');
                        $sheet->setCellValue('B' . $row, array_sum(array_column($decoration_costs_by_month, 'tasks_count')));
                        $sheet->setCellValue('C' . $row, number_format($total_decoration_costs, 2, ',', '.') . ' RON');
                        $sheet->getStyle('A' . $row . ':C' . $row)->getFont()->setBold(true);
                        $sheet->getStyle('A' . $row . ':C' . $row)->getFill()
                            ->setFillType(Fill::FILL_SOLID)
                            ->getStartColor()->setRGB('FFE0B2');
                    }
                    
                    // Add note
                    $row += 2;
                    $sheet->setCellValue('A' . $row, 'Pentru Aston GREE avem PO 25ASTOGREM0006 care trebuie trecut pe factură');
                    
                    // Auto-size columns
                    foreach (range('A', 'P') as $col) {
                        $sheet->getColumnDimension($col)->setAutoSize(true);
                    }
                    
                    // Set headers for download
                    header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
                    header('Content-Disposition: attachment; filename="financial_backup_' . date('Y-m-d') . '.xlsx"');
                    header('Cache-Control: max-age=0');
                    
                    // Create a temporary file to write the Excel data
                    $tempFile = tempnam(sys_get_temp_dir(), 'excel_export_');
                    $writer = new Xlsx($spreadsheet);
                    $writer->save($tempFile);
                    
                    // Read and output the file content
                    readfile($tempFile);
                    
                    // Clean up
                    unlink($tempFile);
                    exit();
                    
                } else {
                    // Generate CSV (fallback)
                    header('Content-Type: text/csv; charset=utf-8');
                    header('Content-Disposition: attachment; filename="financial_backup_' . date('Y-m-d') . '.csv"');
                    
                    $output = fopen('php://output', 'w');
                    
                    // CSV Headers
                    fputcsv($output, [
                        'Type', 'ID', 'Invoice Number', 'Client Name', 'Amount', 'Issue Date', 
                        'Due Date', 'Status', 'Penalty Amount', 'Total with Penalties',
                        'Reservation Start', 'Reservation End', 'Location', 'Firma', 'Campaign',
                        'Task Type', 'Task Title', 'Assigned To'
                    ]);
                    
                    // Invoices
                    foreach ($invoices as $invoice) {
                        fputcsv($output, [
                            'Invoice',
                            $invoice['id'],
                            $invoice['invoice_number'],
                            $invoice['nume_client'] ?: $invoice['nume_firma'] ?: $invoice['client_nume'],
                            $invoice['amount'],
                            $invoice['issue_date'],
                            $invoice['due_date'],
                            $invoice['status'],
                            $invoice['penalty_amount'] ?? 0,
                            $invoice['total_with_penalties'] ?? $invoice['amount'],
                            $invoice['data_start'] ?? '',
                            $invoice['data_end'] ?? '',
                            $invoice['location_name'] ?? '',
                            $invoice['firma_nume'] ?? '',
                            $invoice['campaign'] ?? '',
                            '', // Task Type
                            '', // Task Title
                            ''  // Assigned To
                        ]);
                    }
                    
                    // Unbilled reservations
                    foreach ($unbilled_reservations as $reservation) {
                        fputcsv($output, [
                            'Unbilled Reservation',
                            $reservation['id'],
                            '',
                            $reservation['nume_client'] ?: $reservation['nume_firma'] ?: $reservation['client_nume'],
                            $reservation['suma'],
                            '',
                            '',
                            'Not Invoiced',
                            0,
                            $reservation['suma'],
                            $reservation['data_start'],
                            $reservation['data_end'],
                            $reservation['location_name'],
                            $reservation['firma_nume'],
                            $reservation['campaign'] ?? '',
                            '', // Task Type
                            '', // Task Title
                            ''  // Assigned To
                        ]);
                    }
                    
                    // Decoration costs
                    foreach ($decoration_costs_by_campaign as $campaign_data) {
                        foreach ($campaign_data['tasks'] as $task) {
                            fputcsv($output, [
                                'Decoration Cost',
                                $task['id'],
                                '',
                                $task['nume_client'] ?: $task['nume_firma'] ?: $task['client_nume'],
                                $task['production_cost'],
                                $task['completed_at'] ? date('Y-m-d', strtotime($task['completed_at'])) : '',
                                '',
                                'Completed',
                                0,
                                $task['production_cost'],
                                $task['data_start'] ?? '',
                                $task['data_end'] ?? '',
                                $task['location_name'],
                                $task['firma_nume'],
                                $task['campaign'] ?? 'Fără campanie',
                                $task['task_type'],
                                $task['title'],
                                $task['assigned_to_name']
                            ]);
                        }
                    }
                    
                    fclose($output);
                    exit();
                }
            } else {
                // Return JSON
                echo json_encode($backup_data);
            }
        } catch (Exception $e) {
            error_log("Error generating financial backup: " . $e->getMessage());
            error_log("Stack trace: " . $e->getTraceAsString());
            http_response_code(500);
            echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
        }
    } else {
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
    }
}
?>

