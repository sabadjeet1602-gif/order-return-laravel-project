<?php

namespace App\Http\Controllers;

use App\Http\Requests\OrderReturnRequest;
use App\Models\OrderReturn;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\View\View;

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
