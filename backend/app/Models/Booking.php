<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class Booking extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'travellers' => 'integer',
        'amount' => 'float',
        'paid' => 'float',
        'member_ids' => 'array',
        'required_docs' => 'array',
    ];
}
