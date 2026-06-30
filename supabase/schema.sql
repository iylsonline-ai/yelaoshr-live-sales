create table if not exists public.center_sales (
  center_code text primary key,
  sales_amount numeric(14, 2),
  currency text not null default 'RM' check (currency = 'RM'),
  synced_at timestamptz,
  sync_status text not null default 'pending' check (sync_status in ('success', 'failed', 'pending'))
);

alter table public.center_sales enable row level security;

-- The dashboard reads through the server with SUPABASE_SERVICE_ROLE_KEY.
-- No public browser policies are required.
