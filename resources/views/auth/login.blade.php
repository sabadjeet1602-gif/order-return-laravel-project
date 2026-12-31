<!DOCTYPE html>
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
