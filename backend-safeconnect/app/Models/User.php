<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

use App\Models\EmergencyContact;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = [
        'full_name',
        'email',
        'phone_number',
        'password',
        'selfie_url',
        'false_alerts-count',
        'is_bannad',
        // ❌ remove emergency_contact if you moved to table
    ];

    protected $hidden = [
        'password',
    ];

    public function alerts()
    {
        return $this->hasMany(Alert::class);
    }

    public function emergencyContacts()
    {
        return $this->hasMany(EmergencyContact::class, 'user_id');
    }
    public function agency()
{
    return $this->belongsTo(Agency::class,'agancy_id');
}
}
