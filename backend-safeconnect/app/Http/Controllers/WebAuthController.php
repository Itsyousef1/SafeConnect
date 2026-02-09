<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\WebUser;
use Illuminate\Support\Facades\Hash;

class WebAuthController extends Controller
{
    /**
     * WEB LOGIN
     */
    public function login(Request $request)
    {
        $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        $user = WebUser::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'message' => 'Invalid credentials',
            ], 401);
        }

        // Create Sanctum token
        $token = $user->createToken('web-token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'token'   => $token,
            'user'    => [
                'id'        => $user->id,
                'full_name'=> $user->full_name,
                'email'    => $user->email,
                'role'     => $user->role,
                'agency_id'=> $user->agency_id,
            ],
        ]);
    }

    /**
     * GET CURRENT LOGGED-IN WEB USER
     */
    public function me(Request $request)
    {
        return response()->json($request->user());
    }

    /**
     * LOGOUT WEB USER
     */
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'message' => 'Logged out successfully'
        ]);
    }
}