export const RETURN_REASONS = [
  'Damaged in Transit',
  'Defective Item',
  'Wrong Item Sent',
  'Size or Fit Issue',
  'Missing Parts',
  'Changed Mind',
] as const;

export const ITEM_CONDITIONS = [
  'Unopened',
  'Opened - Like New',
  'Damaged',
  'Defective',
] as const;

export const RESOLUTION_TYPES = [
  'Full Refund',
  'Store Credit',
  'Replacement',
  'Repair',
] as const;

export const REFUND_MODES = [
  'UPI Instant Refund',
  'Original Payment (Card/NetBanking)',
  'Bank Transfer (NEFT/IMPS)',
  'Store Credit Wallet',
] as const;

export const COURIER_PARTNERS = [
  'Delhivery',
  'Blue Dart',
  'DTDC',
  'Xpressbees',
  'Ecom Express',
  'India Post',
] as const;

export const RETURN_STATUSES = [
  'Pending',
  'Approved',
  'Inspecting',
  'Refunded',
  'Rejected',
] as const;

export type ReturnReason = (typeof RETURN_REASONS)[number];
export type ItemCondition = (typeof ITEM_CONDITIONS)[number];
export type ResolutionType = (typeof RESOLUTION_TYPES)[number];
export type RefundMode = (typeof REFUND_MODES)[number];
export type CourierPartner = (typeof COURIER_PARTNERS)[number];
export type ReturnStatus = (typeof RETURN_STATUSES)[number];

export interface OrderReturn {
  id: number;
  rma_number: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  pickup_pincode: string;
  product_name: string;
  product_sku: string;
  quantity: number;
  return_reason: ReturnReason;
  item_condition: ItemCondition;
  resolution_type: ResolutionType;
  refund_mode: RefundMode;
  courier_partner: CourierPartner;
  refund_amount: number;
  status: ReturnStatus;
  return_date: string;
  notes: string;
  created_at: string;
  updated_at: string;
}

export interface OrderReturnInput {
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  pickup_pincode: string;
  product_name: string;
  product_sku: string;
  quantity: string | number;
  return_reason: string;
  item_condition: string;
  resolution_type: string;
  refund_mode: string;
  courier_partner: string;
  refund_amount: string | number;
  status: string;
  return_date: string;
  notes: string;
}

export type ValidationErrors = Partial<Record<keyof OrderReturnInput | 'general', string[]>>;

export interface ValidationRuleDoc {
  field: keyof OrderReturnInput;
  label: string;
  laravelRules: string;
  description: string;
  exampleError: string;
}

