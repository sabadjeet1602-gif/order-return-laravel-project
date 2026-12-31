import {AlertCircle, RotateCcw} from 'lucide-react';
import {useEffect, useState, type FormEvent} from 'react';
import type {AuthUser} from '../types/auth';
import {
  COURIER_PARTNERS,
  ITEM_CONDITIONS,
  REFUND_MODES,
  RESOLUTION_TYPES,
  RETURN_REASONS,
  RETURN_STATUSES,
  validateOrderReturnInput,
  type OrderReturn,
  type OrderReturnInput,
  type ValidationErrors,
} from '../types/orderReturn';

interface ReturnFormProps {
  mode: 'create' | 'edit';
  currentUser: AuthUser;
  initialRecord?: OrderReturn | null;
  onSubmit: (payload: OrderReturnInput) => Promise<{
    ok: boolean;
    errors?: ValidationErrors;
    message?: string;
  }>;
  onCancel: () => void;
}

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

function buildInitialValues(
  user: AuthUser,
  record?: OrderReturn | null
): OrderReturnInput {
  if (record) {
    return {
      order_number: record.order_number,
      customer_name: record.customer_name,
      customer_email: record.customer_email,
      customer_phone: record.customer_phone,
      pickup_pincode: record.pickup_pincode,
      product_name: record.product_name,
      product_sku: record.product_sku,
      quantity: record.quantity,
      return_reason: record.return_reason,
      item_condition: record.item_condition,
      resolution_type: record.resolution_type,
      refund_mode: record.refund_mode,
      courier_partner: record.courier_partner,
      refund_amount: record.refund_amount.toFixed(2),
      status: record.status,
      return_date: record.return_date,
      notes: record.notes,
    };
  }

  return {
    order_number: '',
    customer_name: user.role === 'client' ? user.name : '',
    customer_email: user.role === 'client' ? user.email : '',
    customer_phone: user.role === 'client' && user.phone ? user.phone : '',
    pickup_pincode: '',
    product_name: '',
    product_sku: '',
    quantity: 1,
    return_reason: '',
    item_condition: '',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'Delhivery',
    refund_amount: '0.00',
    status: 'Pending',
    return_date: getTodayDateString(),
    notes: '',
  };
}

