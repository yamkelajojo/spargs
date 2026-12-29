<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProductImageUpload;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

class ProductImageController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'image' => 'required|file|mimes:jpg,jpeg,png,webp|max:10240|dimensions:min_width=400,min_height=400,max_width=8000,max_height=8000',
        ]);
        if (function_exists('set_time_limit')) {
            set_time_limit(200);
        }

        $token = Str::random(48);
        $folder = public_path('products/staging');
        File::ensureDirectoryExists($folder);
        $extension = strtolower($validated['image']->getClientOriginalExtension());
        $originalName = $token.'.'.$extension;
        $cutoutName = $token.'-cutout.webp';
        $validated['image']->move($folder, $originalName);

        try {
            $script = base_path('../scripts/remove-product-background.py');
            $process = new Process([
                (string) env('CUTOUT_PYTHON', 'python'),
                $script,
                $folder.DIRECTORY_SEPARATOR.$originalName,
                $folder.DIRECTORY_SEPARATOR.$cutoutName,
                (string) env('CUTOUT_MODEL', 'u2net'),
            ], base_path());
            $process->setTimeout(180);
            $process->mustRun();
            $metadata = json_decode(trim($process->getOutput()), true, 512, JSON_THROW_ON_ERROR);
            $upload = ProductImageUpload::create([
                'user_id' => $request->user()->id,
                'token' => $token,
                'original_path' => 'products/staging/'.$originalName,
                'cutout_path' => 'products/staging/'.$cutoutName,
                'cutout_metadata' => $metadata,
                'expires_at' => now()->addHour(),
            ]);
        } catch (\Throwable $exception) {
            File::delete([$folder.DIRECTORY_SEPARATOR.$originalName, $folder.DIRECTORY_SEPARATOR.$cutoutName]);
            report($exception);
            return response()->json(['message' => 'Could not create a clean product cutout. Try another photo.'], 422);
        }

        return response()->json(['data' => [
            'token' => $upload->token,
            'original_url' => asset($upload->original_path),
            'cutout_url' => asset($upload->cutout_path),
            'cutout_metadata' => $metadata,
            'expires_at' => $upload->expires_at->toISOString(),
        ]], 201);
    }
}
