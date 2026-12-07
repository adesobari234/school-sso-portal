<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\SiswaController;
use App\Http\Controllers\Api\KelasController;
use App\Http\Controllers\Api\GuruController;
use App\Http\Controllers\Api\OrangTuaController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\IndikatorMutabaahController;
use App\Http\Controllers\Api\MutabaahController;
use App\Http\Controllers\Api\SettingController;
use App\Http\Controllers\Api\KategoriMutabaahController;
use App\Http\Controllers\Api\BackupController;

/*
|--------------------------------------------------------------------------
| API Routes
|--------------------------------------------------------------------------
|
| Here is where you can register API routes for your application. These
| routes are loaded by the RouteServiceProvider within a group which
| is assigned the "api" middleware group. Enjoy building your API!
|
*/

// Endpoint publik
Route::post('/login', [AuthController::class, 'login']);
Route::get('/public/school-profile', [SettingController::class, 'publicProfile']);

// Endpoint terproteksi Sanctum
Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/user', function (Request $request) {
        $user = $request->user();
        $user->load(['roles', 'guru', 'siswa', 'orangTua']);
        return $user;
    });

    Route::get('/dashboard', [DashboardController::class, 'index']);
    
    Route::get('/settings', [SettingController::class, 'index']);
    Route::post('/settings', [SettingController::class, 'updateSettings']);
    Route::post('/settings/users', [SettingController::class, 'createUser']);
    Route::post('/settings/users/{id}/roles', [SettingController::class, 'updateUserRoles']);
    Route::post('/settings/users/{id}/reset-password', [SettingController::class, 'resetUserPassword']);
    Route::post('/settings/school-profile', [SettingController::class, 'updateSchoolProfile']);
    
    Route::get('/mutabaah/settings', [MutabaahController::class, 'getSettings']);
    Route::post('/mutabaah/settings', [MutabaahController::class, 'updateSettings']);
    Route::get('/indikator-mutabaah', [IndikatorMutabaahController::class, 'index']);
    Route::get('/mutabaah/rekap/{siswaId}', [MutabaahController::class, 'rekapSiswa']);
    Route::get('/kategori-mutabaah', [KategoriMutabaahController::class, 'index']);
    Route::post('/kategori-mutabaah', [KategoriMutabaahController::class, 'store']);
    Route::put('/kategori-mutabaah/{id}', [KategoriMutabaahController::class, 'update']);
    Route::delete('/kategori-mutabaah/{id}', [KategoriMutabaahController::class, 'destroy']);
    Route::get('/mutabaah/rapor/{siswaId}', [MutabaahController::class, 'raporSantri']);

    Route::get('/backups', [BackupController::class, 'index']);
    Route::post('/backups', [BackupController::class, 'store']);
    Route::get('/backups/{filename}/download', [BackupController::class, 'download']);
    Route::delete('/backups/{filename}', [BackupController::class, 'destroy']);

    // ----------------------------------------------------
    // MODULE: DATA SISWA & MUTABAAH MONITORING
    // ----------------------------------------------------
    // Hak akses: Admin, Guru & Kepala Sekolah (Hanya bisa baca)
    Route::middleware('role:Admin,Guru,Kepala Sekolah')->group(function () {
        Route::get('/siswa', [SiswaController::class, 'index']);
        Route::get('/siswa/{id}', [SiswaController::class, 'show']);
        Route::get('/mutabaah/santri-binaan', [MutabaahController::class, 'santriBinaan']);
    });

    // Hak akses: Admin & Guru (Bisa input mutabaah harian)
    Route::middleware('role:Admin,Guru')->group(function () {
        Route::post('/mutabaah/harian', [MutabaahController::class, 'storeHarian']);
    });

    // Hak akses: KHUSUS Admin (Bisa modifikasi)
    Route::middleware('role:Admin')->group(function () {
        // Siswa CRUD
        Route::post('/siswa', [SiswaController::class, 'store']);
        Route::put('/siswa/{id}', [SiswaController::class, 'update']);
        Route::delete('/siswa/{id}', [SiswaController::class, 'destroy']);

        // Guru CRUD (SHOW, POST, PUT, DELETE)
        Route::get('/guru', [GuruController::class, 'index']);
        Route::get('/guru/{id}', [GuruController::class, 'show']);
        Route::post('/guru', [GuruController::class, 'store']);
        Route::put('/guru/{id}', [GuruController::class, 'update']);
        Route::delete('/guru/{id}', [GuruController::class, 'destroy']);
        Route::post('/siswa/{id}/sync-orangtua', [SiswaController::class, 'syncOrangTua']);
        
    
        // Orang Tua CRUD (Full API - Hanya Admin)
        Route::get('/orangtua', [OrangTuaController::class, 'index']);
        Route::get('/orangtua/{id}', [OrangTuaController::class, 'show']);
        Route::post('/orangtua', [OrangTuaController::class, 'store']);
        Route::put('/orangtua/{id}', [OrangTuaController::class, 'update']);
        Route::delete('orangtua/{id}', [OrangTuaController::class, 'destroy']);

        // Master Indikator & Plotting Musyrif
        Route::post('/indikator-mutabaah', [IndikatorMutabaahController::class, 'store']);
        Route::put('/indikator-mutabaah/{id}', [IndikatorMutabaahController::class, 'update']);
        Route::delete('/indikator-mutabaah/{id}', [IndikatorMutabaahController::class, 'destroy']);
        Route::post('/mutabaah/assign-musyrif', [MutabaahController::class, 'assignMusyrif']);

        // Master Kelas CRUD & Plotting Siswa
        Route::get('/kelas', [KelasController::class, 'index']);
        Route::post('/kelas', [KelasController::class, 'store']);
        Route::put('/kelas/{id}', [KelasController::class, 'update']);
        Route::delete('/kelas/{id}', [KelasController::class, 'destroy']);
        Route::post('/kelas/{id}/assign-siswa', [KelasController::class, 'assignSiswa']);
    });
    
});
