<?php
/**
 * Script pentru curățarea forțată a cache-ului
 * Rulează când vrei să cureți complet cache-ul
 */

echo "🧹 Forțarea curățării complete a cache-ului...\n\n";

// Include cache sync functions
require_once 'includes/cache_sync.php';

$cache_sync = CacheSync::getInstance();

// Invalidate toate tipurile de cache
$types = ['locations', 'clients', 'reservations', 'invoices', 'dashboard', 'users'];
$total_invalidated = 0;

foreach ($types as $type) {
    $invalidated = $cache_sync->invalidateCache($type);
    $total_invalidated += $invalidated;
    echo "✅ Cache $type: $invalidated fișiere invalidate\n";
}

// Clean up sync timestamps
$cleaned = $cache_sync->cleanup();
echo "✅ Sync timestamps: $cleaned intrări curățate\n";

// Delete all cache files manually
$cache_dir = sys_get_temp_dir() . '/focus_media_cache/';
if (is_dir($cache_dir)) {
    $files = glob($cache_dir . '*.json');
    foreach ($files as $file) {
        unlink($file);
    }
    echo "✅ Manual cleanup: " . count($files) . " fișiere șterse\n";
}

echo "\n🎉 Cache complet curățat!\n";
echo "📊 Total: $total_invalidated fișiere invalidate\n";
echo "\n💡 Recomandare: Refresh aplicația în toate browserele\n";
?>
