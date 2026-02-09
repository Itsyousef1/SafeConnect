<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Alert extends Model
{
    use HasFactory;

    protected $fillable = [
        'user_id',
        'agency_id',
        'type',
        'description',
        'severity',              // ← ADD THIS
        'status',
        'latitude',
        'longitude',
        'address',
        'category_confidence',
        'classification_method', // ← ADD THIS
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function agency()
    {
        return $this->belongsTo(Agency::class);
    }

    public function histories()
    {
        return $this->hasMany(AlertHistory::class);
    }
}