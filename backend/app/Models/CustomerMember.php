<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class CustomerMember extends Model
{
    use UsesDeskKey;

    protected $guarded = [];
}
