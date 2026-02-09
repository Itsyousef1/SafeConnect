<?php

namespace App\Http\Controllers;

use App\Models\Alert;
use App\Models\Agency;
use App\Models\AlertHistory;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;
use Illuminate\Support\Facades\Schema;


class AgencyController extends Controller
{
    /**
     * Optional helper:
     * If your frontend still expects user.name and user.phone,
     * we add aliases from full_name and phone_number.
     */
    private function normalizeUserFields($alert)
    {
        if ($alert && $alert->user) {
            $alert->user->name = $alert->user->full_name ?? null;
            $alert->user->phone = $alert->user->phone_number ?? null;
        }
        return $alert;
    }

    private function normalizeAlertsCollection($alerts)
    {
        return collect($alerts)->map(function ($alert) {
            return $this->normalizeUserFields($alert);
        })->values();
    }

    /**
     * GET /agency/{agencyId}/alerts
     */
    public function alerts($agencyId, Request $request)
    {
        // If you want strict access control, uncomment:
        // $this->authorizeAgencyAccessSanctum($agencyId, $request);

        $query = Alert::where('agency_id', $agencyId)
            ->with([
                'user:id,full_name,phone_number,email',
                'agency:id,name,type,phone,email'
            ]);

        // Filters
        if ($request->filled('status')) {
            $query->where('status', $request->status);
        }

        if ($request->filled('type')) {
            $query->where('type', $request->type);
        }

        if ($request->filled('severity')) {
            $query->where('severity', $request->severity);
        }

        if ($request->filled('date_from')) {
            $query->whereDate('created_at', '>=', $request->date_from);
        }

        if ($request->filled('date_to')) {
            $query->whereDate('created_at', '<=', $request->date_to);
        }

        $alerts = $query->orderBy('created_at', 'desc')->paginate(20);

        $items = $this->normalizeAlertsCollection($alerts->items());

        return response()->json([
            'success' => true,
            'alerts' => $items,
            'meta' => [
                'total' => $alerts->total(),
                'per_page' => $alerts->perPage(),
                'current_page' => $alerts->currentPage(),
                'last_page' => $alerts->lastPage(),
            ]
        ]);
    }

    /**
     * GET /agency/alerts/{id}
     */
    public function alertDetails(Request $request, $id)
{
    $admin = $request->user();

    if (!$admin || $admin->role !== 'agency_admin') {
        return response()->json(["message" => "Forbidden"], 403);
    }

    $alert = Alert::with([
        'user:id,full_name,phone_number,email',
        'user.emergencyContacts' => function ($q) {
            $q->where('is_active', 1)->orderBy('priority');
        },
        'agency:id,name,type'
    ])
    ->where('agency_id', $admin->agency_id)   // ✅ Important security
    ->findOrFail($id);

    return response()->json([
        'success' => true,
        'alert' => $alert
    ]);
}

    /**
     * POST /agency/alerts/{id}/status
     */
    public function updateStatus(Request $request, $id)
    {
        $data = $request->validate([
            'status' => 'required|in:Sent,Active,Resolved',
            'note'   => 'nullable|string|max:500',
        ]);

        // Web user ID from sanctum-authenticated user
        $webUserId = $request->user()?->id;

        if (!$webUserId) {
            return response()->json([
                'success' => false,
                'message' => 'User authentication required'
            ], 401);
        }

        $alert = Alert::findOrFail($id);
        $oldStatus = $alert->status;

        $alert->status = $data['status'];
        $alert->save();

        AlertHistory::create([
            'alert_id'    => $alert->id,
            'status'      => $data['status'],
            'note'        => $data['note'] ?? "Status changed from {$oldStatus} to {$data['status']}",
            'web_user_id' => $webUserId,
        ]);

        Log::info('Alert status updated by agency', [
            'alert_id' => $alert->id,
            'old_status' => $oldStatus,
            'new_status' => $data['status'],
            'updated_by' => $webUserId,
        ]);

        $alert = $alert->fresh(['user', 'agency']);
        $this->normalizeUserFields($alert);

        return response()->json([
            'success' => true,
            'message' => 'Status updated successfully',
            'alert'   => $alert,
        ]);
    }

 

public function markFalseAlert(Request $request, $id)
{
    $admin = $request->user();

    if (!$admin || $admin->role !== 'agency_admin') {
        return response()->json(["message" => "Forbidden"], 403);
    }

    // Only allow agency admin to affect alerts in his agency
    $alert = Alert::with(['user', 'agency'])
        ->where('agency_id', $admin->agency_id)
        ->findOrFail($id);

    $mobileUser = $alert->user;
    if (!$mobileUser) {
        return response()->json(["message" => "Alert user not found"], 404);
    }

    // ✅ increment correct column name
    $mobileUser->false_alerts_count = (int)($mobileUser->false_alerts_count ?? 0) + 1;
    $mobileUser->save();

    // optional: set alert status to resolved
    $alert->status = 'resolved';
    $alert->save();

    // history log (optional)
    AlertHistory::create([
        'alert_id' => $alert->id,
        'status' => $alert->status,
        'note' => 'Marked as FALSE ALERT by agency admin. False count: ' . $mobileUser->false_alerts_count,
        'web_user_id' => $admin->id,
    ]);

    return response()->json([
        'success' => true,
        'message' => 'Marked as false alert. User false count updated.',
        'user' => [
            'id' => $mobileUser->id,
            'false_alerts_count' => $mobileUser->false_alerts_count,
        ],
        'alert' => $alert->fresh(['user', 'agency']),
    ]);
}

