<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class Vendor extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'services' => 'array',
        'rate_card' => 'array',
        'rate' => 'float',
        'pending' => 'float',
    ];
}
