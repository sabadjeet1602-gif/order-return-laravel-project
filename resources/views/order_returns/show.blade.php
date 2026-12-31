@extends('layouts.app')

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
