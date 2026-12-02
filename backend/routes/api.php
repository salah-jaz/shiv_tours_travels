<?php

use App\Http\Controllers\DeskController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\ModuleApiController;
use Illuminate\Support\Facades\Route;

Route::get('/desk', [DeskController::class, 'show']);
Route::put('/desk', [DeskController::class, 'update']);
Route::post('/documents/upload', [DocumentController::class, 'upload']);
Route::get('/documents/file/{filename}', [DocumentController::class, 'show'])->where('filename', '[A-Za-z0-9._-]+');

Route::get('/{module}', [ModuleApiController::class, 'show'])
    ->where('module', 'overview|bookings|group-trips|strangers-trips|leads|customers|trip-builder|quotes|packages|destinations|vendors|finance|reports');
Route::put('/{module}', [ModuleApiController::class, 'update'])
    ->where('module', 'overview|bookings|group-trips|strangers-trips|leads|customers|trip-builder|quotes|packages|destinations|vendors|finance|reports');
