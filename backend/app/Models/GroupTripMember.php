<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class GroupTripMember extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'age' => 'integer',
        'seats' => 'integer',
        'total_amount' => 'float',
        'paid_amount' => 'float',
    ];
}
