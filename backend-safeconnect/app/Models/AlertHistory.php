<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class AlertHistory extends Model
{
    use HasFactory;

    protected $fillable = [
        'alert_id',
        'status',
        'note',
        'web_user_id',
    ];

    public function alert()
    {
        return $this->belongsTo(Alert::class);
    }

    public function webUser()
    {
        return $this->belongsTo(WebUser::class);
    }
}
