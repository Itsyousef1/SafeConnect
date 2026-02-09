<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    // POST /register
    public function register(Request $request)
    {
        $data = $request->validate([
            'full_name'         => 'required|string',
            'email'             => 'required|email|unique:users',
            'phone_number'      => 'required|string',
            'password'          => 'required|min:6',
            'selfie'            => 'nullable|string', // Base64 image
        ]);

        // Hash password
        $data['password'] = Hash::make($data['password']);

        // Handle selfie
        if ($request->selfie) {
            $imageData = base64_decode($request->selfie);
            $fileName = uniqid() . ".png";

            file_put_contents(public_path("selfies/" . $fileName), $imageData);

            // Store full public URL:
            $data['selfie_url'] = url("selfies/" . $fileName);
        }

        // Create the user
        $user = User::create($data);

        // Create token
        $token = $user->createToken('mobile_token')->plainTextToken;

        return response()->json([
            'message' => 'Registered successfully',
            'token'   => $token,
            'user'    => $user,
        ], 201);
    }

    // POST /login
    public function login(Request $request)
    {
        $data = $request->validate([
            'email'    => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $data['email'])->first();

        if (!$user || !Hash::check($data['password'], $user->password)) {
            return response()->json(['message' => 'Invalid credentials'], 401);
        }

        $token = $user->createToken('mobile_token')->plainTextToken;

        return response()->json([
            'message' => 'Login successful',
            'token'   => $token,
            'user'    => $user,
        ]);
    }

    // GET /profile
    public function profile(Request $request)
    {
        return response()->json($request->user());
    }

    // POST /profile/update
    public function updateProfile(Request $request)
    {
        $user = $request->user();

        $data = $request->validate([
            'full_name'         => 'sometimes|string',
            'phone_number'      => 'sometimes|string',
            'emergency_contact' => 'sometimes|string',
        ]);

        $user->update($data);

        return response()->json([
            'message' => 'Profile updated',
            'user'    => $user,
        ]);
    }

    // POST /logout
    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json(['message' => 'Logged out']);
    }
}
