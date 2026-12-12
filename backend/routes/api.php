<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DeskController;
use App\Http\Controllers\DocumentController;
use App\Http\Controllers\ModuleApiController;
use Illuminate\Support\Facades\Route;

Route::get('/auth/session', [AuthController::class, 'session']);
Route::post('/auth/login', [AuthController::class, 'login']);
Route::put('/auth/session', [AuthController::class, 'setSession']);
Route::post('/auth/logout', [AuthController::class, 'logout']);
Route::put('/auth/users', [AuthController::class, 'updateUsers']);

Route::get('/desk', [DeskController::class, 'show']);
Route::put('/desk', [DeskController::class, 'update']);
Route::post('/documents/upload', [DocumentController::class, 'upload']);
Route::get('/documents/file/{filename}', [DocumentController::class, 'show'])->where('filename', '[A-Za-z0-9._-]+');

Route::get('/{module}', [ModuleApiController::class, 'show'])
    ->where('module', 'overview|bookings|group-trips|strangers-trips|leads|customers|trip-builder|quotes|packages|destinations|vendors|finance|transactions|expenses|income|reports');
Route::put('/{module}', [ModuleApiController::class, 'update'])
    ->where('module', 'overview|bookings|group-trips|strangers-trips|leads|customers|trip-builder|quotes|packages|destinations|vendors|finance|transactions|expenses|income|reports');
