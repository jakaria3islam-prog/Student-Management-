import crypto from 'node:crypto';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const FIREBASE_PROJECT_ID = (process.env.FIREBASE_PROJECT_ID || 'student-management-8d0f9').trim();
const SUPABASE_URL = (process.env.SUPABASE_URL || '').trim();
const SUPABASE_SECRET_KEY = (
  process.env.SUPABASE_SECRET_KEY ||
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  ''
).trim();
const EXTERNAL_ADMIN_API_KEY = (process.env.EXTERNAL_ADMIN_API_KEY || '').trim();
const CALLBACK_SIGNING_SECRET = (process.env.CALLBACK_SIGNING_SECRET || '').trim();
const DEFAULT_ADMIN_WEBHOOK_URL = 'https://newone-ufzy.onrender.com/api/integrations/orders';
const ADMIN_WEBHOOK_URL = (process.env.ADMIN_WEBHOOK_URL || DEFAULT_ADMIN_WEBHOOK_URL).trim();
const DEFAULT_ADMIN_CHAT_WEBHOOK_URL = 'https://newone-ufzy.onrender.com/api/integrations/chats';
const ADMIN_CHAT_WEBHOOK_URL = (
  process.env.ADMIN_CHAT_WEBHOOK_URL ||
  (ADMIN_WEBHOOK_URL
    ? ADMIN_WEBHOOK_URL.replace(/\/orders\/?$/i, '/chats')
    : DEFAULT_ADMIN_CHAT_WEBHOOK_URL)
).trim();

const TRIAL_DAYS = 15;
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_STUDENT_PHOTO_BYTES = 1 * 1024 * 1024;
const ALLOWED_IMAGE_DATA_URL = /^data:image\/(jpeg|png|webp|gif);base64,([A-Za-z0-9+/=]+)$/;

const supabase: SupabaseClient | null =
  SUPABASE_URL && SUPABASE_SECRET_KEY && SUPABASE_URL.startsWith('https://')
    ? createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

type PlanId = 'starter' | 'popular' | 'unlimited';
type PayMethod = 'bKash' | 'Nagad' | 'Bank' | 'Card';
type CoachingPayMethod = 'Cash' | 'bKash' | 'Nagad' | 'Bank';

const PLAN_CONFIG: Record<PlanId, { days: number; amount: number; currency: string; maxStudents: number | null }> = {
  starter: { days: 30, amount: 99, currency: 'BDT', maxStudents: 100 },
  popular: { days: 180, amount: 299, currency: 'BDT', maxStudents: 300 },
  unlimited: { days: 365, amount: 599, currency: 'BDT', maxStudents: null },
};

const TRIAL_MAX_STUDENTS = 50;

function normalizePlanId(raw: unknown): PlanId | null {
  if (raw === 'starter' || raw === 'popular' || raw === 'unlimited') return raw;
  if (raw === 'monthly') return 'starter';
  if (raw === 'quarterly') return 'popular';
  if (raw === 'yearly') return 'unlimited';
  return null;
}

const VALID_SUB_METHODS = new Set<PayMethod>(['bKash', 'Nagad']);
const VALID_COACHING_METHODS = new Set<CoachingPayMethod>(['Cash', 'bKash', 'Nagad', 'Bank']);

interface AppUserRow {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  provider: 'email' | 'google';
  created_at: string;
  trial_ends_at: string;
  subscription_ends_at: string | null;
  active_plan: PlanId | null;
}

interface SubPaymentRow {
  id: string;
  user_id: string;
  plan: PlanId;
  amount: number;
  currency: string;
  method: PayMethod;
  transaction_id: string;
  payer_name?: string | null;
  payer_phone: string | null;
  period_start: string;
  period_end: string;
  status?: 'pending' | 'approved' | 'rejected';
  rejection_reason?: string | null;
  reviewed_at?: string | null;
  created_at: string;
}

interface VerifiedFirebaseToken {
  uid: string;
  email: string;
  name: string;
  picture?: string;
  provider: 'email' | 'google';
}

// --- Firebase ID token cryptographic verification (no IAM / service account required) ---
const GOOGLE_CERTS_URL =
  'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const res = await fetch(GOOGLE_CERTS_URL);
  if (!res.ok) {
    throw new Error('Could not fetch Firebase signing certificates.');
  }
  const cc = res.headers.get('cache-control') || '';
  const maxAgeMatch = /max-age=(\d+)/i.exec(cc);
  const ttlSec = maxAgeMatch ? Math.min(Number(maxAgeMatch[1]), 21600) : 3600;
  cachedCerts = (await res.json()) as Record<string, string>;
  certsExpiresAt = Date.now() + ttlSec * 1000;
  return cachedCerts;
}

function b64UrlDecodeToBuffer(str: string): Buffer {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (padded.length % 4)) % 4;
  return Buffer.from(padded + '='.repeat(padLen), 'base64');
}

async function verifyFirebaseIdToken(idToken: string): Promise<VerifiedFirebaseToken> {
  const parts = idToken.split('.');
  if (parts.length !== 3) throw new Error('Malformed token.');
  const [headerB64, payloadB64, sigB64] = parts;
  const header = JSON.parse(b64UrlDecodeToBuffer(headerB64).toString('utf-8')) as {
    alg?: string;
    kid?: string;
  };
  if (header.alg !== 'RS256' || !header.kid) {
    throw new Error('Invalid token algorithm.');
  }

  const certs = await getFirebasePublicCerts();
  const certPem = certs[header.kid];
  if (!certPem) {
    throw new Error('Unknown signing key.');
  }

  const verifier = crypto.createVerify('RSA-SHA256');
  verifier.update(`${headerB64}.${payloadB64}`);
  verifier.end();
  const valid = verifier.verify(certPem, b64UrlDecodeToBuffer(sigB64));
  if (!valid) {
    throw new Error('Invalid token signature.');
  }

  const payload = JSON.parse(b64UrlDecodeToBuffer(payloadB64).toString('utf-8')) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    iat?: number;
    email?: string;
    name?: string;
    picture?: string;
    firebase?: { sign_in_provider?: string };
  };

  const nowSec = Math.floor(Date.now() / 1000);
  if (payload.aud !== FIREBASE_PROJECT_ID) throw new Error('Token audience mismatch.');
  if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) {
    throw new Error('Token issuer mismatch.');
  }
  if (!payload.sub || payload.sub.length > 128) throw new Error('Missing token subject.');
  if (!payload.exp || payload.exp <= nowSec) throw new Error('Token expired.');
  if (!payload.iat || payload.iat > nowSec + 300) throw new Error('Invalid token issue time.');

  const email = (payload.email || '').trim().toLowerCase();
  const provider: 'email' | 'google' =
    payload.firebase?.sign_in_provider === 'google.com' ? 'google' : 'email';

  return {
    uid: payload.sub,
    email,
    name: (payload.name || email.split('@')[0] || 'User').slice(0, 80),
    picture: payload.picture && payload.picture.startsWith('https://') ? payload.picture : undefined,
    provider,
  };
}

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

function validateStudentPhoto(photo: unknown): { ok: boolean; value?: string | null; error?: string } {
  if (photo === undefined) return { ok: true };
  if (photo === null || photo === '') return { ok: true, value: null };
  if (typeof photo !== 'string') {
    return { ok: false, error: 'Invalid student photo format.' };
  }
  if (photo.startsWith('data:')) {
    const match = ALLOWED_IMAGE_DATA_URL.exec(photo);
    if (!match) {
      return { ok: false, error: 'Student photo must be a JPG, PNG, WebP, or GIF image.' };
    }
    if (Buffer.byteLength(match[2], 'base64') > MAX_STUDENT_PHOTO_BYTES) {
      return { ok: false, error: 'Student photo must be 1 MB or smaller.' };
    }
    return { ok: true, value: photo };
  }
  if (photo.startsWith('https://') && photo.length <= 2048) {
    return { ok: true, value: photo };
  }
  return { ok: false, error: 'Invalid student photo URL.' };
}

function computeSubscription(user: AppUserRow, payments: SubPaymentRow[]) {
  const now = Date.now();
  const trialEndsMs = new Date(user.trial_ends_at).getTime();
  const subEndsMs = user.subscription_ends_at ? new Date(user.subscription_ends_at).getTime() : 0;
  const isSubscribed = subEndsMs > now;
  const isTrialActive = !isSubscribed && trialEndsMs > now;
  const isLocked = !isSubscribed && !isTrialActive;

  const targetEndsMs = isSubscribed ? subEndsMs : trialEndsMs;
  const daysRemaining = isLocked ? 0 : Math.max(0, Math.ceil((targetEndsMs - now) / DAY_MS));

  const normalizedPlan = normalizePlanId(user.active_plan);
  const maxStudents = isSubscribed
    ? normalizedPlan
      ? PLAN_CONFIG[normalizedPlan].maxStudents
      : TRIAL_MAX_STUDENTS
    : isTrialActive
      ? TRIAL_MAX_STUDENTS
      : 0;

  return {
    status: isSubscribed ? 'active' : isTrialActive ? 'trial' : 'expired',
    isLocked,
    isSubscribed,
    isTrialActive,
    trialDaysTotal: TRIAL_DAYS,
    trialEndsAt: user.trial_ends_at,
    subscriptionEndsAt: user.subscription_ends_at,
    activePlan: isSubscribed ? normalizedPlan : null,
    maxStudents,
    daysRemaining,
    payments: payments.map((p) => ({
      id: p.id,
      plan: normalizePlanId(p.plan) || 'starter',
      amount: p.amount,
      currency: p.currency,
      method: p.method,
      transactionId: p.transaction_id,
      payerName: p.payer_name || undefined,
      payerPhone: p.payer_phone || undefined,
      periodStart: p.period_start,
      periodEnd: p.period_end,
      status: p.status || 'approved',
      rejectionReason: p.rejection_reason || undefined,
      reviewedAt: p.reviewed_at || undefined,
      createdAt: p.created_at,
    })),
  };
}

function toPublicUser(user: AppUserRow) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || undefined,
    provider: user.provider,
    createdAt: user.created_at,
  };
}

async function ensureAppUser(client: SupabaseClient, fb: VerifiedFirebaseToken): Promise<AppUserRow> {
  const { data: existing, error: readErr } = await client
    .from('app_users')
    .select('*')
    .eq('id', fb.uid)
    .maybeSingle();

  if (readErr) throw new Error(readErr.message);
  if (existing) return existing as AppUserRow;

  const now = new Date();
  const trialEnds = new Date(now.getTime() + TRIAL_DAYS * DAY_MS);
  const newRow = {
    id: fb.uid,
    name: fb.name,
    email: fb.email,
    avatar: fb.picture || null,
    provider: fb.provider,
    created_at: now.toISOString(),
    trial_ends_at: trialEnds.toISOString(),
    subscription_ends_at: null,
    active_plan: null,
  };

  const { error: insertErr } = await client
    .from('app_users')
    .upsert(newRow, { onConflict: 'id', ignoreDuplicates: true });
  if (insertErr) throw new Error(insertErr.message);

  const { data: inserted, error: refetchErr } = await client
    .from('app_users')
    .select('*')
    .eq('id', fb.uid)
    .single();
  if (refetchErr || !inserted) throw new Error(refetchErr?.message || 'Could not create user profile.');

  // Initialize coaching settings row for the new owner
  await client.from('coaching_settings').upsert(
    {
      owner_id: fb.uid,
      center_name: `${fb.name} Coaching Center`,
      tagline: 'Focused Academic Coaching & Tuition Care',
      owner_name: fb.name,
      address: '',
      phone: '',
      email: fb.email,
      currency_symbol: '৳',
      currency_code: 'BDT',
      student_counter: 0,
      receipt_counter: 0,
    },
    { onConflict: 'owner_id', ignoreDuplicates: true }
  );

  return inserted as AppUserRow;
}

