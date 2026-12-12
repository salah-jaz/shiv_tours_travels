<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class Lead extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'budget' => 'float',
        'travellers' => 'integer',
        'nights' => 'integer',
        'adults' => 'integer',
        'children' => 'integer',
        'infants' => 'integer',
        'follow_ups' => 'array',
        'vendor_selection' => 'array',
    ];
}
