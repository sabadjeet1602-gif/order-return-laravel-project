@extends('layouts.app')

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
            @foreach (\App\Models\OrderReturn::STATUSES as $st)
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
