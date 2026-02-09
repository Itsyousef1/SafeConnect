<?php

namespace App\Http\Controllers;

use App\Models\Alert;
use App\Models\AlertHistory;
use App\Models\Agency;
use App\Models\News;
use Illuminate\Http\Request;
use App\Services\OpenAIClassifierService;

class AlertController extends Controller
{
    /**
     * POST /api/alerts/send
     */
    public function sendAlert(Request $request, OpenAIClassifierService $ai)
    {
        $user = $request->user();

if ($user->is_banned) {
    return response()->json([
        'success' => false,
        'message' => 'You are banned from sending alerts.'
    ], 403);
}
        $user = $request->user();

        $data = $request->validate([
            'description' => 'required|string',
            'latitude'    => 'required|numeric',
            'longitude'   => 'required|numeric',
            'address'     => 'nullable|string',
        ]);

        // 🤖 OpenAI Classification
        $aiResult = $ai->classify($data['description']);

        $type       = $aiResult['label'];       // expected: Fire / Medical / Police
        $confidence = $aiResult['confidence'];

        // Find agency (optional)
        $agency = Agency::where('type', $type)->first();

        // Create alert
        $alert = Alert::create([
            'user_id'             => $user->id,
            'agency_id'           => $agency?->id,
            'type'                => $type,
            'description'         => $data['description'],
            'latitude'            => $data['latitude'],
            'longitude'           => $data['longitude'],
            'address'             => $data['address'],
            'status'              => 'Sent',
            'category_confidence' => $confidence,
        ]);

        // History log
        AlertHistory::create([
            'alert_id' => $alert->id,
            'status'   => 'Sent',
            'note'     => "OpenAI classified alert as {$type}",
        ]);

        // News (optional)
        News::create([
            'title' => match ($type) {
                'Fire'    => '🔥 Fire Alert in Your Area',
                'Medical' => '🚑 Medical Emergency Reported',
                default   => '🚔 Police Alert Issued',
            },
            'message'  => $data['description'],
            'type'     => strtolower($type),
            'alert_id' => $alert->id,
        ]);

        return response()->json([
            'message' => 'Alert sent successfully',
            'ai'      => $aiResult,
            'alert'   => $alert,
        ], 201);
    }

    /**
     * GET /api/alerts/history
     * Used by your Flutter AlertHistoryPage
     */
   public function history(Request $request)
{
    $user = $request->user();

    $alerts = Alert::where('user_id', $user->id)
        // ✅ remove processing alerts
        ->where(function ($q) {
            $q->whereNull('status')
              ->orWhereNotIn('status', ['process', 'processing', 'pending']);
        })
        // ✅ optional: only active / valid alerts (if you have these columns)
        //->where('active', 1)
        //->where('is_false', 0)

        ->orderBy('created_at', 'desc')
        ->get();

    return response()->json($alerts, 200);
}

    /**
     * GET /api/alerts/{id}
     */
    public function show(Request $request, $id)
    {
        $user = $request->user();

        $alert = Alert::where('id', $id)
            ->where('user_id', $user->id)
            ->first();

        if (!$alert) {
            return response()->json([
                'message' => 'Alert not found'
            ], 404);
        }

        return response()->json($alert, 200);
    }

    /**
     * GET /api/alerts/active
     * (Depending on your statuses you can adjust this)
     */
    public function activeAlerts(Request $request)
    {
        $user = $request->user();

        $alerts = Alert::where('user_id', $user->id)
            ->whereIn('status', ['Sent', 'Active']) // adjust if you use different statuses
            ->orderBy('created_at', 'desc')
            ->get();

        return response()->json($alerts, 200);
    }

    /**
     * PUT /api/alerts/{id}/status
     * Example body: { "status": "Resolved", "note": "..." }
     */
    public function updateStatus(Request $request, $id)
    {
        $user = $request->user();

        $data = $request->validate([
            'status' => 'required|string',
            'note'   => 'nullable|string',
        ]);

        $alert = Alert::where('id', $id)
            ->where('user_id', $user->id)
           ->first();

        if (!$alert) {
            return response()->json([
                'message' => 'Alert not found'
            ], 404);
        }

        $alert->status = $data['status'];
        $alert->save();

        // Save history log
        AlertHistory::create([
            'alert_id' => $alert->id,
            'status'   => $data['status'],
            'note'     => $data['note'] ?? "Status updated by user",
        ]);

        return response()->json([
            'message' => 'Status updated successfully',
            'alert'   => $alert
        ], 200);
    }

    /**
     * POST /api/classify-test
     * Your route exists: Route::post('/classify-test', [AlertController::class, 'testClassification']);
     * Add this so it doesn't break.
     */
    public function testClassification(Request $request, OpenAIClassifierService $ai)
    {
        $data = $request->validate([
            'description' => 'required|string',
        ]);

        $aiResult = $ai->classify($data['description']);

        return response()->json([
            'input' => $data['description'],
            'classification' => $aiResult
        ], 200);
    }
}