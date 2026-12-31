-- WebKino Coaching Center Management System
-- Run this SQL once in Supabase Dashboard -> SQL Editor -> New Query

-- 1. User accounts & 15-day free trial / subscription tracking
--    (Authentication is handled by Firebase Auth; id stores the Firebase UID)
CREATE TABLE IF NOT EXISTS public.app_users (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  avatar text,
  provider text NOT NULL CHECK (provider IN ('email', 'google')),
  created_at timestamptz NOT NULL DEFAULT now(),
  trial_ends_at timestamptz NOT NULL DEFAULT (now() + interval '15 days'),
  subscription_ends_at timestamptz,
  active_plan text CHECK (active_plan IN ('starter', 'popular', 'unlimited', 'monthly', 'quarterly', 'yearly'))
);

-- 2. Subscription payment history (append-only)
CREATE TABLE IF NOT EXISTS public.subscription_payments (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  plan text NOT NULL CHECK (plan IN ('starter', 'popular', 'unlimited', 'monthly', 'quarterly', 'yearly')),
  amount integer NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'BDT',
  method text NOT NULL CHECK (method IN ('bKash', 'Nagad', 'Bank', 'Card')),
  transaction_id text NOT NULL,
  payer_name text,
  payer_phone text,
  period_start timestamptz NOT NULL,
  period_end timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'approved' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_subscription_payments_trx_unique
  ON public.subscription_payments (upper(transaction_id));
CREATE INDEX IF NOT EXISTS idx_subscription_payments_user_created
  ON public.subscription_payments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_status_created
  ON public.subscription_payments (status, created_at DESC);

-- 3. Per-owner coaching center settings & auto-increment counters
CREATE TABLE IF NOT EXISTS public.coaching_settings (
  owner_id text PRIMARY KEY REFERENCES public.app_users(id) ON DELETE CASCADE,
  center_name text NOT NULL,
  tagline text NOT NULL DEFAULT 'Focused Academic Coaching & Tuition Care',
  owner_name text NOT NULL,
  address text NOT NULL DEFAULT '',
  phone text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT '',
  currency_symbol text NOT NULL DEFAULT '৳',
  currency_code text NOT NULL DEFAULT 'BDT',
  student_counter integer NOT NULL DEFAULT 0,
  receipt_counter integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Batches
CREATE TABLE IF NOT EXISTS public.coaching_batches (
  id text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  name text NOT NULL,
  class_grade text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  teacher_name text,
  schedule text,
  monthly_fee integer NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  created_at text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coaching_batches_owner
  ON public.coaching_batches (owner_id);

-- 5. Students (photo supports image URL or validated base64 data URL up to 1 MB)
CREATE TABLE IF NOT EXISTS public.coaching_students (
  id text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  student_code text NOT NULL,
  name text NOT NULL,
  photo text,
  phone text NOT NULL,
  guardian_name text NOT NULL DEFAULT '',
  guardian_phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  school_name text,
  class_grade text NOT NULL DEFAULT '',
  batch_id text NOT NULL DEFAULT '',
  subject text NOT NULL DEFAULT '',
  monthly_fee integer NOT NULL DEFAULT 0 CHECK (monthly_fee >= 0),
  admission_date text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coaching_students_owner
  ON public.coaching_students (owner_id);

-- 6. Monthly fee records (strict duplicate guard per student + month)
CREATE TABLE IF NOT EXISTS public.coaching_monthly_fees (
  id text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES public.coaching_students(id) ON DELETE CASCADE,
  batch_id text NOT NULL DEFAULT '',
  month_key text NOT NULL,
  month_label text NOT NULL,
  fee_amount integer NOT NULL DEFAULT 0 CHECK (fee_amount >= 0),
  created_at text NOT NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_coaching_monthly_fees_unique
  ON public.coaching_monthly_fees (owner_id, student_id, month_key);

-- 7. Fee payments ledger (immutable append-only rows)
CREATE TABLE IF NOT EXISTS public.coaching_payments (
  id text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  receipt_number text NOT NULL,
  monthly_fee_id text NOT NULL REFERENCES public.coaching_monthly_fees(id) ON DELETE CASCADE,
  student_id text NOT NULL REFERENCES public.coaching_students(id) ON DELETE CASCADE,
  month_key text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  method text NOT NULL CHECK (method IN ('Cash', 'bKash', 'Nagad', 'Bank')),
  transaction_id text,
  payment_date text NOT NULL,
  notes text,
  created_at text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coaching_payments_owner_created
  ON public.coaching_payments (owner_id, created_at DESC);

-- 8. Expenses
CREATE TABLE IF NOT EXISTS public.coaching_expenses (
  id text PRIMARY KEY,
  owner_id text NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  title text NOT NULL,
  category text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  date text NOT NULL,
  notes text,
  created_at text NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coaching_expenses_owner_date
  ON public.coaching_expenses (owner_id, date DESC);

-- 9. Customer <-> WebKino Admin support & service-request chat
CREATE TABLE IF NOT EXISTS public.support_threads (
  user_id text PRIMARY KEY REFERENCES public.app_users(id) ON DELETE CASCADE,
  user_name text NOT NULL DEFAULT '',
  user_email text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  last_message text NOT NULL DEFAULT '',
  last_sender text NOT NULL DEFAULT 'customer' CHECK (last_sender IN ('customer', 'admin')),
  unread_for_admin integer NOT NULL DEFAULT 0 CHECK (unread_for_admin >= 0),
  unread_for_customer integer NOT NULL DEFAULT 0 CHECK (unread_for_customer >= 0),
  last_message_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_threads_last_msg
  ON public.support_threads (last_message_at DESC);

CREATE TABLE IF NOT EXISTS public.support_messages (
  id text PRIMARY KEY,
  user_id text NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  sender text NOT NULL CHECK (sender IN ('customer', 'admin')),
  sender_name text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'service_request' CHECK (category IN ('service_request', 'support', 'billing')),
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_support_messages_user_created
  ON public.support_messages (user_id, created_at ASC);

-- Lock down direct public/anon access with RLS enabled (no anon policies).
-- All reads/writes go through the authenticated Express server using SUPABASE_SECRET_KEY
-- after verifying the caller's Firebase Auth ID token and 15-day trial/subscription status.
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscription_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_monthly_fees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coaching_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.support_messages ENABLE ROW LEVEL SECURITY;
