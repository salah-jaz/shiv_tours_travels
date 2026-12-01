<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class Account extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'balance' => 'float',
    ];
}