async function loadSubPayments(client: SupabaseClient, userId: string): Promise<SubPaymentRow[]> {
  const { data, error } = await client
    .from('subscription_payments')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(25);
  if (error) return [];
  return (data || []) as SubPaymentRow[];
}

interface AuthedRequest extends Request {
  fbUser?: VerifiedFirebaseToken;
  appUser?: AppUserRow;
}

function requireSupabase(_req: Request, res: Response, next: NextFunction) {
  if (!supabase) {
    res.status(503).json({
      error:
        'Supabase is not configured on the server yet. Add SUPABASE_URL and SUPABASE_SECRET_KEY in AI Studio Settings → Secrets.',
      code: 'SUPABASE_NOT_CONFIGURED',
    });
    return;
  }
  next();
}

async function requireFirebaseAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  try {
    const token = header.slice(7).trim();
    req.fbUser = await verifyFirebaseIdToken(token);
    req.appUser = await ensureAppUser(supabase!, req.fbUser);
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid session.';
    res.status(401).json({ error: msg });
  }
}

async function requireActiveAccess(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.appUser) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const payments = await loadSubPayments(supabase!, req.appUser.id);
  const sub = computeSubscription(req.appUser, payments);
  if (sub.isLocked) {
    res.status(402).json({
      error: 'Subscription expired. An active subscription is required to use this feature.',
      subscription: sub,
    });
    return;
  }
  next();
}

function timingSafeKeyEqual(provided: string, expected: string): boolean {
  const hashA = crypto.createHash('sha256').update(provided).digest();
  const hashB = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function verifyHmacSignature(rawBody: string, signatureHeader: string, secret: string): boolean {
  const cleaned = signatureHeader.replace(/^sha256=/i, '').trim().toLowerCase();
  if (!cleaned) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return timingSafeKeyEqual(cleaned, expected);
}

function requireExternalAdminApiKey(req: Request, res: Response, next: NextFunction) {
  if (!EXTERNAL_ADMIN_API_KEY && !CALLBACK_SIGNING_SECRET) {
    res.status(503).json({
      error: 'External admin API key is not configured. Set EXTERNAL_ADMIN_API_KEY in Secrets.',
      code: 'ADMIN_API_NOT_CONFIGURED',
    });
    return;
  }

  const headerKey = req.headers['x-api-key'];
  const authHeader = req.headers.authorization;
  let provided = '';
  if (typeof headerKey === 'string' && headerKey.trim()) {
    provided = headerKey.trim();
  } else if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    provided = authHeader.slice(7).trim();
  }

  if (EXTERNAL_ADMIN_API_KEY && provided && timingSafeKeyEqual(provided, EXTERNAL_ADMIN_API_KEY)) {
    next();
    return;
  }

  if (CALLBACK_SIGNING_SECRET) {
    const callbackSecret =
      (typeof req.headers['x-webhook-secret'] === 'string' && req.headers['x-webhook-secret'].trim()) ||
      (typeof req.headers['x-callback-secret'] === 'string' && req.headers['x-callback-secret'].trim()) ||
      '';
    if (callbackSecret && timingSafeKeyEqual(callbackSecret, CALLBACK_SIGNING_SECRET)) {
      next();
      return;
    }
    const sigHeader =
      (typeof req.headers['x-webhook-signature'] === 'string' && req.headers['x-webhook-signature']) ||
      (typeof req.headers['x-signature'] === 'string' && req.headers['x-signature']) ||
      '';
    const rawBody = (req as Request & { rawBody?: string }).rawBody || '';
    if (sigHeader && rawBody && verifyHmacSignature(rawBody, sigHeader, CALLBACK_SIGNING_SECRET)) {
      next();
      return;
    }
  }

  res.status(401).json({ error: 'Invalid or missing API key or signature.' });
}

function isSafeWebhookUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.startsWith('127.') ||
      host.startsWith('10.') ||
      host.startsWith('169.254.') ||
      host.startsWith('192.168.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

async function notifyAdminWebhook(payload: Record<string, unknown>) {
  if (!ADMIN_WEBHOOK_URL) return { ok: false, status: 0, error: 'ADMIN_WEBHOOK_URL not set' };
  const safeUrl = isSafeWebhookUrl(ADMIN_WEBHOOK_URL);
  if (!safeUrl) {
    console.warn('WebKino order POST skipped: ADMIN_WEBHOOK_URL must be a valid public http/https URL.');
    return { ok: false, status: 0, error: 'Invalid ADMIN_WEBHOOK_URL' };
  }
  const bodyStr = JSON.stringify(payload);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (EXTERNAL_ADMIN_API_KEY) {
    headers['x-api-key'] = EXTERNAL_ADMIN_API_KEY;
  }
  try {
    // 45s timeout allows free-tier Render target services to wake up from sleep
    const resp = await fetch(safeUrl.toString(), {
      method: 'POST',
      headers,
      body: bodyStr,
      signal: AbortSignal.timeout(45000),
    });
    const respText = (await resp.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    if (!resp.ok) {
      console.warn(`WebKino order POST failed — HTTP ${resp.status}: ${respText || '(empty body)'}`);
      return { ok: false, status: resp.status, error: respText || `HTTP ${resp.status}` };
    }
    console.log(`WebKino order POST succeeded — HTTP ${resp.status}: ${respText || 'OK'}`);
    return { ok: true, status: resp.status, body: respText };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.warn(`WebKino order POST network error: ${msg}`);
    return { ok: false, status: 0, error: msg };
  }
}

const PENDING_ORDER_STATUSES = new Set([
  'pending',
  'processing',
  'in_review',
  'under_review',
  'submitted',
  'waiting',
  'awaiting_approval',
  'unpaid',
]);

const APPROVED_ORDER_STATUSES = new Set([
  'approved',
  'accepted',
  'confirmed',
  'active',
  'completed',
  'paid',
  'verified',
  'success',
]);

const REJECTED_ORDER_STATUSES = new Set([
  'rejected',
  'cancelled',
  'canceled',
  'declined',
  'failed',
  'denied',
]);

function interpretOrderDecision(
  payload: Record<string, unknown>,
  source: 'webhook' | 'poll'
): 'approve' | 'reject' | 'pending' | 'unknown' {
  const event = typeof payload.event === 'string' ? payload.event.trim().toLowerCase() : '';
  const rawStatus =
    typeof payload.status === 'string'
      ? payload.status
      : typeof payload.order_status === 'string'
        ? payload.order_status
        : typeof payload.payment_status === 'string'
          ? payload.payment_status
          : '';
  const status = rawStatus.trim().toLowerCase();
  const approvedRaw = payload.approved !== undefined ? payload.approved : payload.is_approved;
  const approvedTrue =
    approvedRaw === true || approvedRaw === 'true' || approvedRaw === 1 || approvedRaw === '1';
  const approvedFalse =
    approvedRaw === false || approvedRaw === 'false' || approvedRaw === 0 || approvedRaw === '0';

  if (
    event === 'order.approved' ||
    event === 'order_approved' ||
    event === 'payment.approved' ||
    event === 'approved' ||
    APPROVED_ORDER_STATUSES.has(status) ||
    approvedTrue
  ) {
    return 'approve';
  }

  if (
    event === 'order.rejected' ||
    event === 'order_rejected' ||
    event === 'order.cancelled' ||
    event === 'order.canceled' ||
    event === 'payment.rejected' ||
    event === 'rejected' ||
    REJECTED_ORDER_STATUSES.has(status)
  ) {
    return 'reject';
  }

  if (PENDING_ORDER_STATUSES.has(status)) {
    return 'pending';
  }

  if (source === 'webhook' && approvedFalse && !status) {
    return 'reject';
  }

  return approvedFalse ? 'pending' : 'unknown';
}

type OrderTransitionResult =
  | { ok: true; order: Record<string, unknown> }
  | { ok: false; statusCode: number; error: string; currentStatus?: string };

async function processOrderApproval(orderId: string): Promise<OrderTransitionResult> {
  const { data: existing, error: fetchErr } = await supabase!
    .from('subscription_payments')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();
  if (fetchErr) throw new Error(fetchErr.message);
  if (!existing) {
    return { ok: false, statusCode: 404, error: 'Order not found.' };
  }
  const currentStatus = existing.status || 'approved';
  if (currentStatus === 'approved') {
    return {
      ok: false,
      statusCode: 409,
      error: 'Order is already approved.',
      currentStatus,
    };
  }

  const planId = normalizePlanId(existing.plan);
  if (!planId) {
    return { ok: false, statusCode: 400, error: 'Invalid plan on order.' };
  }
  const plan = PLAN_CONFIG[planId];

  const { data: userRow, error: userErr } = await supabase!
    .from('app_users')
    .select('*')
    .eq('id', existing.user_id)
    .maybeSingle();
  if (userErr) throw new Error(userErr.message);
  if (!userRow) {
    return { ok: false, statusCode: 404, error: 'User account not found.' };
  }

  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const curEndsMs = userRow.subscription_ends_at
    ? new Date(userRow.subscription_ends_at).getTime()
    : 0;
  const startMs = Math.max(now, curEndsMs);
  const endMs = startMs + plan.days * DAY_MS;
  const periodStart = new Date(startMs).toISOString();
  const periodEnd = new Date(endMs).toISOString();

  // Atomic transition from pending/rejected -> approved so duplicate callbacks cannot double-extend
  const { data: approvedRow, error: approveErr } = await supabase!
    .from('subscription_payments')
    .update({
      status: 'approved',
      period_start: periodStart,
      period_end: periodEnd,
      reviewed_at: nowIso,
      rejection_reason: null,
    })
    .eq('id', orderId)
    .in('status', ['pending', 'rejected'])
    .select('*')
    .maybeSingle();
  if (approveErr) throw new Error(approveErr.message);
  if (!approvedRow) {
    return { ok: false, statusCode: 409, error: 'Order was already processed.', currentStatus: 'processed' };
  }

  const { error: updUserErr } = await supabase!
    .from('app_users')
    .update({
      subscription_ends_at: periodEnd,
      active_plan: planId,
    })
    .eq('id', existing.user_id);
  if (updUserErr) throw new Error(updUserErr.message);

  const orderSummary = {
    id: approvedRow.id,
    status: 'approved',
    plan: planId,
    periodStart,
    periodEnd,
    reviewedAt: nowIso,
  };

  try {
    const payments = await loadSubPayments(supabase!, existing.user_id);
    const freshSub = computeSubscription(
      {
        ...(userRow as AppUserRow),
        subscription_ends_at: periodEnd,
        active_plan: planId,
      },
      payments
    );
    broadcastSupportEvent(existing.user_id, 'subscription:updated', {
      order: orderSummary,
      subscription: freshSub,
    });
  } catch (broadcastErr) {
    console.warn('Could not broadcast subscription approval:', broadcastErr);
  }

  return {
    ok: true,
    order: orderSummary,
  };
}

async function processOrderRejection(
  orderId: string,
  reason: string | null
): Promise<OrderTransitionResult> {
  const { data: existing, error: fetchErr } = await supabase!
    .from('subscription_payments')
    .select('id, user_id, status')
    .eq('id', orderId)
    .maybeSingle();
  if (fetchErr) throw new Error(fetchErr.message);
  if (!existing) {
    return { ok: false, statusCode: 404, error: 'Order not found.' };
  }
  const currentStatus = existing.status || 'approved';
  if (currentStatus !== 'pending') {
    return {
      ok: false,
      statusCode: 409,
      error: `Order is already ${currentStatus}.`,
      currentStatus,
    };
  }

  const nowIso = new Date().toISOString();
  const cleanReason = reason ? reason.trim().slice(0, 240) : null;
  const { data: rejectedRow, error: rejErr } = await supabase!
    .from('subscription_payments')
    .update({
      status: 'rejected',
      rejection_reason: cleanReason,
      reviewed_at: nowIso,
    })
    .eq('id', orderId)
    .eq('status', 'pending')
    .select('*')
    .maybeSingle();
  if (rejErr) throw new Error(rejErr.message);
  if (!rejectedRow) {
    return { ok: false, statusCode: 409, error: 'Order was already processed.', currentStatus: 'processed' };
  }

  const orderSummary = {
    id: rejectedRow.id,
    status: 'rejected',
    rejectionReason: rejectedRow.rejection_reason || null,
    reviewedAt: nowIso,
  };

  try {
    const { data: userRow } = await supabase!
      .from('app_users')
      .select('*')
      .eq('id', existing.user_id)
      .maybeSingle();
    if (userRow) {
      const payments = await loadSubPayments(supabase!, existing.user_id);
      const freshSub = computeSubscription(userRow as AppUserRow, payments);
      broadcastSupportEvent(existing.user_id, 'subscription:updated', {
        order: orderSummary,
        subscription: freshSub,
      });
    }
  } catch (broadcastErr) {
    console.warn('Could not broadcast subscription rejection:', broadcastErr);
  }

  return {
    ok: true,
    order: orderSummary,
  };
}

type SupportCategory = 'service_request' | 'support' | 'billing';

function normalizeSupportCategory(raw: unknown): SupportCategory {
  if (raw === 'support' || raw === 'billing' || raw === 'service_request') return raw;
  return 'service_request';
}

function isMissingChatTableError(err: { code?: string; message?: string } | null | undefined): boolean {
  if (!err) return false;
  if (err.code === '42P01' || err.code === 'PGRST205') return true;
  return /support_threads|support_messages/i.test(err.message || '');
}

const supportSseClients = new Map<string, Set<Response>>();

function subscribeSupportStream(userId: string, res: Response) {
  let set = supportSseClients.get(userId);
  if (!set) {
    set = new Set<Response>();
    supportSseClients.set(userId, set);
  }
  set.add(res);
}

function unsubscribeSupportStream(userId: string, res: Response) {
  const set = supportSseClients.get(userId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) {
    supportSseClients.delete(userId);
  }
}

function broadcastSupportEvent(userId: string, event: string, payload: unknown) {
  const set = supportSseClients.get(userId);
  if (!set || set.size === 0) return;
  const serialized = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of set) {
    if (!client.writableEnded) {
      client.write(serialized);
    }
  }
}

async function notifyAdminChatWebhook(payload: Record<string, unknown>) {
  if (!ADMIN_CHAT_WEBHOOK_URL) return;
  const safeUrl = isSafeWebhookUrl(ADMIN_CHAT_WEBHOOK_URL);
  if (!safeUrl) {
    console.warn('WebKino chat POST skipped: ADMIN_CHAT_WEBHOOK_URL must be a valid public http/https URL.');
    return;
  }
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (EXTERNAL_ADMIN_API_KEY) {
    headers['x-api-key'] = EXTERNAL_ADMIN_API_KEY;
  }
  try {
    const resp = await fetch(safeUrl.toString(), {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(30000),
    });
    if (resp.status === 404 && !process.env.ADMIN_CHAT_WEBHOOK_URL) {
      // Target admin server may fetch via GET /api/admin/chats without an inbound /api/integrations/chats webhook
      return;
    }
    if (!resp.ok) {
      const respText = (await resp.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200);
      console.warn(`WebKino chat webhook returned HTTP ${resp.status}: ${respText || '(empty body)'}`);
    }
  } catch (err) {
    if (process.env.ADMIN_CHAT_WEBHOOK_URL) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`WebKino chat webhook network error: ${msg}`);
    }
  }
}

