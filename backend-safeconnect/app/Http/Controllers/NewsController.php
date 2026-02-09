<?php

namespace App\Http\Controllers;

use App\Models\News;
use Illuminate\Http\Request;

class NewsController extends Controller
{
    /**
     * ------------------------------------
     * PUBLIC (MOBILE APP)
     * GET /api/news
     * ------------------------------------
     */
    public function index()
    {
        return response()->json(
            News::where('is_active', true)
                ->orderBy('created_at', 'desc')
                ->get()
        );
    }

    /**
     * ------------------------------------
     * ADMIN
     * GET /api/admin/news
     * ------------------------------------
     */
    public function adminIndex(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'super_admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        return response()->json(
            News::orderBy('created_at', 'desc')->get()
        );
    }

    /**
     * ------------------------------------
     * ADMIN
     * POST /api/admin/news/create
     * ------------------------------------
     */
    public function create(Request $request)
    {
        $user = $request->user();

        if ($user->role !== 'super_admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $data = $request->validate([
            'title'    => 'required|string|max:255',
            'message'  => 'required|string',
            'type'     => 'required|string',
            'alert_id' => 'nullable|integer',
            'is_active'=> 'boolean',
        ]);

        $news = News::create([
            'title'     => $data['title'],
            'message'   => $data['message'],
            'type'      => $data['type'],
            'alert_id'  => $data['alert_id'] ?? null,
            'is_active' => $data['is_active'] ?? true,
        ]);

        return response()->json([
            'message' => 'News created successfully',
            'news' => $news
        ], 201);
    }

    /**
     * ------------------------------------
     * ADMIN
     * PUT /api/admin/news/{id}
     * ------------------------------------
     */
    public function update(Request $request, $id)
    {
        $user = $request->user();

        if ($user->role !== 'super_admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        $news = News::findOrFail($id);

        $data = $request->validate([
            'title'    => 'sometimes|string|max:255',
            'message'  => 'sometimes|string',
            'type'     => 'sometimes|string',
            'is_active'=> 'sometimes|boolean',
        ]);

        $news->update($data);

        return response()->json([
            'message' => 'News updated successfully',
            'news' => $news
        ]);
    }

    /**
     * ------------------------------------
     * ADMIN
     * DELETE /api/admin/news/{id}
     * ------------------------------------
     */
    public function delete(Request $request, $id)
    {
        $user = $request->user();

        if ($user->role !== 'super_admin') {
            return response()->json(['message' => 'Forbidden'], 403);
        }

        News::where('id', $id)->delete();

        return response()->json([
            'message' => 'News deleted successfully'
        ]);
    }
}