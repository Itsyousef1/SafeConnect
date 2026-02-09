<?php

namespace App\Services;

use App\Models\DangerZone;
use Illuminate\Support\Facades\DB;

class DangerZoneService
{
    /**
     * Build zones by grouping alerts in grid cells.
     * This is simple + stable (no heavy clustering libs needed).
     *
     * Assumptions:
     * - alerts table has latitude, longitude, status columns
     * - "processing" alerts should be excluded
     */
    public function rebuildFromAlerts(): array
    {
        // ✅ CHANGE THESE if your table/columns differ:
        $alertsTable = 'alerts';
        $latCol = 'latitude';
        $lngCol = 'longitude';
        $statusCol = 'status';

        // 1) Load alerts that have coordinates and are NOT processing
        $alerts = DB::table($alertsTable)
            ->select($latCol . ' as lat', $lngCol . ' as lng', $statusCol . ' as status')
            ->whereNotNull($latCol)
            ->whereNotNull($lngCol)
            ->where(function ($q) use ($statusCol) {
                $q->whereNull($statusCol)
                  ->orWhereNotIn($statusCol, ['processing']);
            })
            ->get();

        // If no alerts, zones should be empty
        if ($alerts->count() === 0) {
            DangerZone::query()->delete();
            return ['created' => 0, 'message' => 'No alerts found. Zones cleared.'];
        }

        /**
         * 2) Group into grid cells
         * cellSizeDeg: ~0.0027 deg ~= 300m (approx, depends on latitude)
         * You can tune this value.
         */
        $cellSizeDeg = 0.0027;

        $cells = [];
        foreach ($alerts as $a) {
            $keyLat = (int) floor($a->lat / $cellSizeDeg);
            $keyLng = (int) floor($a->lng / $cellSizeDeg);
            $key = $keyLat . ':' . $keyLng;

            if (!isset($cells[$key])) $cells[$key] = [];
            $cells[$key][] = $a;
        }

        // 3) Rebuild DB zones
        DangerZone::query()->delete();

        $created = 0;

        foreach ($cells as $key => $items) {
            $count = count($items);

            // You can require minimum alerts per zone (ex: >=2)
            if ($count < 2) continue;

            $avgLat = array_sum(array_map(fn($x) => $x->lat, $items)) / $count;
            $avgLng = array_sum(array_map(fn($x) => $x->lng, $items)) / $count;

            // danger_score: simple rule based on count (scale as you like)
            // Example: 2 alerts => 0.3, 5 alerts => 0.6, 10+ => 1.0
            $score = min(1.0, 0.2 + ($count * 0.08));

            // radius: increase with count (optional)
            $radius = min(800, 250 + ($count * 30)); // meters

            DangerZone::create([
                'latitude' => $avgLat,
                'longitude' => $avgLng,
                'radius_meters' => (int) $radius,
                'danger_score' => $score,
                'alerts_count' => $count,
            ]);

            $created++;
        }

        return ['created' => $created, 'message' => 'Zones rebuilt successfully'];
    }
}