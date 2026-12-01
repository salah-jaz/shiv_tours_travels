<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class Quote extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'travellers' => 'integer',
        'selling_price' => 'float',
        'cost_total' => 'float',
    ];
}