function mapSupportMessageRow(row: Record<string, unknown>) {
  return {
    id: String(row.id || ''),
    userId: String(row.user_id || ''),
    sender: row.sender === 'admin' ? 'admin' : 'customer',
    senderName: String(row.sender_name || ''),
    category: normalizeSupportCategory(row.category),
    message: String(row.message || ''),
    createdAt: String(row.created_at || ''),
  };
}

function mapSupportThreadRow(row: Record<string, unknown>) {
  return {
    userId: String(row.user_id || ''),
    userName: String(row.user_name || ''),
    userEmail: String(row.user_email || ''),
    status: row.status === 'resolved' ? 'resolved' : 'open',
    lastMessage: String(row.last_message || ''),
    lastSender: row.last_sender === 'admin' ? 'admin' : 'customer',
    unreadForAdmin: Number(row.unread_for_admin || 0),
    unreadForCustomer: Number(row.unread_for_customer || 0),
    lastMessageAt: String(row.last_message_at || ''),
    updatedAt: String(row.updated_at || ''),
  };
}

async function saveAdminChatReply(options: {
  userId: string;
  message: string;
  adminName?: string;
  category?: SupportCategory;
}): Promise<
  | { ok: true; message: ReturnType<typeof mapSupportMessageRow>; thread: ReturnType<typeof mapSupportThreadRow> }
  | { ok: false; statusCode: number; error: string; code?: string }
> {
  const cleanUserId = options.userId.trim();
  const cleanMsg = options.message.trim().slice(0, 2000);
  const cleanAdminName = (options.adminName || 'WebKino Support').trim().slice(0, 80) || 'WebKino Support';
  if (!cleanUserId) {
    return { ok: false, statusCode: 400, error: 'Customer userId is required.' };
  }
  if (!cleanMsg) {
    return { ok: false, statusCode: 400, error: 'Reply message cannot be empty.' };
  }

  const { data: userRow, error: userErr } = await supabase!
    .from('app_users')
    .select('id, name, email')
    .eq('id', cleanUserId)
    .maybeSingle();
  if (userErr) return { ok: false, statusCode: 500, error: userErr.message };
  if (!userRow) return { ok: false, statusCode: 404, error: 'Customer account not found.' };

  const { data: existingThread, error: threadReadErr } = await supabase!
    .from('support_threads')
    .select('*')
    .eq('user_id', cleanUserId)
    .maybeSingle();
  if (threadReadErr) {
    if (isMissingChatTableError(threadReadErr)) {
      return {
        ok: false,
        statusCode: 503,
        code: 'CHAT_TABLES_MISSING',
        error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
      };
    }
    return { ok: false, statusCode: 500, error: threadReadErr.message };
  }

  const nowIso = new Date().toISOString();
  const msgRow = {
    id: uid('cmsg'),
    user_id: cleanUserId,
    sender: 'admin' as const,
    sender_name: cleanAdminName,
    category: options.category || 'support',
    message: cleanMsg,
    created_at: nowIso,
  };

  const { data: insertedMsg, error: msgErr } = await supabase!
    .from('support_messages')
    .insert(msgRow)
    .select('*')
    .single();
  if (msgErr) {
    if (isMissingChatTableError(msgErr)) {
      return {
        ok: false,
        statusCode: 503,
        code: 'CHAT_TABLES_MISSING',
        error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
      };
    }
    return { ok: false, statusCode: 500, error: msgErr.message };
  }

  const nextUnreadCustomer = Number(existingThread?.unread_for_customer || 0) + 1;
  const threadRow = {
    user_id: cleanUserId,
    user_name: userRow.name || existingThread?.user_name || 'Customer',
    user_email: userRow.email || existingThread?.user_email || '',
    status: 'open',
    last_message: cleanMsg.slice(0, 300),
    last_sender: 'admin',
    unread_for_admin: 0,
    unread_for_customer: nextUnreadCustomer,
    last_message_at: nowIso,
    updated_at: nowIso,
  };

  const { data: upsertedThread, error: threadErr } = await supabase!
    .from('support_threads')
    .upsert(threadRow, { onConflict: 'user_id' })
    .select('*')
    .single();
  if (threadErr) return { ok: false, statusCode: 500, error: threadErr.message };

  const mappedMsg = mapSupportMessageRow(insertedMsg as Record<string, unknown>);
  const mappedThread = mapSupportThreadRow(upsertedThread as Record<string, unknown>);
  broadcastSupportEvent(cleanUserId, 'chat:message', {
    message: mappedMsg,
    thread: mappedThread,
  });

  return { ok: true, message: mappedMsg, thread: mappedThread };
}

