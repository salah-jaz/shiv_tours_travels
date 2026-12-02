<?php

namespace App\Http\Controllers;

use App\Services\DeskStore;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ModuleApiController extends Controller
{
    public function __construct(private readonly DeskStore $desk) {}

    public function show(Request $request, string $module): JsonResponse
    {
        $includeDesk = $request->query('include') === 'desk' || $request->boolean('include_desk');

        return response()->json($this->desk->moduleSnapshot($module, $includeDesk));
    }

    public function update(Request $request, string $module): JsonResponse
    {
        $rules = [];
        foreach (DeskStore::DESK_KEYS as $key) {
            $rules[$key] = ['sometimes', 'array'];
            $rules["{$key}.*.id"] = ['required', 'string', 'max:32'];
        }

        $request->validate($rules);
        $payload = $request->only(DeskStore::DESK_KEYS);

        if ($payload === []) {
            return response()->json([
                'message' => 'Provide at least one module collection to update.',
            ], 422);
        }

        $this->desk->replaceModule($module, $payload);

        $includeDesk =
            $request->query('include') === 'desk' ||
            $request->boolean('include_desk') ||
            count($payload) >= 5;

        return response()->json($this->desk->moduleSnapshot($module, $includeDesk));
    }
}
