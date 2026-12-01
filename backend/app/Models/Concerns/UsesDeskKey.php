<?php

namespace App\Models\Concerns;

trait UsesDeskKey
{
    public function getIncrementing(): bool
    {
        return false;
    }

    public function getKeyType(): string
    {
        return 'string';
    }
}