export function ReturnForm({
  mode,
  currentUser,
  initialRecord,
  onSubmit,
  onCancel,
}: ReturnFormProps) {
  const isClient = currentUser.role === 'client';
  const [form, setForm] = useState<OrderReturnInput>(() =>
    buildInitialValues(currentUser, initialRecord)
  );
  const [errors, setErrors] = useState<ValidationErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submittedOnce, setSubmittedOnce] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setForm(buildInitialValues(currentUser, initialRecord));
    setErrors({});
    setTouched({});
    setSubmittedOnce(false);
  }, [initialRecord, mode, currentUser]);

  const handleFieldChange = (field: keyof OrderReturnInput, value: string) => {
    const nextForm = {...form, [field]: value};
    setForm(nextForm);

    if (submittedOnce || touched[field]) {
      const check = validateOrderReturnInput(nextForm);
      setErrors((prev) => {
        const next = {...prev};
        if (check.errors[field]) {
          next[field] = check.errors[field];
        } else {
          delete next[field];
        }
        if (field === 'status' || field === 'notes') {
          if (check.errors.notes) next.notes = check.errors.notes;
          else delete next.notes;
        }
        if (field === 'resolution_type' || field === 'refund_amount') {
          if (check.errors.refund_amount) next.refund_amount = check.errors.refund_amount;
          else delete next.refund_amount;
        }
        return next;
      });
    }
  };

  const handleFieldBlur = (field: keyof OrderReturnInput) => {
    setTouched((prev) => ({...prev, [field]: true}));
    const check = validateOrderReturnInput(form);
    setErrors((prev) => {
      const next = {...prev};
      if (check.errors[field]) {
        next[field] = check.errors[field];
      } else {
        delete next[field];
      }
      return next;
    });
  };

  const handleFillSample = () => {
    const sample: OrderReturnInput = {
      order_number: 'ORD-IN-48512',
      customer_name: isClient ? currentUser.name : 'Aarav Sharma',
      customer_email: isClient ? currentUser.email : 'aarav.sharma@example.in',
      customer_phone: isClient && currentUser.phone ? currentUser.phone : '9820112233',
      pickup_pincode: '400001',
      product_name: 'USB-C Studio Monitor Hub',
      product_sku: 'HUB-USBC-88',
      quantity: 1,
      return_reason: 'Defective Item',
      item_condition: 'Defective',
      resolution_type: 'Full Refund',
      refund_mode: 'UPI Instant Refund',
      courier_partner: 'Delhivery',
      refund_amount: '4299.00',
      status: 'Pending',
      return_date: getTodayDateString(),
      notes: 'HDMI output port drops signal after 5 minutes; reverse pickup scheduled from Nariman Point, Mumbai.',
    };
    setForm(sample);
    setErrors({});
    setTouched({});
    setSubmittedOnce(false);
  };

  const handleTriggerValidationDemo = () => {
    const invalidSample: OrderReturnInput = {
      order_number: 'A!',
      customer_name: 'J',
      customer_email: isClient ? currentUser.email : 'not-an-email',
      customer_phone: '12345',
      pickup_pincode: '00421',
      product_name: '',
      product_sku: 'bad sku spaces',
      quantity: 0,
      return_reason: '',
      item_condition: '',
      resolution_type: 'Full Refund',
      refund_mode: 'UPI Instant Refund',
      courier_partner: 'Delhivery',
      refund_amount: '0.00',
      status: isClient ? 'Pending' : 'Rejected',
      return_date: getTodayDateString(),
      notes: '',
    };
    setForm(invalidSample);
    setSubmittedOnce(true);
    const check = validateOrderReturnInput(invalidSample);
    setErrors(check.errors);
  };

  const handleReset = () => {
    setForm(buildInitialValues(currentUser, initialRecord));
    setErrors({});
    setTouched({});
    setSubmittedOnce(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmittedOnce(true);

    const check = validateOrderReturnInput(form);
    if (!check.valid) {
      setErrors(check.errors);
      return;
    }

    setSubmitting(true);
    try {
      const response = await onSubmit(form);
      if (!response.ok) {
        setErrors(
          response.errors ?? {
            general: [response.message || 'Unable to save order return record.'],
          }
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  const errorMessagesList = Object.values(errors).flat().filter(Boolean) as string[];

  const inputBaseClass = (field: keyof OrderReturnInput, locked = false) =>
    `w-full rounded-lg border px-3 py-2 text-sm placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
      locked
        ? 'border-slate-200 bg-slate-100 text-slate-600 cursor-not-allowed'
        : errors[field]?.length
        ? 'border-red-500 bg-red-50/40 text-slate-900 focus:border-red-600 focus:ring-red-200'
        : 'border-slate-300 bg-white text-slate-900 focus:border-blue-600 focus:ring-blue-100'
    }`;

  return (
    <div className="bg-white border border-slate-200 rounded-lg">
      <div className="px-6 py-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl font-semibold text-slate-900">
            {mode === 'create'
              ? 'Submit Order Return Request'
              : `Edit Return ${initialRecord?.rma_number ?? ''}`}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {mode === 'create'
              ? 'Create a validated RMA record with Indian pickup PIN code, courier, and ₹ refund mode.'
              : `Update fields for Order ${initialRecord?.order_number ?? ''}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'create' && (
            <>
              <button
                type="button"
                onClick={handleFillSample}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap"
              >
                Fill Sample Data
              </button>
              <button
                type="button"
                onClick={handleTriggerValidationDemo}
                className="px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 hover:bg-amber-100 rounded-md transition-colors whitespace-nowrap"
              >
                Preview Validation Errors
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 rounded-md transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="p-6">
        {errorMessagesList.length > 0 && (
          <div
            role="alert"
            className="mb-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"
          >
            <div className="flex items-center gap-2 font-semibold text-red-900 mb-2">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>
                Please correct {errorMessagesList.length} validation{' '}
                {errorMessagesList.length === 1 ? 'error' : 'errors'} before submitting:
              </span>
            </div>
            <ul className="list-disc list-inside space-y-1 text-xs text-red-700">
              {errorMessagesList.map((msg, idx) => (
                <li key={`${msg}-${idx}`}>{msg}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="order_number"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Order Number <span className="text-red-600">*</span>
            </label>
            <input
              id="order_number"
              name="order_number"
              type="text"
              placeholder="e.g. ORD-IN-48512"
              value={form.order_number}
              onChange={(e) => handleFieldChange('order_number', e.target.value)}
              onBlur={() => handleFieldBlur('order_number')}
              aria-invalid={Boolean(errors.order_number?.length)}
              aria-describedby={errors.order_number ? 'order_number-error' : undefined}
              className={`${inputBaseClass('order_number')} font-mono`}
            />
            {errors.order_number?.[0] && (
              <p id="order_number-error" className="mt-1.5 text-xs text-red-600">
                {errors.order_number[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="return_date"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Return Date <span className="text-red-600">*</span>
            </label>
            <input
              id="return_date"
              name="return_date"
              type="date"
              value={form.return_date}
              onChange={(e) => handleFieldChange('return_date', e.target.value)}
              onBlur={() => handleFieldBlur('return_date')}
              aria-invalid={Boolean(errors.return_date?.length)}
              aria-describedby={errors.return_date ? 'return_date-error' : undefined}
              className={`${inputBaseClass('return_date')} font-mono tabular-nums`}
            />
            {errors.return_date?.[0] && (
              <p id="return_date-error" className="mt-1.5 text-xs text-red-600">
                {errors.return_date[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="customer_name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Customer Name <span className="text-red-600">*</span>
            </label>
            <input
              id="customer_name"
              name="customer_name"
              type="text"
              placeholder="e.g. Aarav Sharma"
              value={form.customer_name}
              onChange={(e) => handleFieldChange('customer_name', e.target.value)}
              onBlur={() => handleFieldBlur('customer_name')}
              aria-invalid={Boolean(errors.customer_name?.length)}
              aria-describedby={errors.customer_name ? 'customer_name-error' : undefined}
              className={inputBaseClass('customer_name')}
            />
            {errors.customer_name?.[0] && (
              <p id="customer_name-error" className="mt-1.5 text-xs text-red-600">
                {errors.customer_name[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="customer_email"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Customer Email <span className="text-red-600">*</span>
            </label>
            <input
              id="customer_email"
              name="customer_email"
              type="email"
              readOnly={isClient}
              placeholder="customer@example.in"
              value={form.customer_email}
              onChange={(e) => handleFieldChange('customer_email', e.target.value)}
              onBlur={() => handleFieldBlur('customer_email')}
              aria-invalid={Boolean(errors.customer_email?.length)}
              aria-describedby={errors.customer_email ? 'customer_email-error' : undefined}
              className={inputBaseClass('customer_email', isClient)}
            />
            {errors.customer_email?.[0] && (
              <p id="customer_email-error" className="mt-1.5 text-xs text-red-600">
                {errors.customer_email[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="customer_phone"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Mobile Number (+91) <span className="text-red-600">*</span>
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 text-xs font-mono font-medium text-slate-600 select-none">
                +91
              </span>
              <input
                id="customer_phone"
                name="customer_phone"
                type="tel"
                inputMode="numeric"
                maxLength={10}
                placeholder="9820112233"
                value={form.customer_phone}
                onChange={(e) => handleFieldChange('customer_phone', e.target.value)}
                onBlur={() => handleFieldBlur('customer_phone')}
                aria-invalid={Boolean(errors.customer_phone?.length)}
                aria-describedby={errors.customer_phone ? 'customer_phone-error' : undefined}
                className={`w-full rounded-r-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                  errors.customer_phone?.length
                    ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                    : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                }`}
              />
            </div>
            {errors.customer_phone?.[0] && (
              <p id="customer_phone-error" className="mt-1.5 text-xs text-red-600">
                {errors.customer_phone[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="pickup_pincode"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Pickup PIN Code <span className="text-red-600">*</span>
            </label>
            <input
              id="pickup_pincode"
              name="pickup_pincode"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="e.g. 400001"
              value={form.pickup_pincode}
              onChange={(e) => handleFieldChange('pickup_pincode', e.target.value)}
              onBlur={() => handleFieldBlur('pickup_pincode')}
              aria-invalid={Boolean(errors.pickup_pincode?.length)}
              aria-describedby={errors.pickup_pincode ? 'pickup_pincode-error' : undefined}
              className={`${inputBaseClass('pickup_pincode')} font-mono tabular-nums`}
            />
            {errors.pickup_pincode?.[0] && (
              <p id="pickup_pincode-error" className="mt-1.5 text-xs text-red-600">
                {errors.pickup_pincode[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="product_name"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Product Name <span className="text-red-600">*</span>
            </label>
            <input
              id="product_name"
              name="product_name"
              type="text"
              placeholder="Returned item title"
              value={form.product_name}
              onChange={(e) => handleFieldChange('product_name', e.target.value)}
              onBlur={() => handleFieldBlur('product_name')}
              aria-invalid={Boolean(errors.product_name?.length)}
              aria-describedby={errors.product_name ? 'product_name-error' : undefined}
              className={inputBaseClass('product_name')}
            />
            {errors.product_name?.[0] && (
              <p id="product_name-error" className="mt-1.5 text-xs text-red-600">
                {errors.product_name[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="product_sku"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Product SKU <span className="text-red-600">*</span>
            </label>
            <input
              id="product_sku"
              name="product_sku"
              type="text"
              placeholder="e.g. HUB-USBC-88"
              value={form.product_sku}
              onChange={(e) => handleFieldChange('product_sku', e.target.value)}
              onBlur={() => handleFieldBlur('product_sku')}
              aria-invalid={Boolean(errors.product_sku?.length)}
              aria-describedby={errors.product_sku ? 'product_sku-error' : undefined}
              className={`${inputBaseClass('product_sku')} font-mono`}
            />
            {errors.product_sku?.[0] && (
              <p id="product_sku-error" className="mt-1.5 text-xs text-red-600">
                {errors.product_sku[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="quantity"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Return Quantity <span className="text-red-600">*</span>
            </label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min={1}
              max={999}
              step={1}
              value={form.quantity}
              onChange={(e) => handleFieldChange('quantity', e.target.value)}
              onBlur={() => handleFieldBlur('quantity')}
              aria-invalid={Boolean(errors.quantity?.length)}
              aria-describedby={errors.quantity ? 'quantity-error' : undefined}
              className={`${inputBaseClass('quantity')} font-mono tabular-nums`}
            />
            {errors.quantity?.[0] && (
              <p id="quantity-error" className="mt-1.5 text-xs text-red-600">
                {errors.quantity[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="refund_amount"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Refund Amount (₹ INR) <span className="text-red-600">*</span>
            </label>
            <div className="flex">
              <span className="inline-flex items-center px-3 rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 text-sm font-mono font-semibold text-slate-700 select-none">
                ₹
              </span>
              <input
                id="refund_amount"
                name="refund_amount"
                type="number"
                min={0}
                max={999999.99}
                step="0.01"
                value={form.refund_amount}
                onChange={(e) => handleFieldChange('refund_amount', e.target.value)}
                onBlur={() => handleFieldBlur('refund_amount')}
                aria-invalid={Boolean(errors.refund_amount?.length)}
                aria-describedby={errors.refund_amount ? 'refund_amount-error' : undefined}
                className={`w-full rounded-r-lg border px-3 py-2 text-sm font-mono tabular-nums text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-2 ${
                  errors.refund_amount?.length
                    ? 'border-red-500 bg-red-50/40 focus:border-red-600 focus:ring-red-200'
                    : 'border-slate-300 bg-white focus:border-blue-600 focus:ring-blue-100'
                }`}
              />
            </div>
            {errors.refund_amount?.[0] && (
              <p id="refund_amount-error" className="mt-1.5 text-xs text-red-600">
                {errors.refund_amount[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="return_reason"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Return Reason <span className="text-red-600">*</span>
            </label>
            <select
              id="return_reason"
              name="return_reason"
              value={form.return_reason}
              onChange={(e) => handleFieldChange('return_reason', e.target.value)}
              onBlur={() => handleFieldBlur('return_reason')}
              aria-invalid={Boolean(errors.return_reason?.length)}
              aria-describedby={errors.return_reason ? 'return_reason-error' : undefined}
              className={inputBaseClass('return_reason')}
            >
              <option value="">Select return reason...</option>
              {RETURN_REASONS.map((reason) => (
                <option key={reason} value={reason}>
                  {reason}
                </option>
              ))}
            </select>
            {errors.return_reason?.[0] && (
              <p id="return_reason-error" className="mt-1.5 text-xs text-red-600">
                {errors.return_reason[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="item_condition"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Item Condition <span className="text-red-600">*</span>
            </label>
            <select
              id="item_condition"
              name="item_condition"
              value={form.item_condition}
              onChange={(e) => handleFieldChange('item_condition', e.target.value)}
              onBlur={() => handleFieldBlur('item_condition')}
              aria-invalid={Boolean(errors.item_condition?.length)}
              aria-describedby={errors.item_condition ? 'item_condition-error' : undefined}
              className={inputBaseClass('item_condition')}
            >
              <option value="">Select item condition...</option>
              {ITEM_CONDITIONS.map((cond) => (
                <option key={cond} value={cond}>
                  {cond}
                </option>
              ))}
            </select>
            {errors.item_condition?.[0] && (
              <p id="item_condition-error" className="mt-1.5 text-xs text-red-600">
                {errors.item_condition[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="resolution_type"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Resolution Type <span className="text-red-600">*</span>
            </label>
            <select
              id="resolution_type"
              name="resolution_type"
              value={form.resolution_type}
              onChange={(e) => handleFieldChange('resolution_type', e.target.value)}
              onBlur={() => handleFieldBlur('resolution_type')}
              aria-invalid={Boolean(errors.resolution_type?.length)}
              aria-describedby={errors.resolution_type ? 'resolution_type-error' : undefined}
              className={inputBaseClass('resolution_type')}
            >
              {RESOLUTION_TYPES.map((resType) => (
                <option key={resType} value={resType}>
                  {resType}
                </option>
              ))}
            </select>
            {errors.resolution_type?.[0] && (
              <p id="resolution_type-error" className="mt-1.5 text-xs text-red-600">
                {errors.resolution_type[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="refund_mode"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Refund Payout Mode <span className="text-red-600">*</span>
            </label>
            <select
              id="refund_mode"
              name="refund_mode"
              value={form.refund_mode}
              onChange={(e) => handleFieldChange('refund_mode', e.target.value)}
              onBlur={() => handleFieldBlur('refund_mode')}
              aria-invalid={Boolean(errors.refund_mode?.length)}
              aria-describedby={errors.refund_mode ? 'refund_mode-error' : undefined}
              className={inputBaseClass('refund_mode')}
            >
              {REFUND_MODES.map((rm) => (
                <option key={rm} value={rm}>
                  {rm}
                </option>
              ))}
            </select>
            {errors.refund_mode?.[0] && (
              <p id="refund_mode-error" className="mt-1.5 text-xs text-red-600">
                {errors.refund_mode[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="courier_partner"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Reverse Pickup Courier <span className="text-red-600">*</span>
            </label>
            <select
              id="courier_partner"
              name="courier_partner"
              value={form.courier_partner}
              onChange={(e) => handleFieldChange('courier_partner', e.target.value)}
              onBlur={() => handleFieldBlur('courier_partner')}
              aria-invalid={Boolean(errors.courier_partner?.length)}
              aria-describedby={errors.courier_partner ? 'courier_partner-error' : undefined}
              className={inputBaseClass('courier_partner')}
            >
              {COURIER_PARTNERS.map((cp) => (
                <option key={cp} value={cp}>
                  {cp}
                </option>
              ))}
            </select>
            {errors.courier_partner?.[0] && (
              <p id="courier_partner-error" className="mt-1.5 text-xs text-red-600">
                {errors.courier_partner[0]}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="status"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Workflow Status <span className="text-red-600">*</span>
            </label>
            <select
              id="status"
              name="status"
              disabled={isClient}
              value={form.status}
              onChange={(e) => handleFieldChange('status', e.target.value)}
              onBlur={() => handleFieldBlur('status')}
              aria-invalid={Boolean(errors.status?.length)}
              aria-describedby={errors.status ? 'status-error' : undefined}
              className={inputBaseClass('status', isClient)}
            >
              {RETURN_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
            {isClient && (
              <p className="mt-1 text-xs text-slate-500">
                Status starts as Pending and is updated by the store owner.
              </p>
            )}
            {errors.status?.[0] && (
              <p id="status-error" className="mt-1.5 text-xs text-red-600">
                {errors.status[0]}
              </p>
            )}
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="notes" className="block text-sm font-medium text-slate-700">
                Inspection / Rejection Notes{' '}
                {form.status === 'Rejected' && <span className="text-red-600">*</span>}
              </label>
              <span className="font-mono text-xs tabular-nums text-slate-400">
                {form.notes.length}/500
              </span>
            </div>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              maxLength={500}
              placeholder={
                form.status === 'Rejected'
                  ? 'Required: Explain why this return request was rejected...'
                  : 'Optional warehouse inspection notes, courier AWB number, or GST credit note remarks...'
              }
              value={form.notes}
              onChange={(e) => handleFieldChange('notes', e.target.value)}
              onBlur={() => handleFieldBlur('notes')}
              aria-invalid={Boolean(errors.notes?.length)}
              aria-describedby={errors.notes ? 'notes-error' : undefined}
              className={inputBaseClass('notes')}
            />
            {errors.notes?.[0] && (
              <p id="notes-error" className="mt-1.5 text-xs text-red-600">
                {errors.notes[0]}
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {submitting
              ? mode === 'create'
                ? 'Creating...'
                : 'Saving...'
              : mode === 'create'
              ? 'Create Return Request'
              : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
