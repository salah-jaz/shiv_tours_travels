<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class GroupTrip extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'nights' => 'integer',
        'days' => 'integer',
        'total_seats' => 'integer',
        'min_seats' => 'integer',
        'price_per_person' => 'float',
        'token_amount' => 'float',
        'highlights' => 'array',
    ];
}
