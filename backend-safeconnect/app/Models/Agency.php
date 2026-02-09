<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Agency extends Model
{
    use HasFactory;

    protected $fillable = [
        'name',
        'type',
        'email',
        'phone',
    ];

    public function alerts()
    {
        return $this->hasMany(Alert::class);
    }

    public function webUsers()
    {
        return $this->hasMany(WebUser::class);
    }
}