    /**
     * GET /agency/{agencyId}/statistics
     */
    



public function statistics($agencyId, Request $request)
{
    $user = $request->user();

    if ($user && $user->role === 'super_admin') {
        // allowed
    } elseif ($user && $user->role === 'agency_admin' && (int)$user->agency_id === (int)$agencyId) {
        // allowed
    } else {
        return response()->json(['success' => false, 'message' => 'Forbidden'], 403);
    }

    $agency = Agency::findOrFail($agencyId);

    // ---------- ALL TIME ----------
    $allQuery = Alert::where('agency_id', $agencyId);

    $totalAll    = (clone $allQuery)->count();
    $activeAll   = (clone $allQuery)->where('status', 'active')->count();
    $resolvedAll = (clone $allQuery)->where('status', 'resolved')->count();

    $avgAll = (clone $allQuery)
        ->where('status', 'resolved')
        ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) as avg_minutes')
        ->value('avg_minutes');

    // ---------- TODAY ----------
    $todayQuery = Alert::where('agency_id', $agencyId)
        ->whereDate('created_at', Carbon::today());

    $todayTotal    = (clone $todayQuery)->count();
    $todayActive   = (clone $todayQuery)->where('status', 'active')->count();
    $todayResolved = (clone $todayQuery)->where('status', 'resolved')->count();

