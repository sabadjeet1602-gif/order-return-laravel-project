export interface LaravelFileItem {
  path: string;
  label: string;
  category: 'Routes & Migration' | 'Model & Request' | 'Controller' | 'Blade Views';
  language: string;
  content: string;
}

export const LARAVEL_BLADE_FILES: LaravelFileItem[] = [
  {
    path: 'routes/web.php',
    label: 'web.php',
    category: 'Routes & Migration',
    language: 'php',
    content: `<?php

use App\\Http\\Controllers\\AuthController;
use App\\Http\\Controllers\\OrderReturnController;
use Illuminate\\Support\\Facades\\Route;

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
`,
  },
  {
    path: 'database/migrations/2026_01_01_000001_create_order_returns_table.php',
    label: 'create_order_returns_table.php',
    category: 'Routes & Migration',
    language: 'php',
    content: `<?php

use Illuminate\\Database\\Migrations\\Migration;
use Illuminate\\Database\\Schema\\Blueprint;
use Illuminate\\Support\\Facades\\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_returns', function (Blueprint $table) {
            $table->id();
            $table->string('rma_number', 24)->unique();
            $table->string('order_number', 30)->index();
            $table->string('customer_name', 80);
            $table->string('customer_email', 120)->index();
            $table->string('customer_phone', 15);
            $table->string('pickup_pincode', 6);
            $table->string('product_name', 120);
            $table->string('product_sku', 40);
            $table->unsignedSmallInteger('quantity')->default(1);
            $table->string('return_reason', 60);
            $table->string('item_condition', 40);
            $table->string('resolution_type', 40);
            $table->string('refund_mode', 60);
            $table->string('courier_partner', 40);
            $table->decimal('refund_amount', 10, 2)->default(0);
            $table->string('status', 30)->default('Pending')->index();
            $table->date('return_date');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_returns');
    }
};
`,
  },
  {
    path: 'app/Models/OrderReturn.php',
    label: 'OrderReturn.php',
    category: 'Model & Request',
    language: 'php',
    content: `<?php

namespace App\\Models;

use Illuminate\\Database\\Eloquent\\Factories\\HasFactory;
use Illuminate\\Database\\Eloquent\\Model;

class OrderReturn extends Model
{
    use HasFactory;

    public const REASONS = [
        'Damaged in Transit',
        'Defective Item',
        'Wrong Item Sent',
        'Size or Fit Issue',
        'Missing Parts',
        'Changed Mind',
    ];

    public const CONDITIONS = [
        'Unopened',
        'Opened - Like New',
        'Damaged',
        'Defective',
    ];

    public const RESOLUTIONS = [
        'Full Refund',
        'Store Credit',
        'Replacement',
        'Repair',
    ];

    public const REFUND_MODES = [
        'UPI Instant Refund',
        'Original Payment (Card/NetBanking)',
        'Bank Transfer (NEFT/IMPS)',
        'Store Credit Wallet',
    ];

    public const COURIERS = [
        'Delhivery',
        'Blue Dart',
        'DTDC',
        'Xpressbees',
        'Ecom Express',
        'India Post',
    ];

    public const STATUSES = [
        'Pending',
        'Approved',
        'Inspecting',
        'Refunded',
        'Rejected',
    ];

    protected $fillable = [
        'rma_number',
        'order_number',
        'customer_name',
        'customer_email',
        'customer_phone',
        'pickup_pincode',
        'product_name',
        'product_sku',
        'quantity',
        'return_reason',
        'item_condition',
        'resolution_type',
        'refund_mode',
        'courier_partner',
        'refund_amount',
        'status',
        'return_date',
        'notes',
    ];

    protected $casts = [
        'quantity' => 'integer',
        'refund_amount' => 'decimal:2',
        'return_date' => 'date',
    ];
}
`,
  },
  {
    path: 'app/Http/Requests/OrderReturnRequest.php',
    label: 'OrderReturnRequest.php',
    category: 'Model & Request',
    language: 'php',
    content: `<?php

namespace App\\Http\\Requests;

use App\\Models\\OrderReturn;
use Illuminate\\Foundation\\Http\\FormRequest;
use Illuminate\\Validation\\Rule;

class OrderReturnRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $requiresMonetaryRefund = in_array(
            $this->input('resolution_type'),
            ['Full Refund', 'Store Credit'],
            true
        );

        return [
            'order_number' => ['required', 'string', 'min:4', 'max:30', 'regex:/^[A-Za-z0-9-]+$/'],
            'customer_name' => ['required', 'string', 'min:2', 'max:80'],
            'customer_email' => ['required', 'email:rfc', 'max:120'],
            'customer_phone' => ['required', 'regex:/^[6-9]\\d{9}$/'],
            'pickup_pincode' => ['required', 'regex:/^[1-9][0-9]{5}$/'],
            'product_name' => ['required', 'string', 'min:2', 'max:120'],
            'product_sku' => ['required', 'string', 'min:2', 'max:40', 'regex:/^[A-Za-z0-9_-]+$/'],
            'quantity' => ['required', 'integer', 'min:1', 'max:999'],
            'return_reason' => ['required', Rule::in(OrderReturn::REASONS)],
            'item_condition' => ['required', Rule::in(OrderReturn::CONDITIONS)],
            'resolution_type' => ['required', Rule::in(OrderReturn::RESOLUTIONS)],
            'refund_mode' => ['required', Rule::in(OrderReturn::REFUND_MODES)],
            'courier_partner' => ['required', Rule::in(OrderReturn::COURIERS)],
            'refund_amount' => [
                'required',
                'numeric',
                $requiresMonetaryRefund ? 'min:1' : 'min:0',
                'max:999999.99',
            ],
            'status' => ['required', Rule::in(OrderReturn::STATUSES)],
            'return_date' => ['required', 'date_format:Y-m-d'],
            'notes' => ['required_if:status,Rejected', 'nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'order_number.regex' => 'The order number may only contain letters, numbers, and hyphens.',
            'customer_phone.regex' => 'The mobile number must be a valid 10-digit Indian number starting with 6-9.',
            'pickup_pincode.regex' => 'The pickup PIN code must be a valid 6-digit Indian postal PIN code.',
            'product_sku.regex' => 'The product sku may only contain letters, numbers, hyphens, and underscores.',
            'refund_amount.min' => 'The refund amount must be at least ₹1.00 for Full Refund or Store Credit.',
            'notes.required_if' => 'The notes field is required when status is Rejected.',
        ];
    }
}
`,
  },
  {
    path: 'app/Http/Controllers/AuthController.php',
    label: 'AuthController.php',
    category: 'Controller',
    language: 'php',
    content: `<?php

namespace App\\Http\\Controllers;

use App\\Models\\User;
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Support\\Facades\\Auth;
use Illuminate\\Support\\Facades\\Hash;
use Illuminate\\View\\View;

class AuthController extends Controller
{
    public function showLogin(): View
    {
        return view('auth.login');
    }

    public function loginClient(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (Auth::attempt([...$credentials, 'role' => 'client'])) {
            $request->session()->regenerate();
            return redirect()->intended(route('returns.index'));
        }

        return back()->withErrors([
            'client_email' => 'These client credentials do not match our records.',
        ])->withInput(['email' => $request->input('email'), 'tab' => 'client']);
    }

    public function registerClient(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'min:2', 'max:80'],
            'email' => ['required', 'email', 'max:120', 'unique:users,email'],
            'phone' => ['required', 'regex:/^[6-9]\\d{9}$/'],
            'password' => ['required', 'string', 'min:6', 'confirmed'],
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => strtolower($validated['email']),
            'phone' => $validated['phone'],
            'role' => 'client',
            'password' => Hash::make($validated['password']),
        ]);

        Auth::login($user);
        $request->session()->regenerate();

        return redirect()->route('returns.index')
            ->with('success', "Welcome, {$user->name}.");
    }

    public function loginOwner(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (Auth::attempt([...$credentials, 'role' => 'owner'])) {
            $request->session()->regenerate();
            return redirect()->intended(route('returns.index'));
        }

        return back()->withErrors([
            'owner_email' => 'These owner credentials do not match our records.',
        ])->withInput(['email' => $request->input('email'), 'tab' => 'owner']);
    }

    public function logout(Request $request): RedirectResponse
    {
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login');
    }
}
`,
  },
  {
    path: 'app/Http/Controllers/OrderReturnController.php',
    label: 'OrderReturnController.php',
    category: 'Controller',
    language: 'php',
    content: `<?php

namespace App\\Http\\Controllers;

use App\\Http\\Requests\\OrderReturnRequest;
use App\\Models\\OrderReturn;
use Illuminate\\Http\\RedirectResponse;
use Illuminate\\Http\\Request;
use Illuminate\\Validation\\Rule;
use Illuminate\\View\\View;

class OrderReturnController extends Controller
{
    public function index(Request $request): View
    {
        $user = $request->user();
        $query = OrderReturn::query();

        if ($user->role !== 'owner') {
            $query->where('customer_email', $user->email);
        }

        if ($request->filled('search')) {
            $term = $request->string('search')->trim();
            $query->where(function ($q) use ($term) {
                $q->where('rma_number', 'like', "%{$term}%")
                  ->orWhere('order_number', 'like', "%{$term}%")
                  ->orWhere('customer_name', 'like', "%{$term}%")
                  ->orWhere('customer_phone', 'like', "%{$term}%")
                  ->orWhere('pickup_pincode', 'like', "%{$term}%")
                  ->orWhere('product_name', 'like', "%{$term}%")
                  ->orWhere('product_sku', 'like', "%{$term}%");
            });
        }

        if ($request->filled('status') && $request->input('status') !== 'All') {
            $query->where('status', $request->input('status'));
        }

        $returns = $query->latest('id')->paginate(12)->withQueryString();

        $summaryQuery = $user->role === 'owner'
            ? OrderReturn::query()
            : OrderReturn::where('customer_email', $user->email);

        $summary = [
            'total' => (clone $summaryQuery)->count(),
            'pending' => (clone $summaryQuery)->where('status', 'Pending')->count(),
            'activeReview' => (clone $summaryQuery)->whereIn('status', ['Approved', 'Inspecting'])->count(),
            'totalRefundValue' => (clone $summaryQuery)->where('status', '!=', 'Rejected')->sum('refund_amount'),
        ];

        return view('order_returns.index', compact('returns', 'summary'));
    }

    public function create(): View
    {
        return view('order_returns.create');
    }

    public function store(OrderReturnRequest $request): RedirectResponse
    {
        $data = $request->validated();
        if ($request->user()->role !== 'owner') {
            $data['customer_email'] = $request->user()->email;
            $data['status'] = 'Pending';
        }

        $nextNumber = (OrderReturn::max('id') ?? 0) + 101;
        $data['rma_number'] = 'RMA-' . now()->format('Y') . '-' . str_pad((string) $nextNumber, 4, '0', STR_PAD_LEFT);
        $data['order_number'] = strtoupper($data['order_number']);
        $data['product_sku'] = strtoupper($data['product_sku']);

        $orderReturn = OrderReturn::create($data);

        return redirect()
            ->route('returns.index')
            ->with('success', "Order return {$orderReturn->rma_number} created successfully.");
    }

    public function show(Request $request, OrderReturn $orderReturn): View
    {
        abort_if(
            $request->user()->role !== 'owner' && $orderReturn->customer_email !== $request->user()->email,
            403
        );
        return view('order_returns.show', compact('orderReturn'));
    }

    public function edit(Request $request, OrderReturn $orderReturn): View
    {
        abort_if(
            $request->user()->role !== 'owner' &&
            ($orderReturn->customer_email !== $request->user()->email || $orderReturn->status !== 'Pending'),
            403
        );
        return view('order_returns.edit', compact('orderReturn'));
    }

    public function update(OrderReturnRequest $request, OrderReturn $orderReturn): RedirectResponse
    {
        abort_if(
            $request->user()->role !== 'owner' &&
            ($orderReturn->customer_email !== $request->user()->email || $orderReturn->status !== 'Pending'),
            403
        );

        $data = $request->validated();
        if ($request->user()->role !== 'owner') {
            $data['customer_email'] = $request->user()->email;
            $data['status'] = 'Pending';
        }

        $data['order_number'] = strtoupper($data['order_number']);
        $data['product_sku'] = strtoupper($data['product_sku']);

        $orderReturn->update($data);

        return redirect()
            ->route('returns.index')
            ->with('success', "Order return {$orderReturn->rma_number} updated successfully.");
    }

    public function updateStatus(Request $request, OrderReturn $orderReturn): RedirectResponse
    {
        abort_if($request->user()->role !== 'owner', 403);

        $validated = $request->validate([
            'status' => ['required', Rule::in(OrderReturn::STATUSES)],
            'notes' => ['required_if:status,Rejected', 'nullable', 'string', 'max:500'],
        ]);

        $orderReturn->update($validated);

        return redirect()
            ->back()
            ->with('success', "{$orderReturn->rma_number} marked as {$orderReturn->status}.");
    }

    public function destroy(Request $request, OrderReturn $orderReturn): RedirectResponse
    {
        abort_if(
            $request->user()->role !== 'owner' &&
            ($orderReturn->customer_email !== $request->user()->email || $orderReturn->status !== 'Pending'),
            403
        );

        $rma = $orderReturn->rma_number;
        $orderReturn->delete();

        return redirect()
            ->route('returns.index')
            ->with('success', "Order return {$rma} deleted.");
    }
}
`,
  },
  {
    path: 'resources/views/auth/login.blade.php',
    label: 'auth/login.blade.php',
    category: 'Blade Views',
    language: 'blade',
    content: `<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Sign In — ORDER RETURN</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-slate-50 text-slate-900 antialiased min-h-screen flex items-center justify-center p-6">
    <div class="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-6">
        {{-- Client Login Card --}}
        <section class="bg-white border border-slate-200 rounded-lg p-6">
            <h2 class="text-lg font-semibold text-slate-900">Client Login</h2>
            <p class="text-xs text-slate-500 mt-1 mb-5">Track your return pickups and ₹ refund status.</p>

            <form method="POST" action="{{ route('login.client') }}" class="space-y-4">
                @csrf
                <div>
                    <label for="client_email" class="block text-sm font-medium text-slate-700 mb-1">Client Email</label>
                    <input id="client_email" name="email" type="email" value="{{ old('email') }}"
                           class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    @error('client_email')
                        <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
                    @enderror
                </div>

                <div>
                    <label for="client_password" class="block text-sm font-medium text-slate-700 mb-1">Password</label>
                    <input id="client_password" name="password" type="password"
                           class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                </div>

                <button type="submit" class="w-full py-2 px-4 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800">
                    Sign In as Client
                </button>
            </form>
        </section>

        {{-- Owner Login Card --}}
        <section class="bg-white border border-slate-200 rounded-lg p-6">
            <h2 class="text-lg font-semibold text-slate-900">Owner Login</h2>
            <p class="text-xs text-slate-500 mt-1 mb-5">Approve returns, inspect items, and issue refunds.</p>

            <form method="POST" action="{{ route('login.owner') }}" class="space-y-4">
                @csrf
                <div>
                    <label for="owner_email" class="block text-sm font-medium text-slate-700 mb-1">Owner Email</label>
                    <input id="owner_email" name="email" type="email" value="{{ old('email') }}"
                           class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                    @error('owner_email')
                        <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
                    @enderror
                </div>

                <div>
                    <label for="owner_password" class="block text-sm font-medium text-slate-700 mb-1">Owner Password</label>
                    <input id="owner_password" name="password" type="password"
                           class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
                </div>

                <button type="submit" class="w-full py-2 px-4 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800">
                    Sign In as Owner
                </button>
            </form>
        </section>
    </div>
</body>
</html>
`,
  },
  {
    path: 'resources/views/layouts/app.blade.php',
    label: 'layouts/app.blade.php',
    category: 'Blade Views',
    language: 'blade',
    content: `<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>@yield('title', 'ORDER RETURN — Portal')</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
</head>
<body class="bg-slate-50 text-slate-900 antialiased">
    <div class="min-h-screen flex">
        <aside class="w-60 bg-white border-r border-slate-200 flex flex-col justify-between p-5">
            <div>
                <a href="{{ route('returns.index') }}" class="block text-lg font-bold tracking-tight text-slate-900 mb-8">
                    ORDER RETURN
                </a>
                <nav class="space-y-1 text-sm font-medium">
                    <a href="{{ route('returns.index') }}"
                       class="block px-3 py-2 rounded-lg {{ request()->routeIs('returns.index') ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100' }}">
                        {{ auth()->user()->role === 'owner' ? 'Return Records' : 'My Returns' }}
                    </a>
                    <a href="{{ route('returns.create') }}"
                       class="block px-3 py-2 rounded-lg {{ request()->routeIs('returns.create') ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-100' }}">
                        Submit Return
                    </a>
                </nav>
            </div>
            <div class="pt-4 border-t border-slate-200 space-y-2">
                <div class="text-xs font-medium text-slate-900">{{ auth()->user()->name }}</div>
                <div class="text-xs text-slate-500 capitalize">{{ auth()->user()->role }} Account</div>
                <form method="POST" action="{{ route('logout') }}">
                    @csrf
                    <button type="submit" class="w-full px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-md">
                        Sign Out
                    </button>
                </form>
            </div>
        </aside>

        <div class="flex-1 flex flex-col min-w-0">
            <header class="h-16 bg-white border-b border-slate-200 px-8 flex items-center justify-between">
                <div class="text-sm text-slate-500">
                    <span class="font-semibold text-slate-900">ORDER RETURN</span>
                    <span class="mx-2">/</span>
                    <span>@yield('breadcrumb', 'Records')</span>
                </div>
                <a href="{{ route('returns.create') }}"
                   class="px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800">
                    New Return Request
                </a>
            </header>

            <main class="flex-1 p-8 max-w-6xl w-full mx-auto">
                @if (session('success'))
                    <div class="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {{ session('success') }}
                    </div>
                @endif

                @yield('content')
            </main>
        </div>
    </div>
</body>
</html>
`,
  },
  {
    path: 'resources/views/order_returns/index.blade.php',
    label: 'order_returns/index.blade.php',
    category: 'Blade Views',
    language: 'blade',
    content: `@extends('layouts.app')

@section('title', 'Return Records — ORDER RETURN')
@section('breadcrumb', 'Return Records')

@section('content')
    <div class="grid grid-cols-4 divide-x divide-slate-200 bg-white border border-slate-200 rounded-lg mb-6">
        <div class="p-4">
            <div class="text-xs text-slate-500">Total Returns</div>
            <div class="mt-1 text-2xl font-semibold font-mono tabular-nums">{{ $summary['total'] }}</div>
        </div>
        <div class="p-4">
            <div class="text-xs text-slate-500">Pending Review</div>
            <div class="mt-1 text-2xl font-semibold font-mono tabular-nums text-amber-700">{{ $summary['pending'] }}</div>
        </div>
        <div class="p-4">
            <div class="text-xs text-slate-500">Approved / Inspecting</div>
            <div class="mt-1 text-2xl font-semibold font-mono tabular-nums text-blue-700">{{ $summary['activeReview'] }}</div>
        </div>
        <div class="p-4">
            <div class="text-xs text-slate-500">Active Refund Exposure (₹)</div>
            <div class="mt-1 text-2xl font-semibold font-mono tabular-nums">₹{{ number_format($summary['totalRefundValue'], 2) }}</div>
        </div>
    </div>

    <form method="GET" action="{{ route('returns.index') }}" class="flex flex-wrap items-center gap-3 mb-4">
        <input type="text" name="search" value="{{ request('search') }}"
               placeholder="Search RMA, order #, phone, PIN, or SKU..."
               class="flex-1 min-w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none">
        <select name="status" class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm">
            <option value="All">All Statuses</option>
            @foreach (\\App\\Models\\OrderReturn::STATUSES as $st)
                <option value="{{ $st }}" @selected(request('status') === $st)>{{ $st }}</option>
            @endforeach
        </select>
        <button type="submit" class="px-4 py-2 text-sm font-medium bg-slate-900 text-white rounded-lg hover:bg-slate-800">
            Filter
        </button>
    </form>

    <div class="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <table class="w-full text-left border-collapse text-sm">
            <thead>
                <tr class="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th class="px-4 py-3">RMA / Order</th>
                    <th class="px-4 py-3">Customer & PIN</th>
                    <th class="px-4 py-3">Product & SKU</th>
                    <th class="px-4 py-3">Reason & Logistics</th>
                    <th class="px-4 py-3 text-right">Qty</th>
                    <th class="px-4 py-3 text-right">Refund (₹)</th>
                    <th class="px-4 py-3">Status</th>
                    <th class="px-4 py-3 text-right">Actions</th>
                </tr>
            </thead>
            <tbody class="divide-y divide-slate-200">
                @forelse ($returns as $item)
                    <tr class="hover:bg-slate-50">
                        <td class="px-4 py-3 font-mono text-xs tabular-nums">
                            <div class="font-semibold text-slate-900">{{ $item->rma_number }}</div>
                            <div class="text-slate-500">{{ $item->order_number }}</div>
                        </td>
                        <td class="px-4 py-3">
                            <div class="font-medium text-slate-900">{{ $item->customer_name }}</div>
                            <div class="font-mono text-xs text-slate-500">+91 {{ $item->customer_phone }} · PIN {{ $item->pickup_pincode }}</div>
                        </td>
                        <td class="px-4 py-3">
                            <div class="text-slate-900">{{ $item->product_name }}</div>
                            <div class="text-xs font-mono text-slate-500">{{ $item->product_sku }}</div>
                        </td>
                        <td class="px-4 py-3">
                            <div class="text-slate-800">{{ $item->return_reason }}</div>
                            <div class="text-xs text-slate-500">{{ $item->courier_partner }} · {{ $item->refund_mode }}</div>
                        </td>
                        <td class="px-4 py-3 text-right font-mono tabular-nums">{{ $item->quantity }}</td>
                        <td class="px-4 py-3 text-right font-mono tabular-nums">₹{{ number_format($item->refund_amount, 2) }}</td>
                        <td class="px-4 py-3 font-medium">{{ $item->status }}</td>
                        <td class="px-4 py-3 text-right whitespace-nowrap space-x-2">
                            <a href="{{ route('returns.show', $item) }}" class="text-slate-600 hover:text-slate-900">View</a>
                            @if (auth()->user()->role === 'owner' || $item->status === 'Pending')
                                <a href="{{ route('returns.edit', $item) }}" class="text-blue-700 hover:text-blue-900">Edit</a>
                                <form method="POST" action="{{ route('returns.destroy', $item) }}" class="inline">
                                    @csrf
                                    @method('DELETE')
                                    <button type="submit" class="text-red-600 hover:text-red-800">Delete</button>
                                </form>
                            @endif
                        </td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="8" class="px-4 py-12 text-center text-slate-500">
                            No order return records found.
                            <a href="{{ route('returns.create') }}" class="text-blue-700 font-medium underline ml-1">Create the first return</a>
                        </td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    </div>

    <div class="mt-4">
        {{ $returns->links() }}
    </div>
@endsection
`,
  },
  {
    path: 'resources/views/order_returns/_form.blade.php',
    label: 'order_returns/_form.blade.php',
    category: 'Blade Views',
    language: 'blade',
    content: `@if ($errors->any())
    <div class="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p class="font-semibold mb-2">Please fix the following validation errors:</p>
        <ul class="list-disc list-inside space-y-1">
            @foreach ($errors->all() as $error)
                <li>{{ $error }}</li>
            @endforeach
        </ul>
    </div>
@endif

<div class="grid grid-cols-1 md:grid-cols-2 gap-5">
    <div>
        <label for="order_number" class="block text-sm font-medium text-slate-700 mb-1">Order Number *</label>
        <input id="order_number" name="order_number" type="text"
               value="{{ old('order_number', $orderReturn->order_number ?? '') }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('order_number') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('order_number')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="return_date" class="block text-sm font-medium text-slate-700 mb-1">Return Date *</label>
        <input id="return_date" name="return_date" type="date"
               value="{{ old('return_date', isset($orderReturn) ? $orderReturn->return_date->format('Y-m-d') : now()->format('Y-m-d')) }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('return_date') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('return_date')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="customer_name" class="block text-sm font-medium text-slate-700 mb-1">Customer Name *</label>
        <input id="customer_name" name="customer_name" type="text"
               value="{{ old('customer_name', $orderReturn->customer_name ?? auth()->user()->name) }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('customer_name') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('customer_name')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="customer_email" class="block text-sm font-medium text-slate-700 mb-1">Customer Email *</label>
        <input id="customer_email" name="customer_email" type="email"
               value="{{ old('customer_email', $orderReturn->customer_email ?? auth()->user()->email) }}"
               @readonly(auth()->user()->role !== 'owner')
               class="w-full rounded-lg border px-3 py-2 text-sm @error('customer_email') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('customer_email')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="customer_phone" class="block text-sm font-medium text-slate-700 mb-1">Mobile Number (+91) *</label>
        <input id="customer_phone" name="customer_phone" type="tel" maxlength="10"
               value="{{ old('customer_phone', $orderReturn->customer_phone ?? auth()->user()->phone) }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('customer_phone') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('customer_phone')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="pickup_pincode" class="block text-sm font-medium text-slate-700 mb-1">Pickup PIN Code *</label>
        <input id="pickup_pincode" name="pickup_pincode" type="text" maxlength="6"
               value="{{ old('pickup_pincode', $orderReturn->pickup_pincode ?? '') }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('pickup_pincode') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('pickup_pincode')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="product_name" class="block text-sm font-medium text-slate-700 mb-1">Product Name *</label>
        <input id="product_name" name="product_name" type="text"
               value="{{ old('product_name', $orderReturn->product_name ?? '') }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('product_name') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('product_name')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="product_sku" class="block text-sm font-medium text-slate-700 mb-1">Product SKU *</label>
        <input id="product_sku" name="product_sku" type="text"
               value="{{ old('product_sku', $orderReturn->product_sku ?? '') }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('product_sku') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('product_sku')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="quantity" class="block text-sm font-medium text-slate-700 mb-1">Return Quantity *</label>
        <input id="quantity" name="quantity" type="number" min="1" max="999"
               value="{{ old('quantity', $orderReturn->quantity ?? 1) }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('quantity') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('quantity')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="refund_amount" class="block text-sm font-medium text-slate-700 mb-1">Refund Amount (₹ INR) *</label>
        <input id="refund_amount" name="refund_amount" type="number" step="0.01" min="0"
               value="{{ old('refund_amount', $orderReturn->refund_amount ?? '0.00') }}"
               class="w-full rounded-lg border px-3 py-2 text-sm @error('refund_amount') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">
        @error('refund_amount')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="return_reason" class="block text-sm font-medium text-slate-700 mb-1">Return Reason *</label>
        <select id="return_reason" name="return_reason"
                class="w-full rounded-lg border px-3 py-2 text-sm @error('return_reason') border-red-500 @else border-slate-300 @enderror">
            <option value="">Select reason...</option>
            @foreach (\\App\\Models\\OrderReturn::REASONS as $reason)
                <option value="{{ $reason }}" @selected(old('return_reason', $orderReturn->return_reason ?? '') === $reason)>
                    {{ $reason }}
                </option>
            @endforeach
        </select>
        @error('return_reason')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="item_condition" class="block text-sm font-medium text-slate-700 mb-1">Item Condition *</label>
        <select id="item_condition" name="item_condition"
                class="w-full rounded-lg border px-3 py-2 text-sm @error('item_condition') border-red-500 @else border-slate-300 @enderror">
            <option value="">Select condition...</option>
            @foreach (\\App\\Models\\OrderReturn::CONDITIONS as $condition)
                <option value="{{ $condition }}" @selected(old('item_condition', $orderReturn->item_condition ?? '') === $condition)>
                    {{ $condition }}
                </option>
            @endforeach
        </select>
        @error('item_condition')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="resolution_type" class="block text-sm font-medium text-slate-700 mb-1">Resolution Type *</label>
        <select id="resolution_type" name="resolution_type"
                class="w-full rounded-lg border px-3 py-2 text-sm @error('resolution_type') border-red-500 @else border-slate-300 @enderror">
            @foreach (\\App\\Models\\OrderReturn::RESOLUTIONS as $resolution)
                <option value="{{ $resolution }}" @selected(old('resolution_type', $orderReturn->resolution_type ?? 'Full Refund') === $resolution)>
                    {{ $resolution }}
                </option>
            @endforeach
        </select>
        @error('resolution_type')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="refund_mode" class="block text-sm font-medium text-slate-700 mb-1">Refund Payout Mode *</label>
        <select id="refund_mode" name="refund_mode"
                class="w-full rounded-lg border px-3 py-2 text-sm @error('refund_mode') border-red-500 @else border-slate-300 @enderror">
            @foreach (\\App\\Models\\OrderReturn::REFUND_MODES as $mode)
                <option value="{{ $mode }}" @selected(old('refund_mode', $orderReturn->refund_mode ?? 'UPI Instant Refund') === $mode)>
                    {{ $mode }}
                </option>
            @endforeach
        </select>
        @error('refund_mode')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="courier_partner" class="block text-sm font-medium text-slate-700 mb-1">Reverse Pickup Courier *</label>
        <select id="courier_partner" name="courier_partner"
                class="w-full rounded-lg border px-3 py-2 text-sm @error('courier_partner') border-red-500 @else border-slate-300 @enderror">
            @foreach (\\App\\Models\\OrderReturn::COURIERS as $courier)
                <option value="{{ $courier }}" @selected(old('courier_partner', $orderReturn->courier_partner ?? 'Delhivery') === $courier)>
                    {{ $courier }}
                </option>
            @endforeach
        </select>
        @error('courier_partner')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div>
        <label for="status" class="block text-sm font-medium text-slate-700 mb-1">Status *</label>
        <select id="status" name="status"
                @disabled(auth()->user()->role !== 'owner')
                class="w-full rounded-lg border px-3 py-2 text-sm @error('status') border-red-500 @else border-slate-300 @enderror">
            @foreach (\\App\\Models\\OrderReturn::STATUSES as $st)
                <option value="{{ $st }}" @selected(old('status', $orderReturn->status ?? 'Pending') === $st)>
                    {{ $st }}
                </option>
            @endforeach
        </select>
        @error('status')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>

    <div class="md:col-span-2">
        <label for="notes" class="block text-sm font-medium text-slate-700 mb-1">
            Inspection / Rejection Notes (required if Status is Rejected)
        </label>
        <textarea id="notes" name="notes" rows="3"
                  class="w-full rounded-lg border px-3 py-2 text-sm @error('notes') border-red-500 bg-red-50/40 @else border-slate-300 @enderror">{{ old('notes', $orderReturn->notes ?? '') }}</textarea>
        @error('notes')
            <p class="mt-1 text-xs text-red-600">{{ $message }}</p>
        @enderror
    </div>
</div>
`,
  },
  {
    path: 'resources/views/order_returns/create.blade.php',
    label: 'order_returns/create.blade.php',
    category: 'Blade Views',
    language: 'blade',
    content: `@extends('layouts.app')

@section('title', 'Submit Return — ORDER RETURN')
@section('breadcrumb', 'Submit Return')

@section('content')
    <div class="bg-white border border-slate-200 rounded-lg p-6">
        <h1 class="text-xl font-semibold text-slate-900 mb-1">Submit Order Return Request</h1>
        <p class="text-sm text-slate-500 mb-6">Complete the form below to generate a new RMA record.</p>

        <form method="POST" action="{{ route('returns.store') }}">
            @csrf
            @include('order_returns._form')

            <div class="mt-6 pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
                <a href="{{ route('returns.index') }}" class="px-4 py-2 text-sm text-slate-700 hover:text-slate-900">
                    Cancel
                </a>
                <button type="submit" class="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800">
                    Create Return Request
                </button>
            </div>
        </form>
    </div>
@endsection
`,
  },
  {
    path: 'resources/views/order_returns/edit.blade.php',
    label: 'order_returns/edit.blade.php',
    category: 'Blade Views',
    language: 'blade',
    content: `@extends('layouts.app')

@section('title', "Edit {$orderReturn->rma_number} — ORDER RETURN")
@section('breadcrumb', "Edit {$orderReturn->rma_number}")

@section('content')
    <div class="bg-white border border-slate-200 rounded-lg p-6">
        <div class="flex items-center justify-between mb-6">
            <div>
                <h1 class="text-xl font-semibold text-slate-900">Edit {{ $orderReturn->rma_number }}</h1>
                <p class="text-sm text-slate-500">Order {{ $orderReturn->order_number }}</p>
            </div>
            <a href="{{ route('returns.show', $orderReturn) }}" class="text-sm text-blue-700 hover:underline">
                View Record
            </a>
        </div>

        <form method="POST" action="{{ route('returns.update', $orderReturn) }}">
            @csrf
            @method('PUT')
            @include('order_returns._form', ['orderReturn' => $orderReturn])

            <div class="mt-6 pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
                <a href="{{ route('returns.index') }}" class="px-4 py-2 text-sm text-slate-700 hover:text-slate-900">
                    Cancel
                </a>
                <button type="submit" class="px-5 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800">
                    Save Changes
                </button>
            </div>
        </form>
    </div>
@endsection
`,
  },
  {
    path: 'resources/views/order_returns/show.blade.php',
    label: 'order_returns/show.blade.php',
    category: 'Blade Views',
    language: 'blade',
    content: `@extends('layouts.app')

@section('title', "{$orderReturn->rma_number} — ORDER RETURN")
@section('breadcrumb', $orderReturn->rma_number)

@section('content')
    <div class="bg-white border border-slate-200 rounded-lg p-6">
        <div class="flex items-start justify-between pb-5 border-b border-slate-200 mb-6">
            <div>
                <h1 class="text-xl font-semibold font-mono text-slate-900">{{ $orderReturn->rma_number }}</h1>
                <p class="text-sm text-slate-500 mt-1">
                    Order {{ $orderReturn->order_number }} · Logged {{ $orderReturn->return_date->format('d M Y') }}
                </p>
            </div>
            @if (auth()->user()->role === 'owner' || $orderReturn->status === 'Pending')
                <div class="flex items-center gap-3">
                    <a href="{{ route('returns.edit', $orderReturn) }}"
                       class="px-4 py-2 text-sm font-medium border border-slate-300 rounded-lg hover:bg-slate-50">
                        Edit
                    </a>
                    <form method="POST" action="{{ route('returns.destroy', $orderReturn) }}">
                        @csrf
                        @method('DELETE')
                        <button type="submit" class="px-4 py-2 text-sm font-medium text-red-700 border border-red-200 rounded-lg hover:bg-red-50">
                            Delete
                        </button>
                    </form>
                </div>
            @endif
        </div>

        <dl class="grid grid-cols-1 md:grid-cols-3 gap-6 text-sm">
            <div>
                <dt class="text-slate-500">Customer & PIN</dt>
                <dd class="mt-1 font-medium text-slate-900">{{ $orderReturn->customer_name }}</dd>
                <dd class="text-slate-500">{{ $orderReturn->customer_email }}</dd>
                <dd class="font-mono text-xs text-slate-500">+91 {{ $orderReturn->customer_phone }} · PIN {{ $orderReturn->pickup_pincode }}</dd>
            </div>
            <div>
                <dt class="text-slate-500">Item & Courier</dt>
                <dd class="mt-1 font-medium text-slate-900">{{ $orderReturn->product_name }}</dd>
                <dd class="font-mono text-xs text-slate-500">{{ $orderReturn->product_sku }} · Qty {{ $orderReturn->quantity }}</dd>
                <dd class="text-xs text-slate-500">Pickup: {{ $orderReturn->courier_partner }}</dd>
            </div>
            <div>
                <dt class="text-slate-500">Resolution & Refund (₹)</dt>
                <dd class="mt-1 font-medium text-slate-900">{{ $orderReturn->status }} — {{ $orderReturn->resolution_type }}</dd>
                <dd class="font-mono text-slate-900">₹{{ number_format($orderReturn->refund_amount, 2) }}</dd>
                <dd class="text-xs text-slate-500">{{ $orderReturn->refund_mode }}</dd>
            </div>
            <div class="md:col-span-3 pt-4 border-t border-slate-200">
                <dt class="text-slate-500">Notes</dt>
                <dd class="mt-1 text-slate-800">{{ $orderReturn->notes ?: 'No notes recorded.' }}</dd>
            </div>
        </dl>
    </div>
@endsection
`,
  },
];
