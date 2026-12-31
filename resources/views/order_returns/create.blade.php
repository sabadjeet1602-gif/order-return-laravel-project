@extends('layouts.app')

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
