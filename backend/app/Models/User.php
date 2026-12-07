<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'name',
        'email',
        'password',
        'is_active',
        'last_login',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var array<int, string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * The attributes that should be cast.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'email_verified_at' => 'datetime',
    ];

    // Relasi Many-to-Many ke tabel roles (via user_roles)
    public function roles()
    {
        return $this->belongsToMany(Role::class, 'user_roles', 'user_id', 'role_id');
    }

    // Relasi One-to-One ke profil spesifik
    public function guru()
    {
        return $this->hasOne(Guru::class, 'user_id');
    }

    public function siswa()
    {
        return $this->hasOne(Siswa::class, 'user_id');
    }

    public function orangTua()
    {
        return $this->hasOne(OrangTua::class, 'user_id');
    }

    /**
     * Mengambil identitas Kepala Sekolah aktif dari akun yang memiliki role "Kepala Sekolah".
     */
    public static function getKepalaSekolahInfo(bool $includePrivate = false): ?array
    {
        $user = static::with('guru:id,user_id,nip,nama_lengkap')
            ->where('is_active', true)
            ->whereHas('roles', fn ($q) => $q->where('nama_role', 'Kepala Sekolah'))
            ->orderBy('id')
            ->first();

        if (!$user) {
            return null;
        }

        $info = [
            'id' => $user->id,
            'nama' => $user->guru?->nama_lengkap ?? $user->name,
            'nip' => $user->guru?->nip ?? null,
        ];

        if ($includePrivate) {
            $info['email'] = $user->email;
        }

        return $info;
    }
}
