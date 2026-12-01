<?php

namespace Database\Seeders;

use App\Services\DeskStore;
use Illuminate\Database\Seeder;

class DeskSeeder extends Seeder
{
    public function run(): void
    {
        app(DeskStore::class)->replace(require __DIR__.'/desk_sample.php');
    }
}