    // Avg response for alerts RESOLVED today (updated today)
    $avgToday = Alert::where('agency_id', $agencyId)
        ->where('status', 'resolved')
        ->whereDate('updated_at', Carbon::today())
        ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) as avg_minutes')
        ->value('avg_minutes');

    return response()->json([
        'success' => true,
        'agency' => [
            'id' => $agency->id,
            'name' => $agency->name,
            'type' => $agency->type,
        ],

        // ✅ All time
        'total_alerts' => $totalAll,
        'active_alerts' => $activeAll,
        'resolved_alerts' => $resolvedAll,
        'avg_response_minutes_all' => round($avgAll ?? 0, 2),

        // ✅ Today (REAL today)
        'today_total' => $todayTotal,
        'today_active' => $todayActive,
        'today_resolved' => $todayResolved,
        'avg_response_minutes_today' => round($avgToday ?? 0, 2),
    ]);
}
    /**
     * GET /agency/profile
     */
    public function profile(Request $request)
    {
        // Assumes web users are authenticated via sanctum
        $agencyId = $request->user()?->agency_id;

        if (!$agencyId) {
            return response()->json([
                'success' => false,
                'message' => 'User is not associated with any agency'
            ], 404);
        }

        $agency = Agency::findOrFail($agencyId);

        $todayAlerts = Alert::where('agency_id', $agencyId)
            ->whereDate('created_at', Carbon::today())
            ->count();

        $todayActive = Alert::where('agency_id', $agencyId)
            ->where('status', 'active')
            ->whereDate('created_at', Carbon::today())
            ->count();

        $todayResolved = Alert::where('agency_id', $agencyId)
            ->where('status', 'resolved')
            ->whereDate('created_at', Carbon::today())
            ->count();

        return response()->json([
            'success' => true,
            'agency' => [
                'id' => $agency->id,
                'name' => $agency->name,
                'type' => $agency->type,
                'phone' => $agency->phone,
                'email' => $agency->email,
                'address' => $agency->address,
                'description' => $agency->description,
                'created_at' => $agency->created_at,
            ],
            'today_stats' => [
                'total' => $todayAlerts,
                'active' => $todayActive,
                'resolved' => $todayResolved,
            ],
            'overall_stats' => [
                'total_alerts' => Alert::where('agency_id', $agencyId)->count(),
                'active_alerts' => Alert::where('agency_id', $agencyId)->where('status', 'active')->count(),
                'resolved_alerts' => Alert::where('agency_id', $agencyId)->where('status', 'resolved')->count(),
            ]
        ]);
    }

    /**
     * GET /agency/{agencyId}/dashboard
     */
    public function dashboard($agencyId)
    {
        $agency = Agency::findOrFail($agencyId);

        $activeAlerts = Alert::where('agency_id', $agencyId)
            ->where('status', 'active')
            ->count();

        $highSeverityAlerts = Alert::where('agency_id', $agencyId)
            ->where('status', 'active')
            ->where('severity', '>=', 4)
            ->count();

        $recentAlerts = Alert::where('agency_id', $agencyId)
            ->with(['user:id,full_name'])
            ->orderBy('created_at', 'desc')
            ->limit(10)
            ->get();

        $recentAlerts = $recentAlerts->map(function ($alert) {
            if ($alert->user) {
                $alert->user->name = $alert->user->full_name ?? null;
            }
            return $alert;
        });

        $alertsByType = Alert::where('agency_id', $agencyId)
            ->where('status', 'active')
            ->selectRaw('type, count(*) as count')
            ->groupBy('type')
            ->get();

        $todayResponse = Alert::where('agency_id', $agencyId)
            ->where('status', 'resolved')
            ->whereDate('updated_at', Carbon::today())
            ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) as avg_minutes')
            ->first();

        return response()->json([
            'success' => true,
            'agency' => [
                'id' => $agency->id,
                'name' => $agency->name,
                'type' => $agency->type,
            ],
            'dashboard' => [
                'active_alerts' => $activeAlerts,
                'high_severity_alerts' => $highSeverityAlerts,
                'avg_response_today' => round($todayResponse->avg_minutes ?? 0, 2),
                'alerts_by_type' => $alertsByType,
            ],
            'recent_alerts' => $recentAlerts,
            'timestamp' => Carbon::now()->toDateTimeString(),
        ]);
    }

    /**
     * PUT /agency/alerts/{id}/assign-personnel
     */
    public function assignPersonnel(Request $request, $id)
    {
        $request->validate([
            'personnel_name' => 'required|string|max:100',
            'personnel_id' => 'nullable|string|max:50',
            'estimated_resolution_time' => 'nullable|date_format:Y-m-d H:i:s',
            'note' => 'nullable|string|max:500',
        ]);

        $alert = Alert::findOrFail($id);

        $alert->update([
            'assigned_personnel' => $request->personnel_name,
            'assigned_personnel_id' => $request->personnel_id,
            'estimated_resolution' => $request->estimated_resolution_time,
        ]);

        AlertHistory::create([
            'alert_id' => $alert->id,
            'status' => $alert->status,
            'note' => "Assigned to personnel: {$request->personnel_name}"
                . ($request->personnel_id ? " (ID: {$request->personnel_id})" : "")
                . ($request->estimated_resolution_time ? ". Estimated resolution: {$request->estimated_resolution_time}" : "")
                . ($request->note ? ". Note: {$request->note}" : ""),
            'web_user_id' => $request->user()?->id,
        ]);

        $alert = $alert->fresh(['user', 'agency']);
        $this->normalizeUserFields($alert);

        return response()->json([
            'success' => true,
            'message' => 'Personnel assigned successfully',
            'alert' => $alert,
        ]);
    }

    /**
     * GET /agency/{agencyId}/alerts/summary
     */
    public function alertsSummary($agencyId)
    {
        $summary = Alert::where('agency_id', $agencyId)
            ->selectRaw('
                COUNT(*) as total,
                SUM(CASE WHEN status = "active" THEN 1 ELSE 0 END) as active,
                SUM(CASE WHEN status = "resolved" THEN 1 ELSE 0 END) as resolved,
                AVG(severity) as avg_severity,
                AVG(category_confidence) as avg_confidence
            ')
            ->first();

        return response()->json([
            'success' => true,
            'summary' => $summary,
        ]);
    }

    /**
     * Severity label helper
     */
    private function getSeverityLevel($severity)
    {
        $levels = [
            1 => 'Low',
            2 => 'Low',
            3 => 'Medium',
            4 => 'High',
            5 => 'Critical',
        ];

        return $levels[$severity] ?? 'Unknown';
    }

    /**
     * OPTIONAL: Sanctum-safe access control (instead of auth('web'))
     * Use this if you want agency admin cannot open other agencies.
     */
    private function authorizeAgencyAccessSanctum(int $agencyId, Request $request)
    {
        $user = $request->user();

        if (!$user) {
            abort(401, 'Unauthenticated');
        }

        // If you have roles:
        if (property_exists($user, 'role') && $user->role === 'super_admin') {
            return;
        }

        // Agency admin must match agency_id
        if (property_exists($user, 'role') && $user->role === 'agency_admin' && $user->agency_id == $agencyId) {
            return;
        }

        // If you don't have role column, at least check agency match:
        if (isset($user->agency_id) && $user->agency_id == $agencyId) {
            return;
        }

        abort(403, 'Forbidden');
    }
}