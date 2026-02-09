<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\CommunityAlert;

class CommunityAlertController extends Controller
{
    // GET /api/community/alerts
    public function index(Request $request)
    {
        return CommunityAlert::with('user')
            ->orderBy('created_at', 'desc')
            ->get();
    }

    // POST /api/community/alerts
    public function store(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'category' => 'required|string|max:255',
            'title' => 'required|string|max:255',
            'location' => 'nullable|string|max:255',
            'description' => 'required|string',
        ]);

        $data['user_id'] = $user->id;

        $alert = CommunityAlert::create($data);

        return response()->json([
            'message' => 'Community alert created successfully',
            'alert' => $alert,
        ], 201);
    }
}
