<?php

use Illuminate\Support\Facades\Route;

use App\Http\Controllers\AuthController;
use App\Http\Controllers\WebAuthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\AgencyController;
use App\Http\Controllers\AlertController;
use App\Http\Controllers\CommunityAlertController;
use App\Http\Controllers\NewsController;
use App\Http\Controllers\EmergencyContactController;
use App\Http\Controllers\DangerZoneController;

/*
|--------------------------------------------------------------------------
| PUBLIC ROUTES (MOBILE)
|--------------------------------------------------------------------------
*/
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login',    [AuthController::class, 'login']);

Route::get('/ping', fn () => response()->json(['message' => 'pong']));
Route::get('/test', fn () => response()->json(['message' => 'API is working!']));

/*
|--------------------------------------------------------------------------
| PUBLIC CONTENT (MOBILE)
|--------------------------------------------------------------------------
*/
Route::get('/news', [NewsController::class, 'index']);

/*
|--------------------------------------------------------------------------
| AI TEST ROUTES
|--------------------------------------------------------------------------
*/
Route::post('/classify-test', [AlertController::class, 'testClassification']);

/*
|--------------------------------------------------------------------------
| MOBILE USERS (AUTH:MOBILE)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:mobile')->group(function () {

    // Alerts
    Route::post('/alerts/send',        [AlertController::class, 'sendAlert']);
    Route::get('/alerts/history',      [AlertController::class, 'history']);
    Route::get('/alerts/active',       [AlertController::class, 'activeAlerts']);
    Route::get('/alerts/{id}',         [AlertController::class, 'show']);
    Route::put('/alerts/{id}/status',  [AlertController::class, 'updateStatus']);

    // Profile
    Route::get('/profile',           [AuthController::class, 'profile']);
    Route::post('/profile/update',   [AuthController::class, 'updateProfile']);
    Route::post('/logout',           [AuthController::class, 'logout']);

    // Community alerts
    Route::get('/community/alerts',  [CommunityAlertController::class, 'index']);
    Route::post('/community/alerts', [CommunityAlertController::class, 'store']);

    // Emergency contacts
    Route::get('/emergency-contacts', [EmergencyContactController::class, 'index']);
    Route::put('/emergency-contacts', [EmergencyContactController::class, 'upsertAll']);

    // Danger zones
    Route::get('/danger-zones', [DangerZoneController::class, 'index']);
});

/*
|--------------------------------------------------------------------------
| WEB AUTH (SUPER ADMIN + AGENCY ADMIN)
|--------------------------------------------------------------------------
*/
Route::post('/web/login', [WebAuthController::class, 'login']);

/*
|--------------------------------------------------------------------------
| WEB USERS (AUTH:WEBUSER)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:webuser')->group(function () {

    Route::get('/web/me',      [WebAuthController::class, 'me']);
    Route::post('/web/logout', [WebAuthController::class, 'logout']);

    /*
    |--------------------------------------------------------------------------
    | SUPER ADMIN ROUTES
    |--------------------------------------------------------------------------
    */
    Route::get('/admin/dashboard',                [AdminController::class, 'dashboard']);
    Route::get('/admin/statistics/overview',      [AdminController::class, 'overviewStatistics']);
    Route::get('/admin/statistics/agencies',      [AdminController::class, 'statsPerAgency']);

    Route::get('/admin/alerts',                   [AdminController::class, 'allAlerts']);
    Route::get('/admin/alerts/{id}',              [AdminController::class, 'alertDetails']);
    Route::post('/admin/alerts/{id}/assign',      [AdminController::class, 'assignAlert']);

    // ✅ Super admin mark false (POST)
    Route::post('/admin/alerts/{id}/false',       [AdminController::class, 'markFalse']);

    Route::get('/admin/agencies',                 [AdminController::class, 'agencyManagement']);
    Route::post('/admin/agencies',                [AdminController::class, 'createAgency']);
    Route::get('/admin/agencies/{agencyId}',      [AdminController::class, 'agencyDetails']);
    Route::put('/admin/agencies/{agencyId}',      [AdminController::class, 'updateAgency']);
    Route::delete('/admin/agencies/{agencyId}',   [AdminController::class, 'deleteAgency']);

    Route::get('/admin/users',                    [AdminController::class, 'userManagement']);
    Route::post('/admin/users',                   [AdminController::class, 'createAgencyAdmin']);
    Route::put('/admin/users/{id}',               [AdminController::class, 'updateAgencyAdmin']);
    Route::delete('/admin/users/{id}',            [AdminController::class, 'deleteAgencyAdmin']);

    Route::get('/admin/mobile-users',             [AdminController::class, 'mobileUsers']);
    Route::get('/admin/mobile-users/{id}',        [AdminController::class, 'mobileUserDetails']);
    Route::put('/admin/mobile-users/{id}/ban',    [AdminController::class, 'banMobileUser']);
    Route::delete('/admin/mobile-users/{id}',     [AdminController::class, 'deleteMobileUser']);

    Route::get('/admin/news',                     [NewsController::class, 'adminIndex']);
    Route::post('/admin/news/create',             [NewsController::class, 'create']);
    Route::put('/admin/news/{id}',                [NewsController::class, 'update']);
    Route::delete('/admin/news/{id}',             [NewsController::class, 'delete']);

    // ✅ Super admin rebuild zones
    Route::post('/danger-zones/rebuild',          [DangerZoneController::class, 'rebuild']);

    /*
    |--------------------------------------------------------------------------
    | AGENCY ADMIN ROUTES
    |--------------------------------------------------------------------------
    */
    Route::get('/agency/profile',                         [AgencyController::class, 'profile']);
    Route::get('/agency/{agencyId}/dashboard',            [AgencyController::class, 'dashboard']);
    Route::get('/agency/{agencyId}/alerts',               [AgencyController::class, 'alerts']);
    Route::get('/agency/alerts/{id}',                     [AgencyController::class, 'alertDetails']);
    Route::post('/agency/alerts/{id}/status',             [AgencyController::class, 'updateStatus']);

    // ✅ Agency admin mark false (POST)
    Route::post('/agency/alerts/{id}/false',              [AgencyController::class, 'markFalseAlert']);

    Route::get('/agency/{agencyId}/statistics',           [AgencyController::class, 'statistics']);
    Route::get('/agency/{agencyId}/alerts/summary',       [AgencyController::class, 'alertsSummary']);
    Route::put('/agency/alerts/{id}/assign-personnel',    [AgencyController::class, 'assignPersonnel']);
});

/*
|--------------------------------------------------------------------------
| FALLBACK
|--------------------------------------------------------------------------
*/
Route::fallback(function () {
    return response()->json([
        'success' => false,
        'message' => 'Route not found'
    ], 404);
});