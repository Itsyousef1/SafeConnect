<?php

namespace App\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;
use Illuminate\Notifications\Notifiable;

class WebUser extends Authenticatable
{
    use HasApiTokens, Notifiable;

    protected $table = 'web_users';

    protected $fillable = [
        'full_name',
        'email',
        'password',
        'role',
        'agency_id',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];
    public function agency()
    {
        return $this->belongsTo(Agency::class);
    }
}