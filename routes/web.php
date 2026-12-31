<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\OrderReturnController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return auth()->check()
        ? redirect()->route('returns.index')
        : redirect()->route('login');
});

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login/client', [AuthController::class, 'loginClient'])->name('login.client');
    Route::post('/register/client', [AuthController::class, 'registerClient'])->name('register.client');
    Route::post('/login/owner', [AuthController::class, 'loginOwner'])->name('login.owner');
});

Route::post('/logout', [AuthController::class, 'logout'])
    ->middleware('auth')
    ->name('logout');

Route::middleware('auth')->group(function () {
    Route::resource('returns', OrderReturnController::class)
        ->parameters(['returns' => 'orderReturn']);

    Route::patch('returns/{orderReturn}/status', [OrderReturnController::class, 'updateStatus'])
        ->name('returns.status');
});
