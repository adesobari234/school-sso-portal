<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        $exists = DB::table('roles')->where('nama_role', 'Kepala Sekolah')->exists();
        if (!$exists) {
            DB::table('roles')->insert([
                'nama_role' => 'Kepala Sekolah',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        DB::table('roles')->where('nama_role', 'Kepala Sekolah')->delete();
    }
};
