<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Alert;
use App\Models\WebUser;
use App\Models\Agency;
use App\Helpers\DateFilter;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\StreamedResponse;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use App\Models\AlertHistory;


class AdminController extends Controller
{
    public function allAlerts(Request $request)
{
    $query = Alert::with(['user:id,full_name,phone_number', 'agency:id,name,type']);

    // ✅ filters
    if ($request->filled('status')) {
        $query->where('status', $request->status);
    }
    if ($request->filled('type')) {
        $query->where('type', $request->type);
    }

    $alerts = $query->orderBy('created_at', 'desc')->paginate(20);

    return response()->json([
        'success' => true,
        'alerts' => $alerts->items(),
        'meta' => [
            'total' => $alerts->total(),
            'per_page' => $alerts->perPage(),
            'current_page' => $alerts->currentPage(),
            'last_page' => $alerts->lastPage(),
        ]
    ]);
}

private function ensureSuperAdmin(Request $request)
{
    $user = $request->user();

    if (!$user || $user->role !== 'super_admin') {
        abort(403, 'Forbidden');
    }

    return $user;
}

   public function alertDetails(Request $request, $id)
{
    $user = $request->user();

    if (!$user || $user->role !== 'super_admin') {
        return response()->json(["message" => "Forbidden"], 403);
    }

    $alert = Alert::with([
        'user:id,full_name,phone_number,email',
        'user.emergencyContacts' => function ($q) {
            $q->where('is_active', 1)->orderBy('priority');
        },
        'agency:id,name,type'
    ])->findOrFail($id);

    return response()->json([
        'success' => true,
        'alert' => $alert
    ]);
}
   public function statsPerAgency(Request $request)
{
    $user = $request->user();
    abort_if($user->role !== 'super_admin', 403);

    $agencies = Agency::withCount([
        'alerts as alerts_count' => function ($query) use ($request) {
            DateFilter::apply($query, $request);
        }
    ])->get();

    return response()->json($agencies);
}


public function overviewStatistics(Request $request)
{
    $user = $request->user();
    abort_if(!$user || $user->role !== 'super_admin', 403);

    // ---------- ALL TIME ----------
    $allQuery = Alert::query();

    // Optional DateFilter (safe)
    if (class_exists(\App\Helpers\DateFilter::class)) {
        \App\Helpers\DateFilter::apply($allQuery, $request);
    }

    $totalAll    = (clone $allQuery)->count();
    $activeAll   = (clone $allQuery)->where('status', 'active')->count();
    $resolvedAll = (clone $allQuery)->where('status', 'resolved')->count();

    $avgAll = (clone $allQuery)
        ->where('status', 'resolved')
        ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) as avg_minutes')
        ->value('avg_minutes');

    // ---------- TODAY (Created Today counts) ----------
    $todayQuery = Alert::query()->whereDate('created_at', Carbon::today());

    $todayTotal    = (clone $todayQuery)->count();
    $todayActive   = (clone $todayQuery)->where('status', 'active')->count();
    $todayResolved = (clone $todayQuery)->where('status', 'resolved')->count();

    // ---------- AVG for alerts RESOLVED today (Updated Today) ----------
    // (This includes alerts created earlier but resolved today)
    $avgResolvedToday = Alert::where('status', 'resolved')
        ->whereDate('updated_at', Carbon::today())
        ->selectRaw('AVG(TIMESTAMPDIFF(MINUTE, created_at, updated_at)) as avg_minutes')
        ->value('avg_minutes');

    return response()->json([
        'success' => true,

        // All time
        'total_alerts' => $totalAll,
        'active_alerts' => $activeAll,
        'resolved_alerts' => $resolvedAll,
        'avg_response_minutes_all' => $avgAll !== null ? round($avgAll, 2) : null,

        // Today counts (created today)
        'today_total' => $todayTotal,
        'today_active' => $todayActive,
        'today_resolved' => $todayResolved,

        // Avg response of resolved today (updated today)
        'avg_response_minutes_resolved_today' =>
            $avgResolvedToday !== null ? round($avgResolvedToday, 2) : null,
    ]);
}
    public function dashboard(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'super_admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return response()->json([
            'alerts' => Alert::latest()->limit(10)->get(),
            'stats' => [
                'total' => Alert::count(),
                'active' => Alert::where('status', '!=', 'resolved')->count(),
            ],
        ]);
    }




