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
        'adults' => 'integer',
        'children' => 'integer',
        'days' => 'integer',
        'nights' => 'integer',
        'selling_price' => 'float',
        'cost_total' => 'float',
        'service_charge' => 'float',
        'price_per_person' => 'float',
        'token_amount' => 'float',
        'vendor_pricing' => 'array',
        'charges' => 'array',
        'expense_breakdown' => 'array',
        'itinerary' => 'array',
    ];
}
