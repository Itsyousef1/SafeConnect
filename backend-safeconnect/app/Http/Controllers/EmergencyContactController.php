<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\EmergencyContact;

class EmergencyContactController extends Controller
{
    // GET /api/emergency-contacts
    public function index(Request $request)
    {
        $user = $request->user();

        $contacts = $user->emergencyContacts()
            ->where('is_active', true)
            ->get(['id','name','phone','relationship','priority','is_active']);

        return response()->json([
            'success' => true,
            'contacts' => $contacts,
        ]);
    }

    // PUT /api/emergency-contacts
    // Body:
    // {
    //   "contacts": [
    //     {"priority":1,"phone":"...","name":"...","relationship":"..."},
    //     {"priority":2,"phone":"..."},
    //     {"priority":3,"phone":"..."}
    //   ]
    // }
    public function upsertAll(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'contacts' => 'required|array|max:3',
            'contacts.*.priority' => 'required|integer|in:1,2,3',
            'contacts.*.phone' => 'required|string|max:30',
            'contacts.*.name' => 'nullable|string|max:100',
            'contacts.*.relationship' => 'nullable|string|max:100',
            'contacts.*.is_active' => 'nullable|boolean',
        ]);

        // priorities unique
        $priorities = array_map(fn($c) => $c['priority'], $data['contacts']);
        if (count($priorities) !== count(array_unique($priorities))) {
            return response()->json([
                'success' => false,
                'message' => 'Priority must be unique (1,2,3).',
            ], 422);
        }

        // phones unique
        $phones = array_map(fn($c) => $c['phone'], $data['contacts']);
        if (count($phones) !== count(array_unique($phones))) {
            return response()->json([
                'success' => false,
                'message' => 'Phone numbers must be unique.',
            ], 422);
        }

        // Deactivate all old contacts (simple safe approach)
        EmergencyContact::where('user_id', $user->id)->update(['is_active' => false]);

        // Upsert by priority
        foreach ($data['contacts'] as $c) {
            EmergencyContact::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'priority' => $c['priority'],
                ],
                [
                    'phone' => $c['phone'],
                    'name' => $c['name'] ?? null,
                    'relationship' => $c['relationship'] ?? null,
                    'is_active' => $c['is_active'] ?? true,
                ]
            );
        }

        $contacts = $user->emergencyContacts()
            ->where('is_active', true)
            ->get(['id','name','phone','relationship','priority','is_active']);

        return response()->json([
            'success' => true,
            'message' => 'Emergency contacts saved.',
            'contacts' => $contacts,
        ]);
    }
}