<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('order_returns', function (Blueprint $table) {
            $table->id();
            $table->string('rma_number', 24)->unique();
            $table->string('order_number', 30)->index();
            $table->string('customer_name', 80);
            $table->string('customer_email', 120)->index();
            $table->string('customer_phone', 15);
            $table->string('pickup_pincode', 6);
            $table->string('product_name', 120);
            $table->string('product_sku', 40);
            $table->unsignedSmallInteger('quantity')->default(1);
            $table->string('return_reason', 60);
            $table->string('item_condition', 40);
            $table->string('resolution_type', 40);
            $table->string('refund_mode', 60);
            $table->string('courier_partner', 40);
            $table->decimal('refund_amount', 10, 2)->default(0);
            $table->string('status', 30)->default('Pending')->index();
            $table->date('return_date');
            $table->text('notes')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('order_returns');
    }
};
