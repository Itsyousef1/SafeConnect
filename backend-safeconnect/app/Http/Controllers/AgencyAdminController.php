<?php

namespace App\Http\Controllers;

use App\Models\WebUser;
use App\Models\Agency;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AgencyAdminController extends Controller
{
    // List agency admins
    public function index()
    {
        return WebUser::with('agency')
            ->where('role', 'agency_admin')
            ->get();
    }

    // Create agency admin
    public function store(Request $request)
    {
        $request->validate([
            'full_name' => 'required|string|max:255',
            'email' => 'required|email|unique:web_users,email',
            'password' => 'required|min:6',
            'agency_id' => 'required|exists:agencies,id',
        ]);

        return WebUser::create([
            'full_name' => $request->full_name,
            'email' => $request->email,
            'password' => Hash::make($request->password),
            'role' => 'agency_admin',
            'agency_id' => $request->agency_id,
        ]);
    }

    // 🔹 UPDATE agency admin
    public function update(Request $request, $id)
    {
        $admin = WebUser::where('role', 'agency_admin')->findOrFail($id);

        $request->validate([
            'full_name' => 'required|string|max:255',
            'email' => "required|email|unique:web_users,email,$id",
            'agency_id' => 'required|exists:agencies,id',
            'password' => 'nullable|min:6',
        ]);

        $admin->full_name = $request->full_name;
        $admin->email = $request->email;
        $admin->agency_id = $request->agency_id;

        if ($request->password) {
            $admin->password = Hash::make($request->password);
        }

        $admin->save();

        return response()->json($admin);
    }

    // 🔹 DELETE agency admin
    public function destroy($id)
    {
        $admin = WebUser::where('role', 'agency_admin')->findOrFail($id);
        $admin->delete();

        return response()->json(['message' => 'Agency admin deleted']);
    }
}