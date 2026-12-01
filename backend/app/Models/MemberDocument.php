<?php

namespace App\Models;

use App\Models\Concerns\UsesDeskKey;
use Illuminate\Database\Eloquent\Model;

class MemberDocument extends Model
{
    use UsesDeskKey;

    protected $guarded = [];
}
