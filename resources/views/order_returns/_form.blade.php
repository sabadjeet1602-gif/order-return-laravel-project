@if ($errors->any())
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
            @foreach (\App\Models\OrderReturn::REASONS as $reason)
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
            @foreach (\App\Models\OrderReturn::CONDITIONS as $condition)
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
            @foreach (\App\Models\OrderReturn::RESOLUTIONS as $resolution)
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
            @foreach (\App\Models\OrderReturn::REFUND_MODES as $mode)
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
            @foreach (\App\Models\OrderReturn::COURIERS as $courier)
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
            @foreach (\App\Models\OrderReturn::STATUSES as $st)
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
