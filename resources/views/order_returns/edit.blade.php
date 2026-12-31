@extends('layouts.app')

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
