<?php

use App\Http\Controllers\DeskController;
use App\Http\Controllers\DocumentController;
use Illuminate\Support\Facades\Route;

Route::get('/desk', [DeskController::class, 'show']);
Route::put('/desk', [DeskController::class, 'update']);
Route::post('/documents/upload', [DocumentController::class, 'upload']);
Route::get('/documents/file/{filename}', [DocumentController::class, 'show'])->where('filename', '[A-Za-z0-9._-]+');
