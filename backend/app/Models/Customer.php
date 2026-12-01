<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class Customer extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'trips' => 'integer',
        'spent' => 'float',
        'required_docs' => 'array',
    ];
}
