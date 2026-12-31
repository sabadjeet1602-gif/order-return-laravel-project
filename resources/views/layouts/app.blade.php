<!DOCTYPE html>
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
