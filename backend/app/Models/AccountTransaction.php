<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class AccountTransaction extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'amount' => 'float',
    ];
}
