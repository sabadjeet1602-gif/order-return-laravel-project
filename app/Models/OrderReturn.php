<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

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
