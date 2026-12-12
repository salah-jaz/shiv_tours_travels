<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class TravelPackage extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'inclusions' => 'array',
        'exclusions' => 'array',
        'expenses' => 'array',
        'charges' => 'array',
        'custom_expenses' => 'array',
        'itinerary' => 'array',
        'vendor_selection' => 'array',
        'price' => 'float',
        'cost_total' => 'float',
        'nights' => 'integer',
        'days' => 'integer',
        'min_pax' => 'integer',
        'bookings' => 'integer',
    ];
}
