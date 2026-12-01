<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DocumentController extends Controller
{
    public function upload(Request $request): JsonResponse
    {
        $request->validate([
            'file' => ['required', 'file', 'max:10240', 'mimes:pdf,jpg,jpeg,png,webp'],
        ]);

        $file = $request->file('file');
        $extension = strtolower($file->getClientOriginalExtension() ?: $file->extension() ?: 'bin');
        $storedName = Str::uuid()->toString().'.'.$extension;

        Storage::disk('local')->putFileAs('customer-documents', $file, $storedName);

        return response()->json([
            'fileName' => $file->getClientOriginalName(),
            'mimeType' => $file->getMimeType() ?: 'application/octet-stream',
            'fileUrl' => '/api/documents/file/'.$storedName,
        ], 201);
    }

    public function show(string $filename): BinaryFileResponse
    {
        $safeName = basename($filename);
        if (! preg_match('/^[A-Za-z0-9._-]+$/', $safeName)) {
            abort(404);
        }

        $relativePath = 'customer-documents/'.$safeName;
        if (! Storage::disk('local')->exists($relativePath)) {
            abort(404);
        }

        return response()->file(Storage::disk('local')->path($relativePath));
    }
}
