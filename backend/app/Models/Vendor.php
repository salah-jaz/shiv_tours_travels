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
        'custom_rate_card' => 'array',
        'rate_options' => 'array',
        'rate' => 'float',
        'adult_rate' => 'float',
        'child_rate' => 'float',
        'same_child_rate' => 'boolean',
        'pending' => 'float',
    ];
}