async function startServer() {
  const app = express();
  app.use('/api', (req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      const allowedList = (process.env.CORS_ORIGINS || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (allowedList.length === 0) {
        res.setHeader('Access-Control-Allow-Origin', '*');
      } else if (allowedList.includes(origin)) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Vary', 'Origin');
      }
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-api-key');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });
  app.use(
    express.json({
      limit: '4mb',
      verify: (req, _res, buf) => {
        (req as Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  app.get('/api/config', (_req, res) => {
    res.json({
      supabaseConfigured: Boolean(supabase),
      firebaseProjectId: FIREBASE_PROJECT_ID,
      trialDays: TRIAL_DAYS,
      approvalRequired: Boolean(EXTERNAL_ADMIN_API_KEY || CALLBACK_SIGNING_SECRET),
      plans: PLAN_CONFIG,
    });
  });

  // Shared server-side Google Drive download proxy (hardcoded allowlisted IDs — downloads stay on-site)
  async function streamDriveAsset(
    req: Request,
    res: Response,
    options: {
      driveId: string;
      filename: string;
      contentType: string;
    }
  ) {
    if (!/^[a-zA-Z0-9_-]{10,80}$/.test(options.driveId)) {
      res.status(400).json({ error: 'Invalid file configuration.' });
      return;
    }

    const buildDriveUrl = (confirmUuid?: string) => {
      const u = new URL('https://drive.usercontent.google.com/download');
      u.searchParams.set('id', options.driveId);
      u.searchParams.set('export', 'download');
      u.searchParams.set('confirm', 't');
      if (confirmUuid) u.searchParams.set('uuid', confirmUuid);
      return u.toString();
    };

    const controller = new AbortController();
    const headerTimeout = setTimeout(() => controller.abort(), 30_000);
    let handedOffRedirect = false;
    const onClientClose = () => {
      if (!res.writableEnded) {
        controller.abort();
      }
    };
    req.on('close', onClientClose);

    try {
      let targetUrl = buildDriveUrl();
      let upstream = await fetch(targetUrl, {
        redirect: 'follow',
        signal: controller.signal,
      });

      const ct = (upstream.headers.get('content-type') || '').toLowerCase();
      if (upstream.ok && ct.includes('text/html')) {
        const html = await upstream.text();
        const uuidMatch = html.match(/name="uuid"\s+value="([a-zA-Z0-9_-]+)"/);
        if (uuidMatch) {
          targetUrl = buildDriveUrl(uuidMatch[1]);
          upstream = await fetch(targetUrl, {
            redirect: 'follow',
            signal: controller.signal,
          });
        } else {
          clearTimeout(headerTimeout);
          res.status(502).json({ error: 'File download is temporarily unavailable.' });
          return;
        }
      }

      clearTimeout(headerTimeout);

      if (!upstream.ok || !upstream.body) {
        res.status(upstream.status || 502).json({ error: 'Failed to fetch file.' });
        return;
      }

      const contentLengthHeader = upstream.headers.get('content-length');
      const contentLengthNum = contentLengthHeader ? Number(contentLengthHeader) : 0;

      // Cloud Run / proxy layers cap HTTP/1.1 streamed responses at 32 MiB; redirect large binaries directly to Google's attachment CDN.
      if (contentLengthNum > 20 * 1024 * 1024) {
        handedOffRedirect = true;
        controller.abort();
        res.setHeader('Cache-Control', 'no-store');
        res.redirect(302, upstream.url || targetUrl);
        return;
      }

      res.setHeader('Content-Type', options.contentType);
      res.setHeader('Content-Disposition', `attachment; filename="${options.filename}"`);
      res.setHeader('Cache-Control', 'public, max-age=300');
      if (contentLengthHeader) {
        res.setHeader('Content-Length', contentLengthHeader);
      }

      const nodeStream = Readable.fromWeb(upstream.body as import('node:stream/web').ReadableStream);
      nodeStream.on('error', () => {
        if (!res.headersSent) {
          res.status(502).end();
        } else {
          res.end();
        }
      });
      nodeStream.pipe(res);
    } catch {
      clearTimeout(headerTimeout);
      if (!handedOffRedirect && !res.headersSent) {
        res.status(502).json({ error: 'Failed to download file.' });
      }
    } finally {
      req.off('close', onClientClose);
    }
  }

  app.get('/api/download/android-apk', (req, res) => {
    const driveId = (process.env.ANDROID_APK_DRIVE_ID || '1QiQkvuJyxeWVOoqyNUIK-_Ydf3ow5mR7').trim();
    void streamDriveAsset(req, res, {
      driveId,
      filename: 'StudentMS.apk',
      contentType: 'application/vnd.android.package-archive',
    });
  });

  app.get('/api/download/windows-exe', (req, res) => {
    const driveId = (process.env.WINDOWS_EXE_DRIVE_ID || '1gH12NNV_ySRxshLBwmA4IjhBjjNKlphm').trim();
    void streamDriveAsset(req, res, {
      driveId,
      filename: 'StudentMS-Setup.exe',
      contentType: 'application/vnd.microsoft.portable-executable',
    });
  });

  app.get('/api/me', requireSupabase, requireFirebaseAuth, async (req: AuthedRequest, res) => {
    try {
      const payments = await loadSubPayments(supabase!, req.appUser!.id);
      res.json({
        user: toPublicUser(req.appUser!),
        subscription: computeSubscription(req.appUser!, payments),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Database error.' });
    }
  });

  app.post(
    '/api/subscription/activate',
    requireSupabase,
    requireFirebaseAuth,
    async (req: AuthedRequest, res) => {
      const planRaw = req.body?.plan;
      const methodRaw = req.body?.method;
      const transactionId =
        typeof req.body?.transactionId === 'string' ? req.body.transactionId.trim().slice(0, 80) : '';
      const payerName =
        typeof req.body?.payerName === 'string' ? req.body.payerName.trim().slice(0, 80) : '';
      const payerPhone =
        typeof req.body?.payerPhone === 'string' ? req.body.payerPhone.trim().slice(0, 24) : null;

      const planId = normalizePlanId(planRaw);
      if (!planId) {
        res.status(400).json({ error: 'Please select a valid subscription plan.' });
        return;
      }
      if (!VALID_SUB_METHODS.has(methodRaw)) {
        res.status(400).json({ error: 'Only bKash and Nagad payments are accepted.' });
        return;
      }
      const method: PayMethod = methodRaw;
      if (payerName.length < 2) {
        res.status(400).json({ error: 'Please enter your name.' });
        return;
      }
      if (!payerPhone || payerPhone.length < 6) {
        res.status(400).json({ error: 'Please enter the phone number you sent money from.' });
        return;
      }
      if (transactionId.length < 4) {
        res.status(400).json({ error: 'Please enter a valid transaction ID (at least 4 characters).' });
        return;
      }

      try {
        // Guard against reusing an existing transaction ID across all accounts
        const { data: dup } = await supabase!
          .from('subscription_payments')
          .select('id')
          .ilike('transaction_id', transactionId)
          .limit(1);
        if (dup && dup.length > 0) {
          res.status(409).json({ error: 'This transaction ID has already been used.' });
          return;
        }

        const plan = PLAN_CONFIG[planId];
        const now = Date.now();
        const nowIso = new Date(now).toISOString();
        const needsApproval = Boolean(EXTERNAL_ADMIN_API_KEY || CALLBACK_SIGNING_SECRET);
        const currentEndsMs = req.appUser!.subscription_ends_at
          ? new Date(req.appUser!.subscription_ends_at).getTime()
          : 0;
        const startMs = Math.max(now, currentEndsMs);
        const endMs = startMs + plan.days * DAY_MS;

        const baseRow = {
          id: uid('subpay'),
          user_id: req.appUser!.id,
          plan: planId,
          amount: plan.amount,
          currency: plan.currency,
          method,
          transaction_id: transactionId,
          payer_phone: payerPhone || null,
          period_start: new Date(startMs).toISOString(),
          period_end: new Date(endMs).toISOString(),
          status: needsApproval ? 'pending' : 'approved',
          created_at: nowIso,
        };

        let { error: payErr } = await supabase!
          .from('subscription_payments')
          .insert({ ...baseRow, payer_name: payerName });
        // Backward compatibility if payer_name column hasn't been added via SQL migration yet
        if (payErr && payErr.code === '42703') {
          const retry = await supabase!.from('subscription_payments').insert(baseRow);
          payErr = retry.error;
        }
        if (payErr) {
          if (payErr.code === '23505') {
            res.status(409).json({ error: 'This transaction ID has already been used.' });
            return;
          }
          throw new Error(payErr.message);
        }

        // Send new order to WebKino's external order API (without exposing secrets)
        void notifyAdminWebhook({
          external_order_id: baseRow.id,
          customer_name: payerName || req.appUser!.name,
          customer_email: req.appUser!.email,
          customer_phone: payerPhone,
          plan_name: planId,
          amount: plan.amount,
          currency: 'BDT',
          payment_method: method,
          sender_number: payerPhone,
          trx_id: transactionId,
        });

        if (needsApproval) {
          const payments = await loadSubPayments(supabase!, req.appUser!.id);
          res.json({
            orderStatus: 'pending',
            subscription: computeSubscription(req.appUser!, payments),
          });
          return;
        }

        const { data: updatedUser, error: updErr } = await supabase!
          .from('app_users')
          .update({
            subscription_ends_at: baseRow.period_end,
            active_plan: planId,
          })
          .eq('id', req.appUser!.id)
          .select('*')
          .single();
        if (updErr) throw new Error(updErr.message);

        const payments = await loadSubPayments(supabase!, req.appUser!.id);
        res.json({
          orderStatus: 'approved',
          subscription: computeSubscription(updatedUser as AppUserRow, payments),
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Subscription error.' });
      }
    }
  );

  // --- External Admin Panel Order Sync & Approval API (protected by EXTERNAL_ADMIN_API_KEY) ---
  app.get('/api/admin/orders', requireSupabase, requireExternalAdminApiKey, async (req, res) => {
    try {
      const statusFilter =
        typeof req.query.status === 'string' &&
        ['pending', 'approved', 'rejected'].includes(req.query.status)
          ? req.query.status
          : null;

      let query = supabase!
        .from('subscription_payments')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (statusFilter) {
        query = query.eq('status', statusFilter);
      }
      const { data: orders, error: ordErr } = await query;
      if (ordErr) throw new Error(ordErr.message);

      const userIds = Array.from(new Set((orders || []).map((o) => o.user_id)));
      const userMap = new Map<string, { name: string; email: string }>();
      if (userIds.length > 0) {
        const { data: users } = await supabase!
          .from('app_users')
          .select('id, name, email')
          .in('id', userIds);
        for (const u of users || []) {
          userMap.set(u.id, { name: u.name, email: u.email });
        }
      }

      res.json({
        source: 'student-management-system',
        orders: (orders || []).map((o) => {
          const u = userMap.get(o.user_id);
          return {
            id: o.id,
            source: 'student-management-system',
            userId: o.user_id,
            userName: u?.name || 'Unknown',
            userEmail: u?.email || '',
            payerName: o.payer_name || u?.name || 'Unknown',
            plan: normalizePlanId(o.plan) || o.plan,
            amount: o.amount,
            currency: o.currency,
            method: o.method,
            transactionId: o.transaction_id,
            payerPhone: o.payer_phone || null,
            status: o.status || 'approved',
            rejectionReason: o.rejection_reason || null,
            periodStart: o.period_start,
            periodEnd: o.period_end,
            reviewedAt: o.reviewed_at || null,
            createdAt: o.created_at,
          };
        }),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load orders.' });
    }
  });

  app.post(
    '/api/admin/orders/:id/approve',
    requireSupabase,
    requireExternalAdminApiKey,
    async (req, res) => {
      const orderId = String(req.params.id || '').trim();
      if (!orderId) {
        res.status(400).json({ error: 'Order ID is required.' });
        return;
      }
      try {
        const result = await processOrderApproval(orderId);
        if (!result.ok) {
          res.status(result.statusCode).json({ error: result.error });
          return;
        }
        res.json({ ok: true, order: result.order });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Approval error.' });
      }
    }
  );

  app.post(
    '/api/admin/orders/:id/reject',
    requireSupabase,
    requireExternalAdminApiKey,
    async (req, res) => {
      const orderId = String(req.params.id || '').trim();
      const reason =
        typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 240) : null;
      if (!orderId) {
        res.status(400).json({ error: 'Order ID is required.' });
        return;
      }
      try {
        const result = await processOrderRejection(orderId, reason);
        if (!result.ok) {
          res.status(result.statusCode).json({ error: result.error });
          return;
        }
        res.json({ ok: true, order: result.order });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Rejection error.' });
      }
    }
  );

  // --- Public WebKino Approval/Rejection Callback Receiver ---
  app.post('/api/webhooks/webkino', requireSupabase, async (req, res) => {
    if (!CALLBACK_SIGNING_SECRET && !EXTERNAL_ADMIN_API_KEY) {
      res.status(503).json({ error: 'Webhook signing secret is not configured.' });
      return;
    }

    const rawBody = (req as Request & { rawBody?: string }).rawBody || '';
    if (CALLBACK_SIGNING_SECRET) {
      const sigHeader = req.headers['x-webkino-signature'];
      const tsHeader = req.headers['x-webkino-timestamp'];
      const signature = typeof sigHeader === 'string' ? sigHeader.trim() : '';
      const timestamp = typeof tsHeader === 'string' ? tsHeader.trim() : '';
      if (!signature || !timestamp || !rawBody) {
        res.status(401).json({ error: 'Missing X-WebKino-Signature or X-WebKino-Timestamp header.' });
        return;
      }
      const signedPayload = `${timestamp}.${rawBody}`;
      if (!verifyHmacSignature(signedPayload, signature, CALLBACK_SIGNING_SECRET)) {
        res.status(401).json({ error: 'Invalid X-WebKino-Signature.' });
        return;
      }
    } else if (EXTERNAL_ADMIN_API_KEY) {
      const headerKey = typeof req.headers['x-api-key'] === 'string' ? req.headers['x-api-key'].trim() : '';
      if (!headerKey || !timingSafeKeyEqual(headerKey, EXTERNAL_ADMIN_API_KEY)) {
        res.status(401).json({ error: 'Invalid or missing x-api-key.' });
        return;
      }
    }

    const event = typeof req.body?.event === 'string' ? req.body.event.trim().toLowerCase() : '';

    if (event === 'chat.reply') {
      const targetUserId =
        typeof req.body?.user_id === 'string'
          ? req.body.user_id.trim()
          : typeof req.body?.customer_id === 'string'
            ? req.body.customer_id.trim()
            : '';
      const replyText = typeof req.body?.message === 'string' ? req.body.message : '';
      const adminName = typeof req.body?.admin_name === 'string' ? req.body.admin_name : undefined;
      try {
        const result = await saveAdminChatReply({
          userId: targetUserId,
          message: replyText,
          adminName,
        });
        if (!result.ok) {
          res.status(result.statusCode).json({ error: result.error, code: result.code });
          return;
        }
        res.json({ ok: true, message: result.message, thread: result.thread });
        return;
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Chat reply webhook error.' });
        return;
      }
    }

    const externalOrderId =
      typeof req.body?.external_order_id === 'string'
        ? req.body.external_order_id.trim()
        : typeof req.body?.order_id === 'string'
          ? req.body.order_id.trim()
          : '';
    const adminNotes =
      typeof req.body?.admin_notes === 'string'
        ? req.body.admin_notes.trim().slice(0, 240)
        : typeof req.body?.rejection_reason === 'string'
          ? req.body.rejection_reason.trim().slice(0, 240)
          : null;

    if (!externalOrderId) {
      res.status(400).json({ error: 'external_order_id is required.' });
      return;
    }

    const decision = interpretOrderDecision((req.body || {}) as Record<string, unknown>, 'webhook');
    console.log(
      `WebKino webhook received for ${externalOrderId}: decision=${decision} event=${String(req.body?.event ?? '')} status=${String(req.body?.status ?? '')} approved=${String(req.body?.approved ?? '')}`
    );

    if (decision === 'pending') {
      res.json({ ok: true, external_order_id: externalOrderId, status: 'pending' });
      return;
    }

    if (decision !== 'approve' && decision !== 'reject') {
      res.status(400).json({ error: 'Unrecognized callback event/status.' });
      return;
    }

    try {
      const result =
        decision === 'approve'
          ? await processOrderApproval(externalOrderId)
          : await processOrderRejection(externalOrderId, adminNotes);

      if (!result.ok) {
        if (result.statusCode === 409) {
          // Idempotent 200 so WebKino doesn't keep retrying already-processed orders
          res.json({ ok: true, already_processed: true, status: result.currentStatus });
          return;
        }
        res.status(result.statusCode).json({ error: result.error });
        return;
      }

      console.log(`WebKino callback processed: ${externalOrderId} -> ${decision === 'approve' ? 'approved' : 'rejected'}`);
      res.json({ ok: true, external_order_id: externalOrderId, order: result.order });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Callback processing error.' });
    }
  });

  // --- Authenticated Order Status Sync via GET ${ADMIN_WEBHOOK_URL}/${external_order_id} ---
  app.get(
    '/api/subscription/orders/:id/status',
    requireSupabase,
    requireFirebaseAuth,
    async (req: AuthedRequest, res) => {
      const orderId = String(req.params.id || '').trim();
      if (!orderId) {
        res.status(400).json({ error: 'Order ID is required.' });
        return;
      }
      try {
        const { data: localOrder, error: localErr } = await supabase!
          .from('subscription_payments')
          .select('*')
          .eq('id', orderId)
          .eq('user_id', req.appUser!.id)
          .maybeSingle();
        if (localErr) throw new Error(localErr.message);
        if (!localOrder) {
          res.status(404).json({ error: 'Order not found.' });
          return;
        }

        let remoteData: Record<string, unknown> | null = null;
        if (EXTERNAL_ADMIN_API_KEY && ADMIN_WEBHOOK_URL) {
          const baseClean = ADMIN_WEBHOOK_URL.replace(/\/+$/, '');
          const statusUrl = isSafeWebhookUrl(`${baseClean}/${encodeURIComponent(orderId)}`);
          if (statusUrl) {
            const resp = await fetch(statusUrl.toString(), {
              method: 'GET',
              headers: { 'x-api-key': EXTERNAL_ADMIN_API_KEY },
              signal: AbortSignal.timeout(25000),
            });
            const text = await resp.text().catch(() => '');
            if (!resp.ok) {
              if (resp.status !== 404) {
                console.warn(`WebKino status GET failed — HTTP ${resp.status}: ${text.slice(0, 200)}`);
              }
            } else {
              try {
                const parsed = JSON.parse(text) as Record<string, unknown>;
                remoteData = parsed;
                const nested = (parsed.order && typeof parsed.order === 'object'
                  ? (parsed.order as Record<string, unknown>)
                  : parsed);
                const rNotes =
                  typeof nested.admin_notes === 'string'
                    ? nested.admin_notes
                    : typeof nested.rejection_reason === 'string'
                      ? nested.rejection_reason
                      : null;

                const decision = interpretOrderDecision(nested, 'poll');
                const localStatus = localOrder.status || 'approved';
                if (decision === 'approve' && (localStatus === 'pending' || (localStatus === 'rejected' && !localOrder.rejection_reason))) {
                  await processOrderApproval(orderId);
                } else if (decision === 'reject' && localStatus === 'pending') {
                  await processOrderRejection(orderId, rNotes);
                }
              } catch {
                console.warn('WebKino status GET returned non-JSON body.');
              }
            }
          }
        }

        const { data: freshUser } = await supabase!
          .from('app_users')
          .select('*')
          .eq('id', req.appUser!.id)
          .single();
        const payments = await loadSubPayments(supabase!, req.appUser!.id);
        res.json({
          subscription: computeSubscription((freshUser || req.appUser!) as AppUserRow, payments),
          remote: remoteData,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Status check error.' });
      }
    }
  );

  // --- Customer Dashboard <-> WebKino Admin Support & Service Request Chat ---
  app.get(
    '/api/support/unread',
    requireSupabase,
    requireFirebaseAuth,
    async (req: AuthedRequest, res) => {
      try {
        const { data, error } = await supabase!
          .from('support_threads')
          .select('unread_for_customer')
          .eq('user_id', req.appUser!.id)
          .maybeSingle();
        if (error) {
          if (isMissingChatTableError(error)) {
            res.json({ unreadCount: 0, tablesMissing: true });
            return;
          }
          throw new Error(error.message);
        }
        res.json({ unreadCount: Number(data?.unread_for_customer || 0), tablesMissing: false });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load unread count.' });
      }
    }
  );

  app.get(
    '/api/support/messages',
    requireSupabase,
    requireFirebaseAuth,
    async (req: AuthedRequest, res) => {
      const userId = req.appUser!.id;
      try {
        const [threadRes, msgsRes] = await Promise.all([
          supabase!.from('support_threads').select('*').eq('user_id', userId).maybeSingle(),
          supabase!
            .from('support_messages')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: true })
            .limit(300),
        ]);

        const firstErr = threadRes.error || msgsRes.error;
        if (firstErr) {
          if (isMissingChatTableError(firstErr)) {
            res.status(503).json({
              code: 'CHAT_TABLES_MISSING',
              error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
            });
            return;
          }
          throw new Error(firstErr.message);
        }

        if (threadRes.data && Number(threadRes.data.unread_for_customer || 0) > 0) {
          await supabase!
            .from('support_threads')
            .update({ unread_for_customer: 0, updated_at: new Date().toISOString() })
            .eq('user_id', userId);
        }

        res.json({
          thread: threadRes.data
            ? {
                ...mapSupportThreadRow(threadRes.data as Record<string, unknown>),
                unreadForCustomer: 0,
              }
            : null,
          messages: (msgsRes.data || []).map((r) => mapSupportMessageRow(r as Record<string, unknown>)),
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load chat messages.' });
      }
    }
  );

  app.post(
    '/api/support/read',
    requireSupabase,
    requireFirebaseAuth,
    async (req: AuthedRequest, res) => {
      try {
        const { error } = await supabase!
          .from('support_threads')
          .update({ unread_for_customer: 0, updated_at: new Date().toISOString() })
          .eq('user_id', req.appUser!.id);
        if (error && !isMissingChatTableError(error)) {
          throw new Error(error.message);
        }
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to mark chat read.' });
      }
    }
  );

  app.post(
    '/api/support/messages',
    requireSupabase,
    requireFirebaseAuth,
    async (req: AuthedRequest, res) => {
      const userId = req.appUser!.id;
      const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
      const category = normalizeSupportCategory(req.body?.category);
      if (!rawMessage) {
        res.status(400).json({ error: 'Message cannot be empty.' });
        return;
      }
      const cleanMessage = rawMessage.slice(0, 2000);

      try {
        const { data: existingThread, error: threadReadErr } = await supabase!
          .from('support_threads')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle();
        if (threadReadErr) {
          if (isMissingChatTableError(threadReadErr)) {
            res.status(503).json({
              code: 'CHAT_TABLES_MISSING',
              error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
            });
            return;
          }
          throw new Error(threadReadErr.message);
        }

        const nowIso = new Date().toISOString();
        const msgRow = {
          id: uid('cmsg'),
          user_id: userId,
          sender: 'customer' as const,
          sender_name: req.appUser!.name || 'Customer',
          category,
          message: cleanMessage,
          created_at: nowIso,
        };

        const { data: insertedMsg, error: insErr } = await supabase!
          .from('support_messages')
          .insert(msgRow)
          .select('*')
          .single();
        if (insErr) {
          if (isMissingChatTableError(insErr)) {
            res.status(503).json({
              code: 'CHAT_TABLES_MISSING',
              error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
            });
            return;
          }
          throw new Error(insErr.message);
        }

        const nextUnreadAdmin = Number(existingThread?.unread_for_admin || 0) + 1;
        const threadRow = {
          user_id: userId,
          user_name: req.appUser!.name || 'Customer',
          user_email: req.appUser!.email || '',
          status: 'open',
          last_message: cleanMessage.slice(0, 300),
          last_sender: 'customer',
          unread_for_admin: nextUnreadAdmin,
          unread_for_customer: 0,
          last_message_at: nowIso,
          updated_at: nowIso,
        };

        const { data: upsertedThread, error: threadErr } = await supabase!
          .from('support_threads')
          .upsert(threadRow, { onConflict: 'user_id' })
          .select('*')
          .single();
        if (threadErr) throw new Error(threadErr.message);

        const mappedMsg = mapSupportMessageRow(insertedMsg as Record<string, unknown>);
        const mappedThread = mapSupportThreadRow(upsertedThread as Record<string, unknown>);
        broadcastSupportEvent(userId, 'chat:message', {
          message: mappedMsg,
          thread: mappedThread,
        });

        void notifyAdminChatWebhook({
          event: 'chat.message',
          source: 'student-management-system',
          thread_id: userId,
          customer_id: userId,
          customer_name: req.appUser!.name,
          customer_email: req.appUser!.email,
          active_plan: req.appUser!.active_plan || null,
          category,
          message_id: mappedMsg.id,
          sender: 'customer',
          message: mappedMsg.message,
          created_at: mappedMsg.createdAt,
        });

        res.status(201).json({ ok: true, message: mappedMsg, thread: mappedThread });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to send message.' });
      }
    }
  );

  app.get(
    '/api/support/stream',
    requireSupabase,
    requireFirebaseAuth,
    (req: AuthedRequest, res) => {
      const userId = req.appUser!.id;
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      subscribeSupportStream(userId, res);
      res.write(`event: ready\ndata: ${JSON.stringify({ ok: true })}\n\n`);

      const keepAlive = setInterval(() => {
        if (!res.writableEnded) {
          res.write(': keepalive\n\n');
        }
      }, 25000);

      req.on('close', () => {
        clearInterval(keepAlive);
        unsubscribeSupportStream(userId, res);
      });
    }
  );

  // --- External WebKino Admin Panel Chat API (protected by EXTERNAL_ADMIN_API_KEY) ---
  app.get('/api/admin/chats', requireSupabase, requireExternalAdminApiKey, async (req, res) => {
    try {
      const statusFilter =
        typeof req.query.status === 'string' && ['open', 'resolved'].includes(req.query.status)
          ? req.query.status
          : null;
      const userFilter =
        typeof req.query.userId === 'string' && req.query.userId.trim()
          ? req.query.userId.trim()
          : null;

      let query = supabase!
        .from('support_threads')
        .select('*')
        .order('last_message_at', { ascending: false })
        .limit(200);
      if (statusFilter) query = query.eq('status', statusFilter);
      if (userFilter) query = query.eq('user_id', userFilter);

      const { data: threads, error } = await query;
      if (error) {
        if (isMissingChatTableError(error)) {
          res.status(503).json({
            code: 'CHAT_TABLES_MISSING',
            error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
          });
          return;
        }
        throw new Error(error.message);
      }

      const userIds = Array.from(new Set((threads || []).map((t) => String(t.user_id))));
      const userMeta = new Map<string, { activePlan: string | null; subscriptionEndsAt: string | null }>();
      if (userIds.length > 0) {
        const { data: users } = await supabase!
          .from('app_users')
          .select('id, active_plan, subscription_ends_at')
          .in('id', userIds);
        for (const u of users || []) {
          userMeta.set(String(u.id), {
            activePlan: u.active_plan ? String(u.active_plan) : null,
            subscriptionEndsAt: u.subscription_ends_at ? String(u.subscription_ends_at) : null,
          });
        }
      }

      res.json({
        source: 'student-management-system',
        threads: (threads || []).map((t) => {
          const mapped = mapSupportThreadRow(t as Record<string, unknown>);
          const meta = userMeta.get(mapped.userId);
          return {
            ...mapped,
            activePlan: meta?.activePlan || null,
            subscriptionEndsAt: meta?.subscriptionEndsAt || null,
          };
        }),
      });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load admin chats.' });
    }
  });

  app.get(
    '/api/admin/chats/:userId/messages',
    requireSupabase,
    requireExternalAdminApiKey,
    async (req, res) => {
      const targetUserId = String(req.params.userId || '').trim();
      if (!targetUserId) {
        res.status(400).json({ error: 'userId is required.' });
        return;
      }
      try {
        const [threadRes, msgsRes] = await Promise.all([
          supabase!.from('support_threads').select('*').eq('user_id', targetUserId).maybeSingle(),
          supabase!
            .from('support_messages')
            .select('*')
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: true })
            .limit(300),
        ]);

        const firstErr = threadRes.error || msgsRes.error;
        if (firstErr) {
          if (isMissingChatTableError(firstErr)) {
            res.status(503).json({
              code: 'CHAT_TABLES_MISSING',
              error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
            });
            return;
          }
          throw new Error(firstErr.message);
        }

        if (threadRes.data && Number(threadRes.data.unread_for_admin || 0) > 0) {
          await supabase!
            .from('support_threads')
            .update({ unread_for_admin: 0, updated_at: new Date().toISOString() })
            .eq('user_id', targetUserId);
        }

        res.json({
          source: 'student-management-system',
          thread: threadRes.data
            ? {
                ...mapSupportThreadRow(threadRes.data as Record<string, unknown>),
                unreadForAdmin: 0,
              }
            : null,
          messages: (msgsRes.data || []).map((r) => mapSupportMessageRow(r as Record<string, unknown>)),
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load thread messages.' });
      }
    }
  );

  const handleAdminChatReply = async (req: Request, res: Response) => {
    const targetUserId = String(req.params.userId || '').trim();
    const message = typeof req.body?.message === 'string' ? req.body.message : '';
    const adminName =
      typeof req.body?.adminName === 'string'
        ? req.body.adminName
        : typeof req.body?.admin_name === 'string'
          ? req.body.admin_name
          : undefined;
    try {
      const result = await saveAdminChatReply({ userId: targetUserId, message, adminName });
      if (!result.ok) {
        res.status(result.statusCode).json({ error: result.error, code: result.code });
        return;
      }
      res.status(201).json({ ok: true, message: result.message, thread: result.thread });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to send reply.' });
    }
  };

  app.post('/api/admin/chats/:userId/reply', requireSupabase, requireExternalAdminApiKey, handleAdminChatReply);
  app.post('/api/admin/chats/:userId/messages', requireSupabase, requireExternalAdminApiKey, handleAdminChatReply);

  app.post(
    '/api/admin/chats/:userId/status',
    requireSupabase,
    requireExternalAdminApiKey,
    async (req, res) => {
      const targetUserId = String(req.params.userId || '').trim();
      const status = req.body?.status === 'resolved' ? 'resolved' : 'open';
      if (!targetUserId) {
        res.status(400).json({ error: 'userId is required.' });
        return;
      }
      try {
        const { data, error } = await supabase!
          .from('support_threads')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('user_id', targetUserId)
          .select('*')
          .maybeSingle();
        if (error) {
          if (isMissingChatTableError(error)) {
            res.status(503).json({
              code: 'CHAT_TABLES_MISSING',
              error: 'Run the updated supabase/schema.sql (support_threads & support_messages) in Supabase SQL Editor.',
            });
            return;
          }
          throw new Error(error.message);
        }
        if (!data) {
          res.status(404).json({ error: 'Chat thread not found.' });
          return;
        }
        const mapped = mapSupportThreadRow(data as Record<string, unknown>);
        broadcastSupportEvent(targetUserId, 'chat:status', { thread: mapped });
        res.json({ ok: true, thread: mapped });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update thread status.' });
      }
    }
  );

  // --- Protected Coaching Data Routes (Firebase Auth + Active Trial/Subscription + Supabase) ---
  app.get(
    '/api/coaching/data',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      try {
        const [settingsRes, batchesRes, studentsRes, feesRes, paymentsRes, expensesRes] =
          await Promise.all([
            supabase!.from('coaching_settings').select('*').eq('owner_id', ownerId).maybeSingle(),
            supabase!.from('coaching_batches').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false }).limit(500),
            supabase!.from('coaching_students').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false }).limit(1000),
            supabase!.from('coaching_monthly_fees').select('*').eq('owner_id', ownerId).order('month_key', { ascending: false }).limit(3000),
            supabase!.from('coaching_payments').select('*').eq('owner_id', ownerId).order('created_at', { ascending: false }).limit(4000),
            supabase!.from('coaching_expenses').select('*').eq('owner_id', ownerId).order('date', { ascending: false }).limit(1000),
          ]);

        const firstErr =
          settingsRes.error ||
          batchesRes.error ||
          studentsRes.error ||
          feesRes.error ||
          paymentsRes.error ||
          expensesRes.error;
        if (firstErr) throw new Error(firstErr.message);

        const sRow = settingsRes.data;
        res.json({
          batches: (batchesRes.data || []).map((b) => ({
            id: b.id,
            ownerId: b.owner_id,
            name: b.name,
            classGrade: b.class_grade,
            subject: b.subject,
            teacherName: b.teacher_name || undefined,
            schedule: b.schedule || undefined,
            monthlyFee: b.monthly_fee,
            createdAt: b.created_at,
          })),
          students: (studentsRes.data || []).map((s) => ({
            id: s.id,
            ownerId: s.owner_id,
            studentCode: s.student_code,
            name: s.name,
            photo: s.photo || undefined,
            phone: s.phone,
            guardianName: s.guardian_name,
            guardianPhone: s.guardian_phone,
            address: s.address,
            schoolName: s.school_name || undefined,
            classGrade: s.class_grade,
            batchId: s.batch_id,
            subject: s.subject,
            monthlyFee: s.monthly_fee,
            admissionDate: s.admission_date,
            status: s.status,
            createdAt: s.created_at,
          })),
          monthlyFees: (feesRes.data || []).map((f) => ({
            id: f.id,
            ownerId: f.owner_id,
            studentId: f.student_id,
            batchId: f.batch_id,
            monthKey: f.month_key,
            monthLabel: f.month_label,
            feeAmount: f.fee_amount,
            createdAt: f.created_at,
          })),
          payments: (paymentsRes.data || []).map((p) => ({
            id: p.id,
            ownerId: p.owner_id,
            receiptNumber: p.receipt_number,
            monthlyFeeId: p.monthly_fee_id,
            studentId: p.student_id,
            monthKey: p.month_key,
            amount: p.amount,
            method: p.method,
            transactionId: p.transaction_id || undefined,
            paymentDate: p.payment_date,
            notes: p.notes || undefined,
            createdAt: p.created_at,
          })),
          expenses: (expensesRes.data || []).map((e) => ({
            id: e.id,
            ownerId: e.owner_id,
            title: e.title,
            category: e.category,
            amount: e.amount,
            date: e.date,
            notes: e.notes || undefined,
            createdAt: e.created_at,
          })),
          settings: sRow
            ? {
                ownerId,
                centerName: sRow.center_name,
                tagline: sRow.tagline,
                ownerName: sRow.owner_name,
                address: sRow.address,
                phone: sRow.phone,
                email: sRow.email,
                currencySymbol: sRow.currency_symbol,
                currencyCode: sRow.currency_code,
              }
            : {
                ownerId,
                centerName: `${req.appUser!.name} Coaching Center`,
                tagline: 'Focused Academic Coaching & Tuition Care',
                ownerName: req.appUser!.name,
                address: '',
                phone: '',
                email: req.appUser!.email,
                currencySymbol: '৳',
                currencyCode: 'BDT',
              },
          counters: {
            student: sRow?.student_counter || 0,
            receipt: sRow?.receipt_counter || 0,
          },
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to load data.' });
      }
    }
  );

  // Students CRUD
  app.post(
    '/api/coaching/students',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      const body = req.body || {};
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      const phone = typeof body.phone === 'string' ? body.phone.trim().slice(0, 32) : '';
      if (!name || !phone) {
        res.status(400).json({ error: 'Student name and phone number are required.' });
        return;
      }

      const photoCheck = validateStudentPhoto(body.photo);
      if (!photoCheck.ok) {
        res.status(400).json({ error: photoCheck.error });
        return;
      }

      try {
        // Enforce student limit for active trial or subscription plan
        const subPayments = await loadSubPayments(supabase!, ownerId);
        const sub = computeSubscription(req.appUser!, subPayments);
        if (sub.maxStudents !== null) {
          const { count: currentCount, error: countErr } = await supabase!
            .from('coaching_students')
            .select('id', { count: 'exact', head: true })
            .eq('owner_id', ownerId);
          if (countErr) throw new Error(countErr.message);
          if ((currentCount || 0) >= sub.maxStudents) {
            res.status(403).json({
              error: `আপনার বর্তমান প্ল্যানে সর্বোচ্চ ${sub.maxStudents} জন শিক্ষার্থী যুক্ত করা যাবে। আরও শিক্ষার্থী যোগ করতে সাবস্ক্রিপশন আপগ্রেড করুন।`,
              code: 'STUDENT_LIMIT_REACHED',
            });
            return;
          }
        }

        const { data: settingsRow } = await supabase!
          .from('coaching_settings')
          .select('student_counter')
          .eq('owner_id', ownerId)
          .maybeSingle();
        const nextNum = (settingsRow?.student_counter || 0) + 1;
        const studentCode = `CC-${new Date().getFullYear()}-${String(nextNum).padStart(4, '0')}`;
        const studentId = uid('cs');
        const today = new Date().toISOString().slice(0, 10);
        const monthlyFee = Math.max(0, Math.round(Number(body.monthlyFee) || 0));
        const status = body.status === 'inactive' ? 'inactive' : 'active';
        const batchId = typeof body.batchId === 'string' ? body.batchId.slice(0, 80) : '';

        const studentRow = {
          id: studentId,
          owner_id: ownerId,
          student_code: studentCode,
          name,
          photo: photoCheck.value ?? null,
          phone,
          guardian_name: typeof body.guardianName === 'string' ? body.guardianName.trim().slice(0, 120) : '',
          guardian_phone: typeof body.guardianPhone === 'string' ? body.guardianPhone.trim().slice(0, 32) : '',
          address: typeof body.address === 'string' ? body.address.trim().slice(0, 240) : '',
          school_name: typeof body.schoolName === 'string' && body.schoolName.trim() ? body.schoolName.trim().slice(0, 120) : null,
          class_grade: typeof body.classGrade === 'string' ? body.classGrade.trim().slice(0, 60) : '',
          batch_id: batchId,
          subject: typeof body.subject === 'string' ? body.subject.trim().slice(0, 120) : '',
          monthly_fee: monthlyFee,
          admission_date: typeof body.admissionDate === 'string' && body.admissionDate ? body.admissionDate.slice(0, 10) : today,
          status,
          created_at: today,
        };

        const { error: insErr } = await supabase!.from('coaching_students').insert(studentRow);
        if (insErr) throw new Error(insErr.message);

        await supabase!
          .from('coaching_settings')
          .update({ student_counter: nextNum, updated_at: new Date().toISOString() })
          .eq('owner_id', ownerId);

        let autoFee = null;
        if (status === 'active') {
          const monthKey = new Date().toISOString().slice(0, 7);
          const feeRow = {
            id: `mf-${studentId}-${monthKey}`,
            owner_id: ownerId,
            student_id: studentId,
            batch_id: batchId,
            month_key: monthKey,
            month_label: formatMonthLabel(monthKey),
            fee_amount: monthlyFee,
            created_at: today,
          };
          const { error: feeErr } = await supabase!.from('coaching_monthly_fees').insert(feeRow);
          if (!feeErr) {
            autoFee = {
              id: feeRow.id,
              ownerId,
              studentId,
              batchId,
              monthKey,
              monthLabel: feeRow.month_label,
              feeAmount: monthlyFee,
              createdAt: today,
            };
          }
        }

        res.status(201).json({
          student: {
            id: studentRow.id,
            ownerId,
            studentCode,
            name: studentRow.name,
            photo: studentRow.photo || undefined,
            phone: studentRow.phone,
            guardianName: studentRow.guardian_name,
            guardianPhone: studentRow.guardian_phone,
            address: studentRow.address,
            schoolName: studentRow.school_name || undefined,
            classGrade: studentRow.class_grade,
            batchId: studentRow.batch_id,
            subject: studentRow.subject,
            monthlyFee: studentRow.monthly_fee,
            admissionDate: studentRow.admission_date,
            status: studentRow.status,
            createdAt: studentRow.created_at,
          },
          autoFee,
          studentCounter: nextNum,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create student.' });
      }
    }
  );

  app.patch(
    '/api/coaching/students/:id',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      const studentId = req.params.id;
      const body = req.body || {};

      const photoCheck = validateStudentPhoto(body.photo);
      if (!photoCheck.ok) {
        res.status(400).json({ error: photoCheck.error });
        return;
      }

      const patch: Record<string, unknown> = {};
      if (typeof body.name === 'string') patch.name = body.name.trim().slice(0, 120);
      if (body.photo !== undefined) patch.photo = photoCheck.value ?? null;
      if (typeof body.phone === 'string') patch.phone = body.phone.trim().slice(0, 32);
      if (typeof body.guardianName === 'string') patch.guardian_name = body.guardianName.trim().slice(0, 120);
      if (typeof body.guardianPhone === 'string') patch.guardian_phone = body.guardianPhone.trim().slice(0, 32);
      if (typeof body.address === 'string') patch.address = body.address.trim().slice(0, 240);
      if (body.schoolName !== undefined) patch.school_name = typeof body.schoolName === 'string' && body.schoolName.trim() ? body.schoolName.trim().slice(0, 120) : null;
      if (typeof body.classGrade === 'string') patch.class_grade = body.classGrade.trim().slice(0, 60);
      if (typeof body.batchId === 'string') patch.batch_id = body.batchId.slice(0, 80);
      if (typeof body.subject === 'string') patch.subject = body.subject.trim().slice(0, 120);
      if (body.monthlyFee !== undefined) patch.monthly_fee = Math.max(0, Math.round(Number(body.monthlyFee) || 0));
      if (typeof body.admissionDate === 'string') patch.admission_date = body.admissionDate.slice(0, 10);
      if (body.status === 'active' || body.status === 'inactive') patch.status = body.status;

      try {
        const { error } = await supabase!
          .from('coaching_students')
          .update(patch)
          .eq('id', studentId)
          .eq('owner_id', ownerId);
        if (error) throw new Error(error.message);
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update student.' });
      }
    }
  );

  app.delete(
    '/api/coaching/students/:id',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      try {
        const { error } = await supabase!
          .from('coaching_students')
          .delete()
          .eq('id', req.params.id)
          .eq('owner_id', req.appUser!.id);
        if (error) throw new Error(error.message);
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete student.' });
      }
    }
  );

  // Batches CRUD
  app.post(
    '/api/coaching/batches',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      const body = req.body || {};
      const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : '';
      if (!name) {
        res.status(400).json({ error: 'Batch name is required.' });
        return;
      }
      const row = {
        id: uid('cb'),
        owner_id: ownerId,
        name,
        class_grade: typeof body.classGrade === 'string' ? body.classGrade.trim().slice(0, 60) : '',
        subject: typeof body.subject === 'string' ? body.subject.trim().slice(0, 120) : '',
        teacher_name: typeof body.teacherName === 'string' && body.teacherName.trim() ? body.teacherName.trim().slice(0, 100) : null,
        schedule: typeof body.schedule === 'string' && body.schedule.trim() ? body.schedule.trim().slice(0, 160) : null,
        monthly_fee: Math.max(0, Math.round(Number(body.monthlyFee) || 0)),
        created_at: new Date().toISOString().slice(0, 10),
      };
      try {
        const { error } = await supabase!.from('coaching_batches').insert(row);
        if (error) throw new Error(error.message);
        res.status(201).json({
          batch: {
            id: row.id,
            ownerId,
            name: row.name,
            classGrade: row.class_grade,
            subject: row.subject,
            teacherName: row.teacher_name || undefined,
            schedule: row.schedule || undefined,
            monthlyFee: row.monthly_fee,
            createdAt: row.created_at,
          },
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to create batch.' });
      }
    }
  );

  app.patch(
    '/api/coaching/batches/:id',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const body = req.body || {};
      const patch: Record<string, unknown> = {};
      if (typeof body.name === 'string') patch.name = body.name.trim().slice(0, 120);
      if (typeof body.classGrade === 'string') patch.class_grade = body.classGrade.trim().slice(0, 60);
      if (typeof body.subject === 'string') patch.subject = body.subject.trim().slice(0, 120);
      if (body.teacherName !== undefined) patch.teacher_name = typeof body.teacherName === 'string' && body.teacherName.trim() ? body.teacherName.trim().slice(0, 100) : null;
      if (body.schedule !== undefined) patch.schedule = typeof body.schedule === 'string' && body.schedule.trim() ? body.schedule.trim().slice(0, 160) : null;
      if (body.monthlyFee !== undefined) patch.monthly_fee = Math.max(0, Math.round(Number(body.monthlyFee) || 0));

      try {
        const { error } = await supabase!
          .from('coaching_batches')
          .update(patch)
          .eq('id', req.params.id)
          .eq('owner_id', req.appUser!.id);
        if (error) throw new Error(error.message);
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update batch.' });
      }
    }
  );

  app.delete(
    '/api/coaching/batches/:id',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      try {
        await supabase!
          .from('coaching_students')
          .update({ batch_id: '' })
          .eq('owner_id', ownerId)
          .eq('batch_id', req.params.id);
        const { error } = await supabase!
          .from('coaching_batches')
          .delete()
          .eq('id', req.params.id)
          .eq('owner_id', ownerId);
        if (error) throw new Error(error.message);
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete batch.' });
      }
    }
  );

  // Generate Monthly Fees (unique per student + month)
  app.post(
    '/api/coaching/fees/generate',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      const monthKey = typeof req.body?.monthKey === 'string' ? req.body.monthKey.trim() : '';
      if (!/^\d{4}-\d{2}$/.test(monthKey)) {
        res.status(400).json({ error: 'Invalid monthKey (expected YYYY-MM).' });
        return;
      }

      try {
        const [{ data: activeStudents, error: stuErr }, { data: existingFees, error: feeErr }] =
          await Promise.all([
            supabase!.from('coaching_students').select('id, batch_id, monthly_fee').eq('owner_id', ownerId).eq('status', 'active'),
            supabase!.from('coaching_monthly_fees').select('student_id').eq('owner_id', ownerId).eq('month_key', monthKey),
          ]);
        if (stuErr) throw new Error(stuErr.message);
        if (feeErr) throw new Error(feeErr.message);

        const existingSet = new Set((existingFees || []).map((f) => f.student_id));
        const today = new Date().toISOString().slice(0, 10);
        const monthLabel = formatMonthLabel(monthKey);
        const rowsToInsert = (activeStudents || [])
          .filter((s) => !existingSet.has(s.id))
          .map((s) => ({
            id: `mf-${s.id}-${monthKey}`,
            owner_id: ownerId,
            student_id: s.id,
            batch_id: s.batch_id || '',
            month_key: monthKey,
            month_label: monthLabel,
            fee_amount: s.monthly_fee,
            created_at: today,
          }));

        if (rowsToInsert.length > 0) {
          const { error: insErr } = await supabase!.from('coaching_monthly_fees').insert(rowsToInsert);
          if (insErr) throw new Error(insErr.message);
        }

        res.json({
          created: rowsToInsert.length,
          skipped: (activeStudents || []).length - rowsToInsert.length,
          fees: rowsToInsert.map((f) => ({
            id: f.id,
            ownerId,
            studentId: f.student_id,
            batchId: f.batch_id,
            monthKey: f.month_key,
            monthLabel: f.month_label,
            feeAmount: f.fee_amount,
            createdAt: f.created_at,
          })),
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to generate fees.' });
      }
    }
  );

  // Record Fee Payment (server-side overpayment check + immutable append-only ledger)
  app.post(
    '/api/coaching/payments',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      const body = req.body || {};
      const amount = Math.round(Number(body.amount) || 0);
      const methodRaw = body.method;
      if (amount <= 0) {
        res.status(400).json({ error: 'Payment amount must be greater than zero.' });
        return;
      }
      if (!VALID_COACHING_METHODS.has(methodRaw)) {
        res.status(400).json({ error: 'Invalid payment method.' });
        return;
      }

      try {
        let feeRow: {
          id: string;
          student_id: string;
          batch_id: string;
          month_key: string;
          month_label: string;
          fee_amount: number;
          created_at: string;
        } | null = null;
        let createdFee = false;

        if (typeof body.monthlyFeeId === 'string' && body.monthlyFeeId) {
          const { data } = await supabase!
            .from('coaching_monthly_fees')
            .select('*')
            .eq('id', body.monthlyFeeId)
            .eq('owner_id', ownerId)
            .maybeSingle();
          feeRow = data;
        } else if (typeof body.studentId === 'string' && typeof body.monthKey === 'string') {
          const { data: existing } = await supabase!
            .from('coaching_monthly_fees')
            .select('*')
            .eq('owner_id', ownerId)
            .eq('student_id', body.studentId)
            .eq('month_key', body.monthKey)
            .maybeSingle();
          if (existing) {
            feeRow = existing;
          } else {
            const { data: student } = await supabase!
              .from('coaching_students')
              .select('id, batch_id, monthly_fee')
              .eq('id', body.studentId)
              .eq('owner_id', ownerId)
              .maybeSingle();
            if (!student) {
              res.status(404).json({ error: 'Student not found.' });
              return;
            }
            const today = new Date().toISOString().slice(0, 10);
            const newFee = {
              id: `mf-${student.id}-${body.monthKey}`,
              owner_id: ownerId,
              student_id: student.id,
              batch_id: student.batch_id || '',
              month_key: body.monthKey,
              month_label: formatMonthLabel(body.monthKey),
              fee_amount: student.monthly_fee,
              created_at: today,
            };
            const { error: feeErr } = await supabase!.from('coaching_monthly_fees').insert(newFee);
            if (feeErr) throw new Error(feeErr.message);
            feeRow = newFee;
            createdFee = true;
          }
        }

        if (!feeRow) {
          res.status(404).json({ error: 'Monthly fee record not found.' });
          return;
        }

        const { data: existingPayments } = await supabase!
          .from('coaching_payments')
          .select('amount')
          .eq('owner_id', ownerId)
          .eq('monthly_fee_id', feeRow.id);
        const paidSoFar = (existingPayments || []).reduce((sum, p) => sum + p.amount, 0);
        const due = Math.max(0, feeRow.fee_amount - paidSoFar);
        if (amount > due) {
          res.status(400).json({ error: `Amount cannot exceed remaining due (${due}).` });
          return;
        }

        const { data: settingsRow } = await supabase!
          .from('coaching_settings')
          .select('receipt_counter')
          .eq('owner_id', ownerId)
          .maybeSingle();
        const nextRcp = (settingsRow?.receipt_counter || 0) + 1;
        const receiptNumber = `CRCP-${new Date().getFullYear()}-${String(nextRcp).padStart(4, '0')}`;

        const payRow = {
          id: uid('cp'),
          owner_id: ownerId,
          receipt_number: receiptNumber,
          monthly_fee_id: feeRow.id,
          student_id: feeRow.student_id,
          month_key: feeRow.month_key,
          amount,
          method: methodRaw as CoachingPayMethod,
          transaction_id: typeof body.transactionId === 'string' && body.transactionId.trim() ? body.transactionId.trim().slice(0, 80) : null,
          payment_date: typeof body.paymentDate === 'string' && body.paymentDate ? body.paymentDate.slice(0, 10) : new Date().toISOString().slice(0, 10),
          notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 240) : null,
          created_at: new Date().toISOString(),
        };

        const { error: payErr } = await supabase!.from('coaching_payments').insert(payRow);
        if (payErr) throw new Error(payErr.message);

        await supabase!
          .from('coaching_settings')
          .update({ receipt_counter: nextRcp, updated_at: new Date().toISOString() })
          .eq('owner_id', ownerId);

        res.status(201).json({
          payment: {
            id: payRow.id,
            ownerId,
            receiptNumber,
            monthlyFeeId: payRow.monthly_fee_id,
            studentId: payRow.student_id,
            monthKey: payRow.month_key,
            amount: payRow.amount,
            method: payRow.method,
            transactionId: payRow.transaction_id || undefined,
            paymentDate: payRow.payment_date,
            notes: payRow.notes || undefined,
            createdAt: payRow.created_at,
          },
          createdFee: createdFee
            ? {
                id: feeRow.id,
                ownerId,
                studentId: feeRow.student_id,
                batchId: feeRow.batch_id,
                monthKey: feeRow.month_key,
                monthLabel: feeRow.month_label,
                feeAmount: feeRow.fee_amount,
                createdAt: feeRow.created_at,
              }
            : null,
          receiptCounter: nextRcp,
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to record payment.' });
      }
    }
  );

  // Expenses
  app.post(
    '/api/coaching/expenses',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      const body = req.body || {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 140) : '';
      const amount = Math.round(Number(body.amount) || 0);
      if (!title || amount <= 0) {
        res.status(400).json({ error: 'Enter an expense title and positive amount.' });
        return;
      }
      const row = {
        id: uid('ce'),
        owner_id: ownerId,
        title,
        category: typeof body.category === 'string' ? body.category.slice(0, 60) : 'Other',
        amount,
        date: typeof body.date === 'string' && body.date ? body.date.slice(0, 10) : new Date().toISOString().slice(0, 10),
        notes: typeof body.notes === 'string' && body.notes.trim() ? body.notes.trim().slice(0, 240) : null,
        created_at: new Date().toISOString().slice(0, 10),
      };
      try {
        const { error } = await supabase!.from('coaching_expenses').insert(row);
        if (error) throw new Error(error.message);
        res.status(201).json({
          expense: {
            id: row.id,
            ownerId,
            title: row.title,
            category: row.category,
            amount: row.amount,
            date: row.date,
            notes: row.notes || undefined,
            createdAt: row.created_at,
          },
        });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to save expense.' });
      }
    }
  );

  app.delete(
    '/api/coaching/expenses/:id',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      try {
        const { error } = await supabase!
          .from('coaching_expenses')
          .delete()
          .eq('id', req.params.id)
          .eq('owner_id', req.appUser!.id);
        if (error) throw new Error(error.message);
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to delete expense.' });
      }
    }
  );

  // Settings
  app.put(
    '/api/coaching/settings',
    requireSupabase,
    requireFirebaseAuth,
    requireActiveAccess,
    async (req: AuthedRequest, res) => {
      const ownerId = req.appUser!.id;
      const body = req.body || {};
      const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (typeof body.centerName === 'string') patch.center_name = body.centerName.trim().slice(0, 120);
      if (typeof body.tagline === 'string') patch.tagline = body.tagline.trim().slice(0, 180);
      if (typeof body.ownerName === 'string') patch.owner_name = body.ownerName.trim().slice(0, 100);
      if (typeof body.address === 'string') patch.address = body.address.trim().slice(0, 240);
      if (typeof body.phone === 'string') patch.phone = body.phone.trim().slice(0, 32);
      if (typeof body.email === 'string') patch.email = body.email.trim().slice(0, 160);
      if (typeof body.currencySymbol === 'string') patch.currency_symbol = body.currencySymbol.trim().slice(0, 8);
      if (typeof body.currencyCode === 'string') patch.currency_code = body.currencyCode.trim().slice(0, 8);

      try {
        const { error } = await supabase!
          .from('coaching_settings')
          .update(patch)
          .eq('owner_id', ownerId);
        if (error) throw new Error(error.message);
        res.json({ ok: true });
      } catch (err) {
        res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update settings.' });
      }
    }
  );

  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false, ws: false },
      appType: 'spa',
    });
    // Vite 8 still injects hmrPort = 24678 into /@vite/client in middlewareMode even when hmr/ws are false.
    // Stub only the HMR WebSocket transport in dev so preview environments without WS forwarding stay error-free.
    app.get('/@vite/client', async (_req, res, next) => {
      try {
        const result = await vite.transformRequest('/@vite/client');
        if (!result) {
          next();
          return;
        }
        const patched = result.code
          .replace(/await wsTransport\.connect\(handlers\);/g, 'return;')
          .replace(/await wsTransport\.disconnect\(\);/g, 'return;')
          .replace(/wsTransport\.send\(data\);/g, 'return;');
        res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(patched);
      } catch {
        next();
      }
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get(/^(?!\/api\/).*/, (_req, res) => {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`WebKino server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
