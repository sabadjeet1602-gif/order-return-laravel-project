<?php

namespace App\Http\Requests;

use App\Models\OrderReturn;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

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
            'customer_phone' => ['required', 'regex:/^[6-9]\d{9}$/'],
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