export function formatINR(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const VALIDATION_RULE_DOCS: ValidationRuleDoc[] = [
  {
    field: 'order_number',
    label: 'Order Number',
    laravelRules: 'required|string|min:4|max:30|regex:/^[A-Za-z0-9-]+$/',
    description: 'Storefront order identifier (e.g. ORD-IN-48291) using letters, numbers, and hyphens.',
    exampleError: 'The order number field is required.',
  },
  {
    field: 'customer_name',
    label: 'Customer Name',
    laravelRules: 'required|string|min:2|max:80',
    description: 'Full name of the customer initiating the return.',
    exampleError: 'The customer name must be at least 2 characters.',
  },
  {
    field: 'customer_email',
    label: 'Customer Email',
    laravelRules: 'required|email:rfc|max:120',
    description: 'Valid email address for RMA confirmation and GST credit note.',
    exampleError: 'The customer email must be a valid email address.',
  },
  {
    field: 'customer_phone',
    label: 'Mobile Number (+91)',
    laravelRules: 'required|regex:/^[6-9]\\d{9}$/',
    description: '10-digit Indian mobile number starting with 6, 7, 8, or 9 for pickup OTP & SMS.',
    exampleError: 'The customer phone must be a valid 10-digit Indian mobile number.',
  },
  {
    field: 'pickup_pincode',
    label: 'Pickup PIN Code',
    laravelRules: 'required|regex:/^[1-9][0-9]{5}$/',
    description: '6-digit Indian postal PIN code for reverse courier pickup.',
    exampleError: 'The pickup pincode must be a valid 6-digit Indian PIN code.',
  },
  {
    field: 'product_name',
    label: 'Product Name',
    laravelRules: 'required|string|min:2|max:120',
    description: 'Name of the returned item as listed on the GST tax invoice.',
    exampleError: 'The product name field is required.',
  },
  {
    field: 'product_sku',
    label: 'Product SKU',
    laravelRules: 'required|string|min:2|max:40|regex:/^[A-Za-z0-9_-]+$/',
    description: 'Warehouse SKU code containing letters, numbers, hyphens, or underscores.',
    exampleError: 'The product sku format is invalid.',
  },
  {
    field: 'quantity',
    label: 'Return Quantity',
    laravelRules: 'required|integer|min:1|max:999',
    description: 'Whole number of units being returned (between 1 and 999).',
    exampleError: 'The quantity must be at least 1.',
  },
  {
    field: 'return_reason',
    label: 'Return Reason',
    laravelRules: 'required|in:Damaged in Transit,Defective Item,Wrong Item Sent,...',
    description: 'Standardized root cause selected from the approved return reason list.',
    exampleError: 'The selected return reason is invalid.',
  },
  {
    field: 'item_condition',
    label: 'Item Condition',
    laravelRules: 'required|in:Unopened,Opened - Like New,Damaged,Defective',
    description: 'Physical inspection condition reported by customer or pickup executive.',
    exampleError: 'The item condition field is required.',
  },
  {
    field: 'resolution_type',
    label: 'Resolution Type',
    laravelRules: 'required|in:Full Refund,Store Credit,Replacement,Repair',
    description: 'Requested financial or fulfillment resolution for the return.',
    exampleError: 'The selected resolution type is invalid.',
  },
  {
    field: 'refund_mode',
    label: 'Refund Payout Mode',
    laravelRules: 'required|in:UPI Instant Refund,Original Payment (Card/NetBanking),Bank Transfer (NEFT/IMPS),Store Credit Wallet',
    description: 'Preferred Indian payout rail for settling approved refunds.',
    exampleError: 'The selected refund mode is invalid.',
  },
  {
    field: 'courier_partner',
    label: 'Reverse Courier Partner',
    laravelRules: 'required|in:Delhivery,Blue Dart,DTDC,Xpressbees,Ecom Express,India Post',
    description: 'Assigned logistics carrier for reverse pickup from the customer PIN code.',
    exampleError: 'The selected courier partner is invalid.',
  },
  {
    field: 'refund_amount',
    label: 'Refund Amount (₹)',
    laravelRules: 'required|numeric|min:1 (or min:0 for Replacement/Repair)|max:999999.99',
    description: 'Refund value in Indian Rupees (₹). Must be at least ₹1.00 for Full Refund or Store Credit.',
    exampleError: 'The refund amount must be at least ₹1.00 for Full Refund.',
  },
  {
    field: 'status',
    label: 'Workflow Status',
    laravelRules: 'required|in:Pending,Approved,Inspecting,Refunded,Rejected',
    description: 'Current portal processing stage for the RMA record.',
    exampleError: 'The selected status is invalid.',
  },
  {
    field: 'return_date',
    label: 'Return Date',
    laravelRules: 'required|date_format:Y-m-d',
    description: 'Date the return request was logged or received (YYYY-MM-DD).',
    exampleError: 'The return date does not match the format Y-m-d.',
  },
  {
    field: 'notes',
    label: 'Inspection / Rejection Notes',
    laravelRules: 'required_if:status,Rejected|nullable|string|max:500',
    description: 'Optional remarks; mandatory whenever the return status is set to Rejected.',
    exampleError: 'The notes field is required when status is Rejected.',
  },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_IN_REGEX = /^[6-9]\d{9}$/;
const PINCODE_IN_REGEX = /^[1-9][0-9]{5}$/;
const ORDER_NUM_REGEX = /^[A-Za-z0-9-]+$/;
const SKU_REGEX = /^[A-Za-z0-9_-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function validateOrderReturnInput(input: OrderReturnInput): {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: {
    order_number: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    pickup_pincode: string;
    product_name: string;
    product_sku: string;
    quantity: number;
    return_reason: ReturnReason;
    item_condition: ItemCondition;
    resolution_type: ResolutionType;
    refund_mode: RefundMode;
    courier_partner: CourierPartner;
    refund_amount: number;
    status: ReturnStatus;
    return_date: string;
    notes: string;
  };
} {
  const errors: ValidationErrors = {};

  const addError = (field: keyof OrderReturnInput, message: string) => {
    if (!errors[field]) {
      errors[field] = [];
    }
    errors[field]!.push(message);
  };

  const orderNumber = String(input.order_number ?? '').trim();
  const customerName = String(input.customer_name ?? '').trim();
  const customerEmail = String(input.customer_email ?? '').trim();
  const rawPhone = String(input.customer_phone ?? '')
    .trim()
    .replace(/^\+91[\s-]?/, '')
    .replace(/[\s-]/g, '');
  const pickupPincode = String(input.pickup_pincode ?? '').trim();
  const productName = String(input.product_name ?? '').trim();
  const productSku = String(input.product_sku ?? '').trim();
  const returnReason = String(input.return_reason ?? '').trim();
  const itemCondition = String(input.item_condition ?? '').trim();
  const resolutionType = String(input.resolution_type ?? '').trim();
  const refundMode = String(input.refund_mode ?? '').trim();
  const courierPartner = String(input.courier_partner ?? '').trim();
  const status = String(input.status ?? '').trim();
  const returnDate = String(input.return_date ?? '').trim();
  const notes = String(input.notes ?? '').trim();

  if (!orderNumber) {
    addError('order_number', 'The order number field is required.');
  } else if (orderNumber.length < 4) {
    addError('order_number', 'The order number must be at least 4 characters.');
  } else if (orderNumber.length > 30) {
    addError('order_number', 'The order number must not be greater than 30 characters.');
  } else if (!ORDER_NUM_REGEX.test(orderNumber)) {
    addError('order_number', 'The order number may only contain letters, numbers, and hyphens.');
  }

  if (!customerName) {
    addError('customer_name', 'The customer name field is required.');
  } else if (customerName.length < 2) {
    addError('customer_name', 'The customer name must be at least 2 characters.');
  } else if (customerName.length > 80) {
    addError('customer_name', 'The customer name must not be greater than 80 characters.');
  }

  if (!customerEmail) {
    addError('customer_email', 'The customer email field is required.');
  } else if (customerEmail.length > 120) {
    addError('customer_email', 'The customer email must not be greater than 120 characters.');
  } else if (!EMAIL_REGEX.test(customerEmail)) {
    addError('customer_email', 'The customer email must be a valid email address.');
  }

  if (!rawPhone) {
    addError('customer_phone', 'The mobile number field is required.');
  } else if (!PHONE_IN_REGEX.test(rawPhone)) {
    addError('customer_phone', 'The mobile number must be a valid 10-digit Indian number starting with 6-9.');
  }

  if (!pickupPincode) {
    addError('pickup_pincode', 'The pickup PIN code field is required.');
  } else if (!PINCODE_IN_REGEX.test(pickupPincode)) {
    addError('pickup_pincode', 'The pickup PIN code must be a valid 6-digit Indian postal PIN code.');
  }

  if (!productName) {
    addError('product_name', 'The product name field is required.');
  } else if (productName.length < 2) {
    addError('product_name', 'The product name must be at least 2 characters.');
  } else if (productName.length > 120) {
    addError('product_name', 'The product name must not be greater than 120 characters.');
  }

  if (!productSku) {
    addError('product_sku', 'The product sku field is required.');
  } else if (productSku.length < 2 || productSku.length > 40) {
    addError('product_sku', 'The product sku must be between 2 and 40 characters.');
  } else if (!SKU_REGEX.test(productSku)) {
    addError('product_sku', 'The product sku may only contain letters, numbers, hyphens, and underscores.');
  }

  const rawQty = String(input.quantity ?? '').trim();
  const parsedQty = Number(rawQty);
  if (!rawQty) {
    addError('quantity', 'The quantity field is required.');
  } else if (!Number.isInteger(parsedQty)) {
    addError('quantity', 'The quantity must be a whole integer.');
  } else if (parsedQty < 1) {
    addError('quantity', 'The quantity must be at least 1.');
  } else if (parsedQty > 999) {
    addError('quantity', 'The quantity must not be greater than 999.');
  }

  if (!returnReason) {
    addError('return_reason', 'The return reason field is required.');
  } else if (!(RETURN_REASONS as readonly string[]).includes(returnReason)) {
    addError('return_reason', 'The selected return reason is invalid.');
  }

  if (!itemCondition) {
    addError('item_condition', 'The item condition field is required.');
  } else if (!(ITEM_CONDITIONS as readonly string[]).includes(itemCondition)) {
    addError('item_condition', 'The selected item condition is invalid.');
  }

  if (!resolutionType) {
    addError('resolution_type', 'The resolution type field is required.');
  } else if (!(RESOLUTION_TYPES as readonly string[]).includes(resolutionType)) {
    addError('resolution_type', 'The selected resolution type is invalid.');
  }

  if (!refundMode) {
    addError('refund_mode', 'The refund mode field is required.');
  } else if (!(REFUND_MODES as readonly string[]).includes(refundMode)) {
    addError('refund_mode', 'The selected refund mode is invalid.');
  }

  if (!courierPartner) {
    addError('courier_partner', 'The courier partner field is required.');
  } else if (!(COURIER_PARTNERS as readonly string[]).includes(courierPartner)) {
    addError('courier_partner', 'The selected courier partner is invalid.');
  }

  const rawRefund = String(input.refund_amount ?? '').trim();
  const parsedRefund = Number(rawRefund);
  const requiresMonetaryRefund =
    resolutionType === 'Full Refund' || resolutionType === 'Store Credit';

  if (!rawRefund) {
    addError('refund_amount', 'The refund amount field is required.');
  } else if (Number.isNaN(parsedRefund) || !Number.isFinite(parsedRefund)) {
    addError('refund_amount', 'The refund amount must be a valid number.');
  } else if (requiresMonetaryRefund && parsedRefund < 1) {
    addError(
      'refund_amount',
      `The refund amount must be at least ₹1.00 when resolution type is ${resolutionType}.`
    );
  } else if (parsedRefund < 0) {
    addError('refund_amount', 'The refund amount must be at least ₹0.');
  } else if (parsedRefund > 999999.99) {
    addError('refund_amount', 'The refund amount must not exceed ₹9,99,999.99.');
  }

  if (!status) {
    addError('status', 'The status field is required.');
  } else if (!(RETURN_STATUSES as readonly string[]).includes(status)) {
    addError('status', 'The selected status is invalid.');
  }

  if (!returnDate) {
    addError('return_date', 'The return date field is required.');
  } else if (!DATE_REGEX.test(returnDate)) {
    addError('return_date', 'The return date does not match the format YYYY-MM-DD.');
  } else {
    const dt = new Date(`${returnDate}T00:00:00Z`);
    if (Number.isNaN(dt.getTime()) || dt.toISOString().slice(0, 10) !== returnDate) {
      addError('return_date', 'The return date is not a valid calendar date.');
    }
  }

  if (status === 'Rejected' && !notes) {
    addError('notes', 'The notes field is required when status is Rejected.');
  } else if (notes.length > 500) {
    addError('notes', 'The notes must not be greater than 500 characters.');
  }

  const valid = Object.keys(errors).length === 0;

  return {
    valid,
    errors,
    sanitized: {
      order_number: orderNumber.toUpperCase(),
      customer_name: customerName,
      customer_email: customerEmail.toLowerCase(),
      customer_phone: rawPhone,
      pickup_pincode: pickupPincode,
      product_name: productName,
      product_sku: productSku.toUpperCase(),
      quantity: Number.isInteger(parsedQty) ? parsedQty : 1,
      return_reason: returnReason as ReturnReason,
      item_condition: itemCondition as ItemCondition,
      resolution_type: resolutionType as ResolutionType,
      refund_mode: refundMode as RefundMode,
      courier_partner: courierPartner as CourierPartner,
      refund_amount: Number.isFinite(parsedRefund) ? Math.round(parsedRefund * 100) / 100 : 0,
      status: status as ReturnStatus,
      return_date: returnDate,
      notes,
    },
  };
}
