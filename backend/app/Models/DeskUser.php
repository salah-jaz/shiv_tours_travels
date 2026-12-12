<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class DeskUser extends Model
{
    use UsesDeskKey;

    protected $guarded = [];

    protected $casts = [
        'position' => 'integer',
        'allowed_modules' => 'array',
    ];
}
