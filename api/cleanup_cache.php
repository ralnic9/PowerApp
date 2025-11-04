<?php
/**
 * Script pentru curățarea cache-ului aplicației
 * Rulează periodic pentru a curăța cache-ul expirat
 */

echo "🧹 Curățarea cache-ului Focus Media...\n\n";

// Include auth cache functions
require_once 'includes/auth_cache.php';

$cache_dir = sys_get_temp_dir() . '/focus_media_cache/';
$auth_cache_dir = sys_get_temp_dir() . '/focus_media_auth/';

$total_cleaned = 0;
$total_size_freed = 0;

// Clean locations cache
if (is_dir($cache_dir)) {
    $files = glob($cache_dir . '*.json');
    foreach ($files as $file) {
        $size = filesize($file);
        if (unlink($file)) {
            $total_cleaned++;
            $total_size_freed += $size;
        }
    }
    echo "✅ Curățat cache locații: " . count($files) . " fișiere\n";
}

// Clean auth cache using the AuthCache class
$auth_cache = AuthCache::getInstance();
$auth_cleaned = $auth_cache->cleanup();
echo "✅ Curățat cache autentificare: $auth_cleaned intrări expirate\n";

// Clean general temp files
$temp_files = glob(sys_get_temp_dir() . '/focus_media_*.json');
foreach ($temp_files as $file) {
    $size = filesize($file);
    if (unlink($file)) {
        $total_cleaned++;
        $total_size_freed += $size;
    }
}

echo "✅ Curățat fișiere temporare: " . count($temp_files) . " fișiere\n";

echo "\n📊 Rezultate curățare:\n";
echo "   - Total fișiere șterse: $total_cleaned\n";
echo "   - Spațiu eliberat: " . round($total_size_freed / 1024, 2) . " KB\n";
echo "\n🎉 Curățarea s-a finalizat cu succes!\n";
?>