public function userManagement(Request $request)
{
    $admin = $request->user();
    if (!$admin || $admin->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $users = WebUser::where('role', 'agency_admin')
        ->with('agency:id,name')   // ✅ IMPORTANT
        ->orderBy('id', 'desc')
        ->get();

    return response()->json($users);
}


public function agencyManagement(Request $request)
{
    $user = $request->user();

    if (!$user || $user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    return Agency::orderBy('created_at', 'desc')->get();
}

    public function assignAlert(Request $request, $id)
    {
        $user = $request->user();

        if ($user->role !== 'super_admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $request->validate([
            'agency_id' => 'required|exists:agencies,id',
        ]);

        $alert = Alert::findOrFail($id);
        $alert->update(['agency_id' => $request->agency_id]);

        return response()->json([
            'message' => 'Alert assigned successfully',
            'alert' => $alert,
        ]);
    }
    public function updateStatus(Request $request, $id)
{
    $request->validate([
        'status' => 'required|string',
        'is_false_alert' => 'nullable|boolean'
    ]);

    $alert = Alert::with('user')->findOrFail($id);

    $alert->status = $request->status;
    $alert->save();

    // ✅ If this alert is marked as false alert
    if ($request->boolean('is_false_alert') == true) {

        $user = $alert->user;

        // increase false alerts count
        $user->false_alerts_count += 1;

        // auto ban if >= 3
        if ($user->false_alerts_count >= 3) {
            $user->is_banned = 1;
        }

        $user->save();
    }

    return response()->json([
        'success' => true,
        'message' => 'Alert status updated successfully',
        'alert' => $alert,
        'user' => $alert->user
    ]);
}
   

public function alertsTimeline(Request $request)
{
    $user = $request->user();

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $range = $request->query('range', 'month');

    $startDate = match ($range) {
        'day'   => Carbon::now()->subDay(),
        'week'  => Carbon::now()->subWeek(),
        default => Carbon::now()->subMonth(),
    };

    $data = Alert::where('created_at', '>=', $startDate)
        ->selectRaw('DATE(created_at) as date, COUNT(*) as total')
        ->groupBy('date')
        ->orderBy('date')
        ->get();

    return response()->json($data);
}

public function agencyTimeline(Request $request, $agencyId)
{
    $user = $request->user();

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $range = $request->query('range', 'month');

    $startDate = match ($range) {
        'day'   => Carbon::now()->subDay(),
        'week'  => Carbon::now()->subWeek(),
        default => Carbon::now()->subMonth(),
    };

    $data = Alert::where('agency_id', $agencyId)
        ->where('created_at', '>=', $startDate)
        ->selectRaw('DATE(created_at) as date, COUNT(*) as total')
        ->groupBy('date')
        ->orderBy('date')
        ->get();

    return response()->json($data);
}
public function agencyOverview(Request $request, $agencyId)
{
    $user = $request->user();

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $total = Alert::where('agency_id', $agencyId)->count();
    $active = Alert::where('agency_id', $agencyId)
        ->where('status', 'active')
        ->count();

    $resolved = Alert::where('agency_id', $agencyId)
        ->where('status', 'resolved')
        ->count();

    return response()->json([
        'total' => $total,
        'active' => $active,
        'resolved' => $resolved,
        'resolution_rate' =>
            $total > 0 ? round(($resolved / $total) * 100, 2) : 0,
    ]);
}

public function exportAgencyStatistics(Request $request, $agencyId)
{
    $user = $request->user();

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $agency = Agency::findOrFail($agencyId);

    $alerts = Alert::where('agency_id', $agencyId)
        ->orderBy('created_at', 'desc')
        ->get();

    $response = new StreamedResponse(function () use ($alerts) {
        $handle = fopen('php://output', 'w');

        // CSV headers
        fputcsv($handle, [
            'Alert ID',
            'Type',
            'Status',
            'Severity',
            'Confidence',
            'Created At',
        ]);

        foreach ($alerts as $alert) {
            fputcsv($handle, [
                $alert->id,
                $alert->type,
                $alert->status,
                $alert->severity,
                $alert->category_confidence,
                $alert->created_at,
            ]);
        }

        fclose($handle);
    });

    $filename = "agency_{$agency->id}_alerts.csv";

    $response->headers->set('Content-Type', 'text/csv');
    $response->headers->set(
        'Content-Disposition',
        "attachment; filename={$filename}"
    );

    return $response;
}
public function agencyDetails(Request $request, $agencyId)
{
    $user = $request->user();

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $agency = Agency::with([
        'webUsers:id,full_name,email,role,agency_id'
    ])->findOrFail($agencyId);

    return response()->json([
        'agency' => $agency,
        'users' => $agency->webUsers,
        'stats' => [
            'total_alerts' => Alert::where('agency_id', $agencyId)->count(),
            'active_alerts' => Alert::where('agency_id', $agencyId)
                ->where('status', '!=', 'resolved')
                ->count(),
            'resolved_alerts' => Alert::where('agency_id', $agencyId)
                ->where('status', 'resolved')
                ->count(),
        ],
    ]);
}


public function markFalse(Request $request, $id)
{
    $admin = $request->user();

    if (!$admin || $admin->role !== 'super_admin') {
        return response()->json(["message" => "Forbidden"], 403);
    }

    $alert = Alert::with(['user', 'agency'])->findOrFail($id);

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
        'note' => 'Marked as FALSE ALERT by super admin. False count: ' . $mobileUser->false_alerts_count,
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


public function createAgencyAdmin(Request $request)
{
    $authUser = $request->user();

    if (!$authUser || $authUser->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $data = $request->validate([
        'full_name' => 'required|string|max:255',
        'email'     => 'required|email|unique:web_users,email',
        'password'  => 'required|string|min:6',
        'agency_id' => 'required|exists:agencies,id',
    ]);

    $admin = WebUser::create([
        'full_name' => $data['full_name'],
        'email'     => $data['email'],
        'password'  => Hash::make($data['password']),
        'agency_id' => $data['agency_id'],
        'role'      => 'agency_admin',
    ]);

    return response()->json([
        'message' => 'Agency admin created successfully',
        'admin' => $admin,
    ], 201);
}
public function updateAgencyAdmin(Request $request, $id)
{
    $authUser = $request->user();

    if (!$authUser || $authUser->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $admin = WebUser::where('role', 'agency_admin')->findOrFail($id);

    $data = $request->validate([
        'full_name' => 'required|string|max:255',
        'email'     => 'required|email|unique:web_users,email,' . $admin->id,
        'password'  => 'nullable|string|min:6',
        'agency_id' => 'required|exists:agencies,id',
    ]);

    $admin->full_name = $data['full_name'];
    $admin->email = $data['email'];
    $admin->agency_id = $data['agency_id'];

    if (!empty($data['password'])) {
        $admin->password = Hash::make($data['password']);
    }

    $admin->save();

    return response()->json($admin);
}

public function deleteAgencyAdmin(Request $request, $id)
{
    $authUser = $request->user();

    if (!$authUser || $authUser->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    WebUser::where('role', 'agency_admin')->findOrFail($id)->delete();

    return response()->json(['success' => true]);
}

public function updateAgency(Request $request, $id)
{
    $user = $request->user();

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $data = $request->validate([
        'name'  => 'required|string|max:255',
        'type'  => 'required|string|max:100',
        'email' => 'nullable|email',
        'phone' => 'nullable|string|max:30',
    ]);

    $agency = Agency::findOrFail($id);
    $agency->update($data);

    return response()->json([
        'message' => 'Agency updated successfully',
        'agency'  => $agency
    ]);
}
public function deleteAgency(Request $request, $agencyId)
{
    $user = $request->user();

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $agency = Agency::findOrFail($agencyId);

    // ❌ Block deletion if agency has data
    if ($agency->alerts()->count() > 0) {
        return response()->json([
            'message' => 'Cannot delete agency with alerts'
        ], 422);
    }

    if ($agency->webUsers()->count() > 0) {
        return response()->json([
            'message' => 'Cannot delete agency with users'
        ], 422);
    }

    $agency->delete();

    return response()->json([
        'message' => 'Agency deleted successfully'
    ]);
}
public function createAgency(Request $request)
{
    if ($request->user()->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $data = $request->validate([
        'name' => 'required|string',
        'type' => 'required|string',
        'email' => 'required|email',
        'phone' => 'nullable|string',
    ]);

    $agency = Agency::create($data);

    return response()->json($agency, 201);
}



public function mobileUsers(Request $request)
{
    $user = $request->user();
    

    if ($user->role !== 'super_admin') {
        return response()->json(['message' => 'Forbidden'], 403);
    }

    $users = User::withCount('alerts')
        ->orderBy('created_at', 'desc')
        ->get([
            'id',
            'name',
            'email',
            'phone',
            'created_at'
        ]);

    return response()->json($users);
}

public function mobileUserDetails(Request $request, $id)
{
    $this->ensureSuperAdmin($request);

    $user = User::withCount('alerts')
        ->with([
            'emergencyContacts' => function ($q) {
                $q->where('is_active', 1)->orderBy('priority');
            }
        ])
        ->where('id', $id)
        ->first();

    if (!$user) {
        return response()->json(['message' => 'User not found'], 404);
    }

    return response()->json([
        'id' => $user->id,
        'full_name' => $user->full_name,
        'email' => $user->email,
        'phone_number' => $user->phone_number,
        'alerts_count' => $user->alerts_count,
        'selfie_url' => $user->selfie_url,
        'created_at' => optional($user->created_at)->toDateString(),
        'is_banned' => $user->is_banned,

        // ✅ NEW: send array from emergency_contacts table
        'emergency_contacts' => $user->emergencyContacts->map(function ($c) {
            return [
                'id' => $c->id,
                'priority' => $c->priority,
                'name' => $c->name,
                'phone' => $c->phone,
                'relationship' => $c->relationship,
                'is_active' => $c->is_active,
            ];
        })->values(),
    ]);
}
  public function banMobileUser(Request $request, $id)
{
    $this->ensureSuperAdmin($request);

    $user = User::findOrFail($id);
    $user->is_banned = !$user->is_banned;
    $user->save();

    return response()->json([
        'success' => true,
        'banned' => $user->is_banned
    ]);
}

   public function deleteMobileUser(Request $request, $id)
{
    $this->ensureSuperAdmin($request);

    User::where('id', $id)->delete();
    return response()->json(['success' => true]);
}
}