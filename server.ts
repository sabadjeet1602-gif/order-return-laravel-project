import 'dotenv/config';
import crypto from 'crypto';
import express, {type NextFunction, type Request, type Response} from 'express';
import fs from 'fs/promises';
import JSZip from 'jszip';
import path from 'path';
import {fileURLToPath} from 'url';
import {
  RETURN_STATUSES,
  validateOrderReturnInput,
  type OrderReturn,
  type OrderReturnInput,
  type ReturnStatus,
} from './src/types/orderReturn.ts';
import type {AuthUser, UserRole} from './src/types/auth.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.resolve(DATA_DIR, 'order-returns.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'auth-store.json');

if (
  !DATA_FILE.startsWith(DATA_DIR + path.sep) ||
  !AUTH_FILE.startsWith(DATA_DIR + path.sep)
) {
  throw new Error('Invalid storage path configuration.');
}

// Session signing key from env or ephemeral in-memory random bytes
const SESSION_SECRET =
  process.env.SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface StoredOwnerCredential {
  email: string;
  name: string;
  passwordHash: string;
  createdAt: string;
}

interface StoredClientAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  createdAt: string;
}

interface AuthStore {
  owner: StoredOwnerCredential | null;
  clients: StoredClientAccount[];
}

interface AuthenticatedRequest extends Request {
  auth?: AuthUser;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_IN_REGEX = /^[6-9]\d{9}$/;

function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  return new Promise((resolve) => {
    const parts = storedHash.split(':');
    if (parts.length !== 2) {
      resolve(false);
      return;
    }
    const [salt, keyHex] = parts;
    const expectedBuffer = Buffer.from(keyHex, 'hex');
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err || derivedKey.length !== expectedBuffer.length) {
        resolve(false);
        return;
      }
      resolve(crypto.timingSafeEqual(derivedKey, expectedBuffer));
    });
  });
}

function timingSafeStringMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signSessionToken(user: AuthUser): string {
  const payload = {
    ...user,
    exp: Date.now() + 1000 * 60 * 60 * 12, // 12 hours
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf-8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): AuthUser | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');

  if (!timingSafeStringMatch(sig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf-8')) as AuthUser & {
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (parsed.role !== 'client' && parsed.role !== 'owner') return null;
    return {
      id: String(parsed.id),
      role: parsed.role as UserRole,
      name: String(parsed.name),
      email: String(parsed.email),
      phone: parsed.phone ? String(parsed.phone) : undefined,
    };
  } catch {
    return null;
  }
}

const SEED_RECORDS: OrderReturn[] = [
  {
    id: 1,
    rma_number: 'RMA-2026-0101',
    order_number: 'ORD-IN-48291',
    customer_name: 'Ananya Deshmukh',
    customer_email: 'ananya.deshmukh@example.in',
    customer_phone: '9820451290',
    pickup_pincode: '400001',
    product_name: 'ErgoDesk Dual Monitor Arm',
    product_sku: 'ED-ARM-204',
    quantity: 1,
    return_reason: 'Damaged in Transit',
    item_condition: 'Damaged',
    resolution_type: 'Replacement',
    refund_mode: 'Original Payment (Card/NetBanking)',
    courier_partner: 'Blue Dart',
    refund_amount: 0,
    status: 'Approved',
    return_date: '2026-11-24',
    notes: 'Outer carton dented during Mumbai hub transit; replacement unit dispatched via Blue Dart.',
    created_at: '2026-11-24T09:15:00.000Z',
    updated_at: '2026-11-25T14:20:00.000Z',
  },
  {
    id: 2,
    rma_number: 'RMA-2026-0102',
    order_number: 'ORD-IN-48305',
    customer_name: 'Rohan Kulkarni',
    customer_email: 'rohan.kulkarni@techcraft.in',
    customer_phone: '9886123409',
    pickup_pincode: '560034',
    product_name: 'Keychron K8 Pro Mechanical Keyboard',
    product_sku: 'KC-K8P-BLK',
    quantity: 1,
    return_reason: 'Defective Item',
    item_condition: 'Defective',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'Delhivery',
    refund_amount: 9499.0,
    status: 'Inspecting',
    return_date: '2026-11-25',
    notes: 'USB-C port intermittent disconnection reported; Bengaluru QA bench check in progress.',
    created_at: '2026-11-25T11:42:00.000Z',
    updated_at: '2026-11-26T08:10:00.000Z',
  },
  {
    id: 3,
    rma_number: 'RMA-2026-0103',
    order_number: 'ORD-IN-48112',
    customer_name: 'Priya Nair',
    customer_email: 'priya.nair@atelierindia.co.in',
    customer_phone: '9845098712',
    pickup_pincode: '682016',
    product_name: 'Handloom Cotton Desk Mat & Organizer',
    product_sku: 'HLM-DSK-GRY',
    quantity: 2,
    return_reason: 'Wrong Item Sent',
    item_condition: 'Unopened',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'DTDC',
    refund_amount: 3490.0,
    status: 'Refunded',
    return_date: '2026-11-21',
    notes: 'Kochi warehouse shipped charcoal instead of slate grey; instant UPI refund settled.',
    created_at: '2026-11-21T16:05:00.000Z',
    updated_at: '2026-11-23T10:30:00.000Z',
  },
  {
    id: 4,
    rma_number: 'RMA-2026-0104',
    order_number: 'ORD-IN-48344',
    customer_name: 'Vikramaditya Singh',
    customer_email: 'vikram.singh@jaipurmail.in',
    customer_phone: '9910334455',
    pickup_pincode: '110016',
    product_name: 'Khadi Linen Mandarin Collar Kurta',
    product_sku: 'KHD-KRT-NVY-L',
    quantity: 1,
    return_reason: 'Size or Fit Issue',
    item_condition: 'Opened - Like New',
    resolution_type: 'Store Credit',
    refund_mode: 'Store Credit Wallet',
    courier_partner: 'Xpressbees',
    refund_amount: 2450.0,
    status: 'Pending',
    return_date: '2026-11-28',
    notes: 'Customer requested wallet credit to reorder Medium size; reverse pickup scheduled in New Delhi.',
    created_at: '2026-11-28T13:20:00.000Z',
    updated_at: '2026-11-28T13:20:00.000Z',
  },
  {
    id: 5,
    rma_number: 'RMA-2026-0105',
    order_number: 'ORD-IN-48019',
    customer_name: 'Meenakshi Sundaram',
    customer_email: 'meenakshi@chennaidesign.in',
    customer_phone: '9444112233',
    pickup_pincode: '600020',
    product_name: 'Thunderbolt 4 Pro Dock (BIS Certified)',
    product_sku: 'TB4-DOCK-IN12',
    quantity: 1,
    return_reason: 'Missing Parts',
    item_condition: 'Opened - Like New',
    resolution_type: 'Full Refund',
    refund_mode: 'Bank Transfer (NEFT/IMPS)',
    courier_partner: 'Blue Dart',
    refund_amount: 14999.0,
    status: 'Pending',
    return_date: '2026-11-29',
    notes: 'Indian 3-pin 130W power cable missing from sealed retail box.',
    created_at: '2026-11-29T09:50:00.000Z',
    updated_at: '2026-11-29T09:50:00.000Z',
  },
  {
    id: 6,
    rma_number: 'RMA-2026-0106',
    order_number: 'ORD-IN-47882',
    customer_name: 'Siddharth Chatterjee',
    customer_email: 's.chatterjee@calcuttacraft.in',
    customer_phone: '9830117788',
    pickup_pincode: '700019',
    product_name: 'Brass Filter Coffee Decoction Maker',
    product_sku: 'BFC-500-BRS',
    quantity: 1,
    return_reason: 'Changed Mind',
    item_condition: 'Damaged',
    resolution_type: 'Full Refund',
    refund_mode: 'Original Payment (Card/NetBanking)',
    courier_partner: 'India Post',
    refund_amount: 1850.0,
    status: 'Rejected',
    return_date: '2026-11-20',
    notes: 'Returned outside 15-day policy window with visible dent on upper chamber.',
    created_at: '2026-11-20T15:12:00.000Z',
    updated_at: '2026-11-22T11:04:00.000Z',
  },
  {
    id: 7,
    rma_number: 'RMA-2026-0107',
    order_number: 'ORD-IN-48380',
    customer_name: 'Kavita Krishnan',
    customer_email: 'kavita@deccansound.in',
    customer_phone: '9000776655',
    pickup_pincode: '500081',
    product_name: 'Studio Condenser Microphone',
    product_sku: 'SCM-XLR-09',
    quantity: 2,
    return_reason: 'Defective Item',
    item_condition: 'Defective',
    resolution_type: 'Repair',
    refund_mode: 'Original Payment (Card/NetBanking)',
    courier_partner: 'Ecom Express',
    refund_amount: 0,
    status: 'Inspecting',
    return_date: '2026-11-30',
    notes: 'Low gain output on channel B capsule; routed to Hyderabad service centre.',
    created_at: '2026-11-30T08:40:00.000Z',
    updated_at: '2026-11-30T10:05:00.000Z',
  },
  {
    id: 8,
    rma_number: 'RMA-2026-0108',
    order_number: 'ORD-IN-48210',
    customer_name: 'Arjun Patel',
    customer_email: 'arjun.patel@sabarmati.co.in',
    customer_phone: '9825044332',
    pickup_pincode: '380009',
    product_name: 'Architectural Brass Task Lamp',
    product_sku: 'ATL-LED-3000K',
    quantity: 1,
    return_reason: 'Damaged in Transit',
    item_condition: 'Damaged',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'Delhivery',
    refund_amount: 5750.0,
    status: 'Refunded',
    return_date: '2026-11-22',
    notes: 'Transit damage verified at Ahmedabad hub; ₹5,750.00 refunded via UPI.',
    created_at: '2026-11-22T12:00:00.000Z',
    updated_at: '2026-11-24T17:45:00.000Z',
  },
  {
    id: 9,
    rma_number: 'RMA-2026-0109',
    order_number: 'ORD-IN-49011',
    customer_name: 'Shyam Nimavat',
    customer_email: 'shyamnimavat@gmail.com',
    customer_phone: '9898850266',
    pickup_pincode: '360001',
    product_name: 'NoiseFit Pro 5 AMOLED Smartwatch',
    product_sku: 'NF-PRO5-BLK',
    quantity: 1,
    return_reason: 'Defective Item',
    item_condition: 'Defective',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'Delhivery',
    refund_amount: 3999.0,
    status: 'Pending',
    return_date: '2026-12-04',
    notes: 'Touchscreen unresponsive on right edge; reverse pickup scheduled from Rajkot.',
    created_at: '2026-12-04T10:15:00.000Z',
    updated_at: '2026-12-04T10:15:00.000Z',
  },
  {
    id: 10,
    rma_number: 'RMA-2026-0110',
    order_number: 'ORD-IN-48874',
    customer_name: 'Shyam Nimavat',
    customer_email: 'shyamnimavat@gmail.com',
    customer_phone: '9898850266',
    pickup_pincode: '360001',
    product_name: 'Logitech MX Master 3S Wireless Mouse',
    product_sku: 'LG-MX3S-GRY',
    quantity: 1,
    return_reason: 'Wrong Item Sent',
    item_condition: 'Unopened',
    resolution_type: 'Replacement',
    refund_mode: 'Original Payment (Card/NetBanking)',
    courier_partner: 'Blue Dart',
    refund_amount: 0,
    status: 'Approved',
    return_date: '2026-12-01',
    notes: 'Received pale grey variant instead of graphite; Blue Dart pickup approved.',
    created_at: '2026-12-01T14:30:00.000Z',
    updated_at: '2026-12-02T09:10:00.000Z',
  },
  {
    id: 11,
    rma_number: 'RMA-2026-0111',
    order_number: 'ORD-IN-48502',
    customer_name: 'Shyam Nimavat',
    customer_email: 'shyamnimavat@gmail.com',
    customer_phone: '9898850266',
    pickup_pincode: '360005',
    product_name: 'boAt Airdopes 441 TWS Earbuds',
    product_sku: 'BT-AD441-BLU',
    quantity: 1,
    return_reason: 'Missing Parts',
    item_condition: 'Opened - Like New',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'DTDC',
    refund_amount: 1799.0,
    status: 'Refunded',
    return_date: '2026-11-26',
    notes: 'Charging cable and medium ear tips missing; ₹1,799.00 refunded via UPI.',
    created_at: '2026-11-26T11:20:00.000Z',
    updated_at: '2026-11-28T16:40:00.000Z',
  },
  {
    id: 12,
    rma_number: 'RMA-2026-0112',
    order_number: 'ORD-IN-49045',
    customer_name: 'Utsav Kakadiya',
    customer_email: 'utsavkakadiya@gmail.com',
    customer_phone: '9825110077',
    pickup_pincode: '395007',
    product_name: 'Sony WH-CH720N Noise Cancelling Headphones',
    product_sku: 'SN-CH720N-BLK',
    quantity: 1,
    return_reason: 'Damaged in Transit',
    item_condition: 'Damaged',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'Delhivery',
    refund_amount: 8990.0,
    status: 'Pending',
    return_date: '2026-12-05',
    notes: 'Left earcup hinge cracked upon delivery at Vesu, Surat.',
    created_at: '2026-12-05T12:10:00.000Z',
    updated_at: '2026-12-05T12:10:00.000Z',
  },
  {
    id: 13,
    rma_number: 'RMA-2026-0113',
    order_number: 'ORD-IN-48918',
    customer_name: 'Utsav Kakadiya',
    customer_email: 'utsavkakadiya@gmail.com',
    customer_phone: '9825110077',
    pickup_pincode: '395007',
    product_name: 'Allen Solly Slim Fit Linen Shirt',
    product_sku: 'AS-LIN-WHT-M',
    quantity: 2,
    return_reason: 'Size or Fit Issue',
    item_condition: 'Opened - Like New',
    resolution_type: 'Store Credit',
    refund_mode: 'Store Credit Wallet',
    courier_partner: 'Xpressbees',
    refund_amount: 3598.0,
    status: 'Inspecting',
    return_date: '2026-12-02',
    notes: 'Tags intact; Xpressbees pickup completed and undergoing Surat hub quality check.',
    created_at: '2026-12-02T15:45:00.000Z',
    updated_at: '2026-12-04T11:25:00.000Z',
  },
  {
    id: 14,
    rma_number: 'RMA-2026-0114',
    order_number: 'ORD-IN-48633',
    customer_name: 'Utsav Kakadiya',
    customer_email: 'utsavkakadiya@gmail.com',
    customer_phone: '9825110077',
    pickup_pincode: '380015',
    product_name: 'Anker 65W GaN Prime Fast Charger',
    product_sku: 'AK-GAN65-IN',
    quantity: 1,
    return_reason: 'Defective Item',
    item_condition: 'Defective',
    resolution_type: 'Full Refund',
    refund_mode: 'Bank Transfer (NEFT/IMPS)',
    courier_partner: 'Blue Dart',
    refund_amount: 4499.0,
    status: 'Refunded',
    return_date: '2026-11-27',
    notes: 'Type-C1 port not delivering PD fast charge; ₹4,499.00 settled via IMPS.',
    created_at: '2026-11-27T09:05:00.000Z',
    updated_at: '2026-11-29T18:15:00.000Z',
  },
  {
    id: 15,
    rma_number: 'RMA-2026-0115',
    order_number: 'ORD-IN-49120',
    customer_name: 'Shyam Nimavat',
    customer_email: 'shyamnimavat@gmail.com',
    customer_phone: '9898850266',
    pickup_pincode: '360001',
    product_name: 'Samsung T7 1TB Portable SSD',
    product_sku: 'SM-T7SSD-1TB',
    quantity: 1,
    return_reason: 'Defective Item',
    item_condition: 'Defective',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'Blue Dart',
    refund_amount: 8499.0,
    status: 'Pending',
    return_date: '2026-12-06',
    notes: 'Drive disconnects mid-transfer on USB 3.2; Rajkot pickup scheduled.',
    created_at: '2026-12-06T09:30:00.000Z',
    updated_at: '2026-12-06T09:30:00.000Z',
  },
  {
    id: 16,
    rma_number: 'RMA-2026-0116',
    order_number: 'ORD-IN-49142',
    customer_name: 'Shyam Nimavat',
    customer_email: 'shyamnimavat@gmail.com',
    customer_phone: '9898850266',
    pickup_pincode: '360005',
    product_name: 'Portronics Ruffpad 15 LCD Writing Pad',
    product_sku: 'PT-RP15-BLK',
    quantity: 2,
    return_reason: 'Damaged in Transit',
    item_condition: 'Damaged',
    resolution_type: 'Store Credit',
    refund_mode: 'Store Credit Wallet',
    courier_partner: 'Ecom Express',
    refund_amount: 1598.0,
    status: 'Inspecting',
    return_date: '2026-12-05',
    notes: 'Screen pressure mark noticed on opening outer box; undergoing QC.',
    created_at: '2026-12-05T16:15:00.000Z',
    updated_at: '2026-12-06T11:00:00.000Z',
  },
  {
    id: 17,
    rma_number: 'RMA-2026-0117',
    order_number: 'ORD-IN-49155',
    customer_name: 'Utsav Kakadiya',
    customer_email: 'utsavkakadiya@gmail.com',
    customer_phone: '9825110077',
    pickup_pincode: '395007',
    product_name: 'Apple MagSafe Wireless Charger',
    product_sku: 'AP-MSF-15W',
    quantity: 1,
    return_reason: 'Wrong Item Sent',
    item_condition: 'Unopened',
    resolution_type: 'Replacement',
    refund_mode: 'Original Payment (Card/NetBanking)',
    courier_partner: 'Delhivery',
    refund_amount: 0,
    status: 'Approved',
    return_date: '2026-12-06',
    notes: 'Received 1m USB-A cable instead of MagSafe puck; replacement approved.',
    created_at: '2026-12-06T10:20:00.000Z',
    updated_at: '2026-12-06T14:05:00.000Z',
  },
  {
    id: 18,
    rma_number: 'RMA-2026-0118',
    order_number: 'ORD-IN-49188',
    customer_name: 'Utsav Kakadiya',
    customer_email: 'utsavkakadiya@gmail.com',
    customer_phone: '9825110077',
    pickup_pincode: '380015',
    product_name: 'Wildcraft 45L Travel Laptop Backpack',
    product_sku: 'WC-BP45-NVY',
    quantity: 1,
    return_reason: 'Missing Parts',
    item_condition: 'Opened - Like New',
    resolution_type: 'Full Refund',
    refund_mode: 'UPI Instant Refund',
    courier_partner: 'DTDC',
    refund_amount: 2699.0,
    status: 'Pending',
    return_date: '2026-12-06',
    notes: 'Rain cover pouch missing from bottom zip pocket; Surat pickup queued.',
    created_at: '2026-12-06T13:45:00.000Z',
    updated_at: '2026-12-06T13:45:00.000Z',
  },
];

const SEED_CLIENTS: StoredClientAccount[] = [
  {
    id: 'client-1796621454035',
    name: 'Shyam nimavat',
    email: 'shyamnimavat@gmail.com',
    phone: '9898850266',
    passwordHash:
      '9de8dfe6d4035176d7e95a6f55fd1d26:2a04ab7f990acb96a8e58494e2af7f8bda894ca0d9158c63a73f05dd8e55906850f1c72645198536537e71dbbb1b8cc98f0c5b715d4ee178cf124fa150bcd44f',
    createdAt: '2026-12-07T05:30:54.035Z',
  },
  {
    id: 'client-1796621454036',
    name: 'Utsav Kakadiya',
    email: 'utsavkakadiya@gmail.com',
    phone: '9825110077',
    passwordHash:
      '620db1fe016210871b5886448d6d66ef:7d3fe4499d893867d39b1ad603e48c3e011c05158162fc1f266ebc9beb29408cc5aeca5470cdf523977bb56ad67ff8ad4300a9f64aacb06560e2396e44627c00',
    createdAt: '2026-12-07T05:34:00.000Z',
  },
];

let writeQueue = Promise.resolve();
let authWriteQueue = Promise.resolve();

function normalizeRecord(raw: Partial<OrderReturn>): OrderReturn {
  return {
    id: Number(raw.id ?? 1),
    rma_number: String(raw.rma_number ?? 'RMA-2026-0101'),
    order_number: String(raw.order_number ?? ''),
    customer_name: String(raw.customer_name ?? ''),
    customer_email: String(raw.customer_email ?? ''),
    customer_phone: String(raw.customer_phone ?? '9820000000'),
    pickup_pincode: String(raw.pickup_pincode ?? '400001'),
    product_name: String(raw.product_name ?? ''),
    product_sku: String(raw.product_sku ?? ''),
    quantity: Number(raw.quantity ?? 1),
    return_reason: (raw.return_reason ?? 'Defective Item') as OrderReturn['return_reason'],
    item_condition: (raw.item_condition ?? 'Defective') as OrderReturn['item_condition'],
    resolution_type: (raw.resolution_type ?? 'Full Refund') as OrderReturn['resolution_type'],
    refund_mode: (raw.refund_mode ?? 'UPI Instant Refund') as OrderReturn['refund_mode'],
    courier_partner: (raw.courier_partner ?? 'Delhivery') as OrderReturn['courier_partner'],
    refund_amount: Number(raw.refund_amount ?? 0),
    status: (raw.status ?? 'Pending') as OrderReturn['status'],
    return_date: String(raw.return_date ?? '2026-11-30'),
    notes: String(raw.notes ?? ''),
    created_at: String(raw.created_at ?? new Date().toISOString()),
    updated_at: String(raw.updated_at ?? new Date().toISOString()),
  };
}

async function ensureStore(): Promise<OrderReturn[]> {
  await fs.mkdir(DATA_DIR, {recursive: true});
  try {
    const raw = await fs.readFile(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const isUntouchedLegacySeed =
        parsed.length === 8 &&
        parsed[0]?.customer_email === 'elena.rostova@northstar.io' &&
        !parsed[0]?.customer_phone;
      if (!isUntouchedLegacySeed) {
        return parsed.map((item) => normalizeRecord(item));
      }
    }
  } catch {
    // Initialize with seed records on first run
  }
  await fs.writeFile(DATA_FILE, JSON.stringify(SEED_RECORDS, null, 2), 'utf-8');
  return [...SEED_RECORDS];
}

async function ensureAuthStore(): Promise<AuthStore> {
  await fs.mkdir(DATA_DIR, {recursive: true});
  try {
    const raw = await fs.readFile(AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<AuthStore>;
    const existingClients = Array.isArray(parsed.clients) ? parsed.clients : [];
    let updated = false;
    for (const seedClient of SEED_CLIENTS) {
      if (!existingClients.some((c) => c.email.toLowerCase() === seedClient.email)) {
        existingClients.push(seedClient);
        updated = true;
      }
    }
    const store: AuthStore = {
      owner: parsed.owner ?? null,
      clients: existingClients,
    };
    if (updated) {
      await fs.writeFile(AUTH_FILE, JSON.stringify(store, null, 2), 'utf-8');
    }
    return store;
  } catch {
    const initial: AuthStore = {owner: null, clients: [...SEED_CLIENTS]};
    await fs.writeFile(AUTH_FILE, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
}

function writeAuthStore(store: AuthStore): Promise<void> {
  authWriteQueue = authWriteQueue.then(async () => {
    await fs.mkdir(DATA_DIR, {recursive: true});
    const tmpFile = path.resolve(DATA_DIR, `auth-store.${Date.now()}.tmp.json`);
    if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Unsafe auth write path.');
    }
    await fs.writeFile(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
    await fs.rename(tmpFile, AUTH_FILE);
  });
  return authWriteQueue;
}

async function readRecords(): Promise<OrderReturn[]> {
  return ensureStore();
}

function writeRecords(records: OrderReturn[]): Promise<void> {
  writeQueue = writeQueue.then(async () => {
    await fs.mkdir(DATA_DIR, {recursive: true});
    const tmpFile = path.resolve(DATA_DIR, `order-returns.${Date.now()}.tmp.json`);
    if (!tmpFile.startsWith(DATA_DIR + path.sep)) {
      throw new Error('Unsafe write path.');
    }
    await fs.writeFile(tmpFile, JSON.stringify(records, null, 2), 'utf-8');
    await fs.rename(tmpFile, DATA_FILE);
  });
  return writeQueue;
}

function parsePositiveId(rawId: string): number | null {
  if (!/^\d+$/.test(rawId)) return null;
  const num = Number(rawId);
  if (!Number.isSafeInteger(num) || num <= 0) return null;
  return num;
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const authHeader = String(req.headers.authorization ?? '');
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({message: 'Authentication required. Please sign in.'});
    return;
  }
  const token = authHeader.slice(7).trim();
  const user = verifySessionToken(token);
  if (!user) {
    res.status(401).json({message: 'Session expired or invalid. Please sign in again.'});
    return;
  }
  req.auth = user;
  next();
}

async function startServer() {
  await ensureStore();
  await ensureAuthStore();

  const app = express();
  app.use(express.json({limit: '256kb'}));

  // --- Authentication Routes ---

  // In-memory rate limiter for password reset attempts (max 5 failures per 15 min)
  const resetAttempts = new Map<string, {count: number; resetAt: number}>();
  const RESET_MAX_ATTEMPTS = 5;
  const RESET_WINDOW_MS = 15 * 60 * 1000;

  function getResetKey(scope: string, req: Request, email: string): string {
    const ip = String(req.ip || req.socket.remoteAddress || 'unknown');
    return `${scope}:${ip}:${email.toLowerCase()}`;
  }

  function isResetRateLimited(key: string): boolean {
    const entry = resetAttempts.get(key);
    if (!entry) return false;
    if (Date.now() > entry.resetAt) {
      resetAttempts.delete(key);
      return false;
    }
    return entry.count >= RESET_MAX_ATTEMPTS;
  }

  function recordResetFailure(key: string): void {
    const now = Date.now();
    const entry = resetAttempts.get(key);
    if (!entry || now > entry.resetAt) {
      resetAttempts.set(key, {count: 1, resetAt: now + RESET_WINDOW_MS});
    } else {
      entry.count += 1;
    }
  }

  function clearResetFailures(key: string): void {
    resetAttempts.delete(key);
  }

  app.get('/api/auth/status', async (_req: Request, res: Response) => {
    try {
      const envPasscode = process.env.OWNER_PASSCODE?.trim() ?? '';
      const envEmail = process.env.OWNER_EMAIL?.trim() ?? '';
      const envRecoveryKey = process.env.OWNER_RECOVERY_KEY?.trim() ?? '';
      const store = await ensureAuthStore();
      const ownerConfigured = Boolean(envPasscode) || Boolean(store.owner);
      res.json({
        ownerConfigured,
        ownerEnvManaged: Boolean(envPasscode),
        ownerRecoveryConfigured: Boolean(envRecoveryKey),
        ownerEmailHint: envEmail || store.owner?.email || undefined,
      });
    } catch {
      res.status(500).json({message: 'Unable to check authentication status.'});
    }
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({user: req.auth});
  });

  // One-time first-run Owner credential setup when OWNER_PASSCODE is not set
  app.post('/api/auth/owner/setup', async (req: Request, res: Response) => {
    try {
      const envPasscode = process.env.OWNER_PASSCODE?.trim() ?? '';
      if (envPasscode) {
        res.status(403).json({
          message: 'Owner credentials are already managed via environment configuration.',
        });
        return;
      }

      const store = await ensureAuthStore();
      if (store.owner) {
        res.status(409).json({
          message: 'Owner account has already been claimed. Please sign in with your password.',
        });
        return;
      }

      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');
      const confirmPassword = String(req.body?.confirm_password ?? '');

      const errors: Record<string, string[]> = {};
      if (!name || name.length < 2 || name.length > 80) {
        errors.name = ['The owner name must be between 2 and 80 characters.'];
      }
      if (!email || !EMAIL_REGEX.test(email)) {
        errors.email = ['The owner email must be a valid email address.'];
      }
      if (!password || password.length < 6) {
        errors.password = ['The password must be at least 6 characters.'];
      }
      if (password !== confirmPassword) {
        errors.confirm_password = ['The password confirmation does not match.'];
      }

      if (Object.keys(errors).length > 0) {
        res.status(422).json({message: 'The given data was invalid.', errors});
        return;
      }

      const passwordHash = await hashPassword(password);
      store.owner = {
        email,
        name,
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      await writeAuthStore(store);

      const user: AuthUser = {
        id: 'owner-1',
        role: 'owner',
        name,
        email,
      };
      const token = signSessionToken(user);

      res.status(201).json({
        message: 'Owner account configured successfully.',
        token,
        user,
      });
    } catch {
      res.status(500).json({message: 'Unable to complete owner setup.'});
    }
  });

  app.post('/api/auth/owner/login', async (req: Request, res: Response) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      const errors: Record<string, string[]> = {};
      if (!email || !EMAIL_REGEX.test(email)) {
        errors.email = ['The email must be a valid email address.'];
      }
      if (!password) {
        errors.password = ['The password field is required.'];
      }
      if (Object.keys(errors).length > 0) {
        res.status(422).json({message: 'The given data was invalid.', errors});
        return;
      }

      const envPasscode = process.env.OWNER_PASSCODE?.trim() ?? '';
      const envEmail = (process.env.OWNER_EMAIL?.trim() ?? '').toLowerCase();

      if (envPasscode) {
        const emailMatches = !envEmail || email === envEmail;
        const passMatches = timingSafeStringMatch(password, envPasscode);
        if (!emailMatches || !passMatches) {
          res.status(401).json({
            message: 'These owner credentials do not match our records.',
            errors: {email: ['Invalid owner email or passcode.']},
          });
          return;
        }
        const user: AuthUser = {
          id: 'owner-env',
          role: 'owner',
          name: 'Store Owner',
          email,
        };
        const token = signSessionToken(user);
        res.json({message: 'Signed in as Owner.', token, user});
        return;
      }

      const store = await ensureAuthStore();
      if (!store.owner) {
        res.status(403).json({
          message: 'Owner password has not been set up yet.',
          errors: {password: ['Please complete first-run owner setup first.']},
        });
        return;
      }

      const validPassword = await verifyPassword(password, store.owner.passwordHash);
      if (store.owner.email !== email || !validPassword) {
        res.status(401).json({
          message: 'These owner credentials do not match our records.',
          errors: {email: ['Invalid owner email or password.']},
        });
        return;
      }

      const user: AuthUser = {
        id: 'owner-1',
        role: 'owner',
        name: store.owner.name,
        email: store.owner.email,
      };
      const token = signSessionToken(user);
      res.json({message: 'Signed in as Owner.', token, user});
    } catch {
      res.status(500).json({message: 'Unable to sign in as owner.'});
    }
  });

  app.post('/api/auth/client/register', async (req: Request, res: Response) => {
    try {
      const name = String(req.body?.name ?? '').trim();
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const rawPhone = String(req.body?.phone ?? '')
        .trim()
        .replace(/^\+91[\s-]?/, '')
        .replace(/[\s-]/g, '');
      const password = String(req.body?.password ?? '');
      const confirmPassword = String(req.body?.confirm_password ?? '');

      const errors: Record<string, string[]> = {};
      if (!name || name.length < 2 || name.length > 80) {
        errors.name = ['The full name must be between 2 and 80 characters.'];
      }
      if (!email || !EMAIL_REGEX.test(email)) {
        errors.email = ['The email must be a valid email address.'];
      }
      if (!rawPhone || !PHONE_IN_REGEX.test(rawPhone)) {
        errors.phone = ['The mobile number must be a valid 10-digit Indian number starting with 6-9.'];
      }
      if (!password || password.length < 6) {
        errors.password = ['The password must be at least 6 characters.'];
      }
      if (password !== confirmPassword) {
        errors.confirm_password = ['The password confirmation does not match.'];
      }

      if (Object.keys(errors).length > 0) {
        res.status(422).json({message: 'The given data was invalid.', errors});
        return;
      }

      const store = await ensureAuthStore();
      if (store.clients.some((c) => c.email === email)) {
        res.status(422).json({
          message: 'The given data was invalid.',
          errors: {email: ['An account with this email already exists. Please sign in.']},
        });
        return;
      }

      const passwordHash = await hashPassword(password);
      const clientRecord: StoredClientAccount = {
        id: `client-${Date.now()}`,
        name,
        email,
        phone: rawPhone,
        passwordHash,
        createdAt: new Date().toISOString(),
      };
      store.clients.push(clientRecord);
      await writeAuthStore(store);

      const user: AuthUser = {
        id: clientRecord.id,
        role: 'client',
        name: clientRecord.name,
        email: clientRecord.email,
        phone: clientRecord.phone,
      };
      const token = signSessionToken(user);

      res.status(201).json({
        message: `Welcome, ${clientRecord.name}. Your client account is ready.`,
        token,
        user,
      });
    } catch {
      res.status(500).json({message: 'Unable to register client account.'});
    }
  });

  app.post('/api/auth/client/login', async (req: Request, res: Response) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const password = String(req.body?.password ?? '');

      const errors: Record<string, string[]> = {};
      if (!email || !EMAIL_REGEX.test(email)) {
        errors.email = ['The email must be a valid email address.'];
      }
      if (!password) {
        errors.password = ['The password field is required.'];
      }

      if (Object.keys(errors).length > 0) {
        res.status(422).json({message: 'The given data was invalid.', errors});
        return;
      }

      const store = await ensureAuthStore();
      const client = store.clients.find((c) => c.email === email);
      if (!client) {
        res.status(401).json({
          message: 'These client credentials do not match our records.',
          errors: {email: ['No client account found for this email. Please register first.']},
        });
        return;
      }

      const validPassword = await verifyPassword(password, client.passwordHash);
      if (!validPassword) {
        res.status(401).json({
          message: 'These client credentials do not match our records.',
          errors: {password: ['Incorrect password. Please try again.']},
        });
        return;
      }

      const user: AuthUser = {
        id: client.id,
        role: 'client',
        name: client.name,
        email: client.email,
        phone: client.phone,
      };
      const token = signSessionToken(user);

      res.json({
        message: `Signed in as ${client.name}.`,
        token,
        user,
      });
    } catch {
      res.status(500).json({message: 'Unable to sign in.'});
    }
  });

  app.post('/api/auth/client/forgot-password', async (req: Request, res: Response) => {
    try {
      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const rawPhone = String(req.body?.phone ?? '')
        .trim()
        .replace(/^\+91[\s-]?/, '')
        .replace(/[\s-]/g, '');
      const password = String(req.body?.password ?? '');
      const confirmPassword = String(req.body?.confirm_password ?? '');

      const errors: Record<string, string[]> = {};
      if (!email || !EMAIL_REGEX.test(email)) {
        errors.email = ['The email must be a valid email address.'];
      }
      if (!rawPhone || !PHONE_IN_REGEX.test(rawPhone)) {
        errors.phone = ['The mobile number must be a valid 10-digit Indian number starting with 6-9.'];
      }
      if (!password || password.length < 6) {
        errors.password = ['The new password must be at least 6 characters.'];
      }
      if (password !== confirmPassword) {
        errors.confirm_password = ['The password confirmation does not match.'];
      }

      if (Object.keys(errors).length > 0) {
        res.status(422).json({message: 'The given data was invalid.', errors});
        return;
      }

      const rateKey = getResetKey('client', req, email);
      if (isResetRateLimited(rateKey)) {
        res.status(429).json({
          message: 'Too many reset attempts. Please try again in 15 minutes.',
        });
        return;
      }

      const store = await ensureAuthStore();
      const client = store.clients.find((c) => c.email.toLowerCase() === email);
      const phoneMatches = client ? timingSafeStringMatch(client.phone, rawPhone) : false;

      if (!client || !phoneMatches) {
        recordResetFailure(rateKey);
        res.status(401).json({
          message: 'The email or registered mobile number does not match our records.',
        });
        return;
      }

      client.passwordHash = await hashPassword(password);
      await writeAuthStore(store);
      clearResetFailures(rateKey);

      res.json({
        message: 'Your client password has been reset. You can now sign in with your new password.',
      });
    } catch {
      res.status(500).json({message: 'Unable to reset client password.'});
    }
  });

  app.post('/api/auth/owner/forgot-password', async (req: Request, res: Response) => {
    try {
      const envPasscode = process.env.OWNER_PASSCODE?.trim() ?? '';
      if (envPasscode) {
        res.status(403).json({
          message:
            'Owner credentials are managed via the OWNER_PASSCODE secret. Update it in Settings -> Secrets to change your password.',
        });
        return;
      }

      const envRecoveryKey = process.env.OWNER_RECOVERY_KEY?.trim() ?? '';
      if (!envRecoveryKey) {
        res.status(403).json({
          message:
            'Owner password reset requires OWNER_RECOVERY_KEY (or OWNER_PASSCODE) to be configured in Settings -> Secrets.',
        });
        return;
      }

      const email = String(req.body?.email ?? '').trim().toLowerCase();
      const recoveryKey = String(req.body?.recovery_key ?? '').trim();
      const password = String(req.body?.password ?? '');
      const confirmPassword = String(req.body?.confirm_password ?? '');

      const errors: Record<string, string[]> = {};
      if (!email || !EMAIL_REGEX.test(email)) {
        errors.email = ['The owner email must be a valid email address.'];
      }
      if (!recoveryKey) {
        errors.recovery_key = ['The recovery key field is required.'];
      }
      if (!password || password.length < 6) {
        errors.password = ['The new password must be at least 6 characters.'];
      }
      if (password !== confirmPassword) {
        errors.confirm_password = ['The password confirmation does not match.'];
      }

      if (Object.keys(errors).length > 0) {
        res.status(422).json({message: 'The given data was invalid.', errors});
        return;
      }

      const rateKey = getResetKey('owner', req, email);
      if (isResetRateLimited(rateKey)) {
        res.status(429).json({
          message: 'Too many reset attempts. Please try again in 15 minutes.',
        });
        return;
      }

      const store = await ensureAuthStore();
      const emailMatches = store.owner
        ? timingSafeStringMatch(store.owner.email.toLowerCase(), email)
        : false;
      const keyMatches = timingSafeStringMatch(recoveryKey, envRecoveryKey);

      if (!store.owner || !emailMatches || !keyMatches) {
        recordResetFailure(rateKey);
        res.status(401).json({
          message: 'The owner email or recovery key is invalid.',
        });
        return;
      }

      store.owner.passwordHash = await hashPassword(password);
      await writeAuthStore(store);
      clearResetFailures(rateKey);

      res.json({
        message: 'Your owner password has been reset. You can now sign in with your new password.',
      });
    } catch {
      res.status(500).json({message: 'Unable to reset owner password.'});
    }
  });

  // --- Protected Order Return CRUD Routes ---

  app.get('/api/returns', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const allRecords = await readRecords();
      const user = req.auth!;
      const scopedRecords =
        user.role === 'owner'
          ? allRecords
          : allRecords.filter((r) => r.customer_email.toLowerCase() === user.email.toLowerCase());

      const search = String(req.query.search ?? '').trim().toLowerCase();
      const status = String(req.query.status ?? '').trim();
      const reason = String(req.query.reason ?? '').trim();
      const sort = String(req.query.sort ?? 'id').trim();
      const dir = String(req.query.dir ?? 'desc').trim() === 'asc' ? 1 : -1;

      let filtered = scopedRecords;

      if (status && status !== 'All') {
        filtered = filtered.filter((r) => r.status === status);
      }

      if (reason && reason !== 'All') {
        filtered = filtered.filter((r) => r.return_reason === reason);
      }

      if (search) {
        filtered = filtered.filter(
          (r) =>
            r.rma_number.toLowerCase().includes(search) ||
            r.order_number.toLowerCase().includes(search) ||
            r.customer_name.toLowerCase().includes(search) ||
            r.customer_email.toLowerCase().includes(search) ||
            r.customer_phone.toLowerCase().includes(search) ||
            r.pickup_pincode.toLowerCase().includes(search) ||
            r.product_name.toLowerCase().includes(search) ||
            r.product_sku.toLowerCase().includes(search) ||
            r.courier_partner.toLowerCase().includes(search)
        );
      }

      const sorted = [...filtered].sort((a, b) => {
        switch (sort) {
          case 'refund_amount':
            return (a.refund_amount - b.refund_amount) * dir;
          case 'quantity':
            return (a.quantity - b.quantity) * dir;
          case 'return_date':
            return a.return_date.localeCompare(b.return_date) * dir;
          case 'customer_name':
            return a.customer_name.localeCompare(b.customer_name) * dir;
          case 'status':
            return a.status.localeCompare(b.status) * dir;
          case 'id':
          default:
            return (a.id - b.id) * dir;
        }
      });

      const summary = {
        total: scopedRecords.length,
        pending: scopedRecords.filter((r) => r.status === 'Pending').length,
        activeReview: scopedRecords.filter((r) => r.status === 'Approved' || r.status === 'Inspecting').length,
        refundedCount: scopedRecords.filter((r) => r.status === 'Refunded').length,
        rejectedCount: scopedRecords.filter((r) => r.status === 'Rejected').length,
        totalRefundValue: scopedRecords
          .filter((r) => r.status !== 'Rejected')
          .reduce((acc, r) => acc + r.refund_amount, 0),
      };

      res.json({data: sorted, summary});
    } catch {
      res.status(500).json({message: 'Unable to load order return records.'});
    }
  });

  app.get('/api/returns/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveId(String(req.params.id ?? ''));
    if (!id) {
      res.status(400).json({message: 'Invalid order return ID.'});
      return;
    }
    try {
      const records = await readRecords();
      const record = records.find((r) => r.id === id);
      if (!record) {
        res.status(404).json({message: 'Order return record not found.'});
        return;
      }
      if (
        req.auth!.role !== 'owner' &&
        record.customer_email.toLowerCase() !== req.auth!.email.toLowerCase()
      ) {
        res.status(403).json({message: 'You do not have permission to view this return record.'});
        return;
      }
      res.json({data: record});
    } catch {
      res.status(500).json({message: 'Unable to retrieve order return record.'});
    }
  });

  app.post('/api/returns', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const user = req.auth!;
      const body = {...(req.body ?? {})} as OrderReturnInput;

      // Clients cannot spoof email or self-approve statuses
      if (user.role === 'client') {
        body.customer_email = user.email;
        body.status = 'Pending';
      }

      const result = validateOrderReturnInput(body);

      if (!result.valid) {
        res.status(422).json({
          message: 'The given data was invalid.',
          errors: result.errors,
        });
        return;
      }

      const records = await readRecords();
      const maxId = records.reduce((max, r) => Math.max(max, r.id), 0);
      const nextId = maxId + 1;
      const now = new Date().toISOString();
      const rmaSequence = String(100 + nextId).padStart(4, '0');
      const rmaNumber = `RMA-2026-${rmaSequence}`;

      const newRecord: OrderReturn = {
        id: nextId,
        rma_number: rmaNumber,
        ...result.sanitized,
        created_at: now,
        updated_at: now,
      };

      const updated = [newRecord, ...records];
      await writeRecords(updated);

      res.status(201).json({
        message: `Order return ${rmaNumber} created successfully.`,
        data: newRecord,
      });
    } catch {
      res.status(500).json({message: 'Unable to create order return record.'});
    }
  });

  app.put('/api/returns/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveId(String(req.params.id ?? ''));
    if (!id) {
      res.status(400).json({message: 'Invalid order return ID.'});
      return;
    }

    try {
      const user = req.auth!;
      const records = await readRecords();
      const idx = records.findIndex((r) => r.id === id);
      if (idx === -1) {
        res.status(404).json({message: 'Order return record not found.'});
        return;
      }

      const existing = records[idx];

      if (user.role === 'client') {
        if (existing.customer_email.toLowerCase() !== user.email.toLowerCase()) {
          res.status(403).json({message: 'You do not have permission to edit this record.'});
          return;
        }
        if (existing.status !== 'Pending') {
          res.status(403).json({
            message: 'Only Pending return requests can be edited by a client.',
          });
          return;
        }
      }

      const body = {...(req.body ?? {})} as OrderReturnInput;
      if (user.role === 'client') {
        body.customer_email = user.email;
        body.status = 'Pending';
      }

      const result = validateOrderReturnInput(body);

      if (!result.valid) {
        res.status(422).json({
          message: 'The given data was invalid.',
          errors: result.errors,
        });
        return;
      }

      const updatedRecord: OrderReturn = {
        ...existing,
        ...result.sanitized,
        updated_at: new Date().toISOString(),
      };

      records[idx] = updatedRecord;
      await writeRecords(records);

      res.json({
        message: `Order return ${updatedRecord.rma_number} updated successfully.`,
        data: updatedRecord,
      });
    } catch {
      res.status(500).json({message: 'Unable to update order return record.'});
    }
  });

  app.patch(
    '/api/returns/:id/status',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role !== 'owner') {
        res.status(403).json({message: 'Only the portal owner can update return workflow status.'});
        return;
      }

      const id = parsePositiveId(String(req.params.id ?? ''));
      if (!id) {
        res.status(400).json({message: 'Invalid order return ID.'});
        return;
      }

      try {
        const nextStatus = String(req.body?.status ?? '').trim();
        const nextNotes = req.body?.notes !== undefined ? String(req.body.notes).trim() : undefined;

        if (!(RETURN_STATUSES as readonly string[]).includes(nextStatus)) {
          res.status(422).json({
            message: 'The given data was invalid.',
            errors: {status: ['The selected status is invalid.']},
          });
          return;
        }

        const records = await readRecords();
        const idx = records.findIndex((r) => r.id === id);
        if (idx === -1) {
          res.status(404).json({message: 'Order return record not found.'});
          return;
        }

        const existing = records[idx];
        const mergedNotes = nextNotes !== undefined ? nextNotes : existing.notes;

        if (nextStatus === 'Rejected' && !mergedNotes) {
          res.status(422).json({
            message: 'The given data was invalid.',
            errors: {notes: ['A rejection reason in notes is required when rejecting a return.']},
          });
          return;
        }

        const updatedRecord: OrderReturn = {
          ...existing,
          status: nextStatus as ReturnStatus,
          notes: mergedNotes,
          updated_at: new Date().toISOString(),
        };

        records[idx] = updatedRecord;
        await writeRecords(records);

        res.json({
          message: `${updatedRecord.rma_number} marked as ${nextStatus}.`,
          data: updatedRecord,
        });
      } catch {
        res.status(500).json({message: 'Unable to update return status.'});
      }
    }
  );

  app.delete('/api/returns/:id', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    const id = parsePositiveId(String(req.params.id ?? ''));
    if (!id) {
      res.status(400).json({message: 'Invalid order return ID.'});
      return;
    }

    try {
      const user = req.auth!;
      const records = await readRecords();
      const target = records.find((r) => r.id === id);
      if (!target) {
        res.status(404).json({message: 'Order return record not found.'});
        return;
      }

      if (user.role === 'client') {
        if (target.customer_email.toLowerCase() !== user.email.toLowerCase()) {
          res.status(403).json({message: 'You do not have permission to delete this record.'});
          return;
        }
        if (target.status !== 'Pending') {
          res.status(403).json({
            message: 'Only Pending return requests can be cancelled by a client.',
          });
          return;
        }
      }

      const nextRecords = records.filter((r) => r.id !== id);
      await writeRecords(nextRecords);

      res.json({
        message: `Order return ${target.rma_number} deleted.`,
      });
    } catch {
      res.status(500).json({message: 'Unable to delete order return record.'});
    }
  });

  app.post('/api/returns/reset', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    if (req.auth!.role !== 'owner') {
      res.status(403).json({message: 'Only the portal owner can restore sample records.'});
      return;
    }
    try {
      await writeRecords([...SEED_RECORDS]);
      res.json({message: 'Sample order return records restored.', data: SEED_RECORDS});
    } catch {
      res.status(500).json({message: 'Unable to reset sample records.'});
    }
  });

  // Owner-only full website source code ZIP export (excludes secrets, password hashes, and build artifacts)
  app.get(
    '/api/export/project-zip',
    requireAuth,
    async (req: AuthenticatedRequest, res: Response) => {
      if (req.auth!.role !== 'owner') {
        res.status(403).json({message: 'Only the portal owner can download the full project ZIP.'});
        return;
      }

      const EXCLUDED_DIRS = new Set(['node_modules', 'dist', '.git', '.cache', '.vite']);
      const EXCLUDED_FILES = new Set(['auth-store.json', '.DS_Store', 'bun.lockb']);
      const MAX_FILES = 500;
      const MAX_FILE_BYTES = 5 * 1024 * 1024;
      const rootDir = path.resolve(__dirname);

      try {
        const zip = new JSZip();
        let fileCount = 0;

        async function collectDir(currentDir: string): Promise<void> {
          const entries = await fs.readdir(currentDir, {withFileTypes: true});
          for (const entry of entries) {
            if (fileCount >= MAX_FILES) return;
            const fullPath = path.resolve(currentDir, entry.name);
            if (!fullPath.startsWith(rootDir + path.sep)) continue;
            if (entry.isSymbolicLink()) continue;

            if (entry.isDirectory()) {
              if (EXCLUDED_DIRS.has(entry.name)) continue;
              await collectDir(fullPath);
            } else if (entry.isFile()) {
              if (EXCLUDED_FILES.has(entry.name)) continue;
              if (entry.name.startsWith('.env') && entry.name !== '.env.example') continue;
              if (entry.name.endsWith('.tmp.json') || entry.name.endsWith('.zip')) continue;

              const stat = await fs.stat(fullPath);
              if (stat.size > MAX_FILE_BYTES) continue;

              const relativePath = path.relative(rootDir, fullPath).split(path.sep).join('/');
              const content = await fs.readFile(fullPath);
              zip.file(relativePath, content);
              fileCount += 1;
            }
          }
        }

        await collectDir(rootDir);

        zip.file(
          'README-SETUP.txt',
          [
            'ORDER RETURN - India RMA & Refund Management Portal',
            '===================================================',
            '',
            'How to run locally:',
            '1. Extract this ZIP archive.',
            '2. Run: npm install',
            '3. Copy .env.example to .env and optionally set:',
            '     OWNER_EMAIL=your-owner@email.com',
            '     OWNER_PASSCODE=your-strong-password',
            '   (If left blank, the app shows a first-run Owner setup form.)',
            '4. Start the server: npm run dev',
            '5. Open: http://localhost:3000',
            '',
            'Security note: .env and data/auth-store.json (password hashes) are excluded.',
            '',
          ].join('\n')
        );

        const buffer = await zip.generateAsync({
          type: 'nodebuffer',
          compression: 'DEFLATE',
          compressionOptions: {level: 6},
        });

        res.setHeader('Content-Type', 'application/zip');
        res.setHeader(
          'Content-Disposition',
          'attachment; filename="order-return-full-website.zip"'
        );
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'no-store');
        res.send(buffer);
      } catch {
        res.status(500).json({message: 'Unable to generate project ZIP archive.'});
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ORDER RETURN portal listening on http://localhost:${PORT}`);
  });
}

startServer();
