<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\DangerZone;
use App\Models\Alert;
use Illuminate\Support\Facades\DB;

class DangerZoneController extends Controller
{
    // Mobile app calls this
    public function index(Request $request)
    {
        // optional bounds filter to reduce payload
        // /danger-zones?minLat=..&maxLat=..&minLon=..&maxLon=..
        $q = DangerZone::query();

        if ($request->has(['minLat','maxLat','minLon','maxLon'])) {
            $q->whereBetween('latitude', [$request->minLat, $request->maxLat])
              ->whereBetween('longitude', [$request->minLon, $request->maxLon]);
        }

        return response()->json([
            'success' => true,
            'zones' => $q->orderByDesc('danger_score')->get()
        ]);
    }

    // Super admin triggers this to rebuild DB table
    public function rebuild(Request $request)
{
    $radiusMeters = (int) ($request->input('radius_meters', 250));
    $minAlertsInCluster = (int) ($request->input('min_alerts', 2));
    $days = (int) ($request->input('days', 30));

    $alerts = Alert::query()
        ->whereNotNull('latitude')
        ->whereNotNull('longitude')
        ->where('created_at', '>=', now()->subDays($days))
        ->where(function ($q) {
            $q->whereNull('status')->orWhereNotIn('status', ['processing', 'process', 'pending']);
        })
        ->get(['id', 'latitude', 'longitude', 'type']);

    if ($alerts->count() === 0) {
        DangerZone::query()->delete(); // ✅ instead of truncate
        return response()->json([
            'success' => true,
            'message' => 'No alerts found. danger_zones cleared.',
            'zones_created' => 0
        ]);
    }

    $zones = [];
    foreach ($alerts as $a) {
        $key = $this->gridKey($a->latitude, $a->longitude, $radiusMeters);

        if (!isset($zones[$key])) {
            $zones[$key] = [
                'lat_sum' => 0,
                'lon_sum' => 0,
                'count' => 0,
                'score' => 0,
            ];
        }

        $zones[$key]['lat_sum'] += (float) $a->latitude;
        $zones[$key]['lon_sum'] += (float) $a->longitude;
        $zones[$key]['count'] += 1;
        $zones[$key]['score'] += $this->alertWeight($a->type);
    }

    DB::transaction(function () use ($zones, $minAlertsInCluster, $radiusMeters) {
        DangerZone::query()->delete(); // ✅ safe inside transaction

        foreach ($zones as $z) {
            if ($z['count'] < $minAlertsInCluster) continue;

            DangerZone::create([
                'latitude' => $z['lat_sum'] / $z['count'],
                'longitude' => $z['lon_sum'] / $z['count'],
                'radius_meters' => $radiusMeters,
                'danger_score' => (int) $z['score'], // you can clamp if you want
            ]);
        }
    });

    return response()->json([
        'success' => true,
        'message' => 'Danger zones rebuilt successfully.',
        'zones_created' => DangerZone::count()
    ]);
}

    private function alertWeight($type): int
    {
        $t = strtolower((string)$type);
        return match ($t) {
            'killing' => 30,
            'robbery' => 20,
            'assault' => 15,
            default => 10,
        };
    }

    private function gridKey(float $lat, float $lon, int $radiusMeters): string
    {
        // Rough conversion: 1 degree lat ~ 111,000 meters
        $cell = $radiusMeters / 111000.0;
        $latKey = floor($lat / $cell);
        $lonKey = floor($lon / $cell);
        return $latKey . ':' . $lonKey;
    }
}