<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DangerZone extends Model
{
    use HasFactory;
    protected $table='danger_zones';

    protected $fillable = [
        'latitude',
        'longitude',
        'radius_meters',
        'danger_score',
        // 'alerts_count',
    ];
}
