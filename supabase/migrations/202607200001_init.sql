-- BuatInvoice Fase 1: organisation-scoped tables and anonymous token preview.
-- Invoice numbering deliberately lives outside triggers. The RPC below only reserves a
-- sequence; TypeScript owns number formatting so a future backend can reuse it.

create type public.org_role as enum ('owner', 'admin', 'member');
create type public.invoice_status as enum ('draft', 'sent', 'paid', 'void');
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create table public.orgs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.org_members (
  org_id uuid not null references public.orgs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.org_role not null default 'member',
  created_at timestamptz not null default now(),
  primary key (org_id, user_id)
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  name text not null,
  email text,
  address text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.tax_rules (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  name text not null,
  rate numeric(6,3) not null check (rate >= 0 and rate <= 100),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.templates (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  name text not null,
  design_json jsonb not null,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.invoices (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  template_id uuid references public.templates(id) on delete set null,
  invoice_number text not null,
  issue_date date not null,
  due_date date,
  seller_json jsonb not null default '{}'::jsonb,
  buyer_json jsonb not null default '{}'::jsonb,
  design_json jsonb not null,
  default_tax_rate numeric(6,3) not null default 0,
  notes text not null default '',
  bank_details_json jsonb not null default '{}'::jsonb,
  status public.invoice_status not null default 'draft',
  share_token text unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (org_id, invoice_number)
);

create table public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  position integer not null check (position >= 0),
  description text not null,
  unit_cost numeric(14,2) not null default 0 check (unit_cost >= 0),
  quantity numeric(14,3) not null default 1 check (quantity >= 0),
  tax_rate numeric(6,3) check (tax_rate is null or (tax_rate >= 0 and tax_rate <= 100)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invoice_id, position)
);

create table public.org_invoice_counters (
  org_id uuid not null references public.orgs(id) on delete cascade,
  year integer not null check (year between 2000 and 9999),
  last_seq integer not null default 0 check (last_seq >= 0),
  primary key (org_id, year)
);

create index clients_org_id_idx on public.clients(org_id);
create index tax_rules_org_id_idx on public.tax_rules(org_id);
create index templates_org_id_idx on public.templates(org_id);
create index invoices_org_id_idx on public.invoices(org_id);
create index invoice_items_invoice_id_idx on public.invoice_items(invoice_id);

create or replace function private.is_org_member(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.org_members member
    where member.org_id = target_org_id and member.user_id = auth.uid()
  );
$$;

revoke all on function private.is_org_member(uuid) from public, anon;
grant execute on function private.is_org_member(uuid) to authenticated;

alter table public.orgs enable row level security;
alter table public.org_members enable row level security;
alter table public.clients enable row level security;
alter table public.tax_rules enable row level security;
alter table public.templates enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_items enable row level security;
alter table public.org_invoice_counters enable row level security;

create policy "members access own org" on public.orgs for select to authenticated using (private.is_org_member(id));
create policy "members read own memberships" on public.org_members for select to authenticated using (private.is_org_member(org_id));
create policy "members access clients" on public.clients for all to authenticated using (private.is_org_member(org_id)) with check (private.is_org_member(org_id));
create policy "members access tax rules" on public.tax_rules for all to authenticated using (private.is_org_member(org_id)) with check (private.is_org_member(org_id));
create policy "members access templates" on public.templates for all to authenticated using (private.is_org_member(org_id)) with check (private.is_org_member(org_id));
create policy "members access invoices" on public.invoices for all to authenticated using (private.is_org_member(org_id)) with check (private.is_org_member(org_id));
create policy "members access invoice items" on public.invoice_items for all to authenticated using (
  exists (select 1 from public.invoices invoice where invoice.id = invoice_id and private.is_org_member(invoice.org_id))
) with check (
  exists (select 1 from public.invoices invoice where invoice.id = invoice_id and private.is_org_member(invoice.org_id))
);
create policy "members access invoice counters" on public.org_invoice_counters for all to authenticated using (private.is_org_member(org_id)) with check (private.is_org_member(org_id));

-- Anonymous read is only possible when PostgREST receives the exact share token header.
-- The policy does not allow a list of all shareable invoices.
create policy "anonymous reads exact shared invoice" on public.invoices for select to anon using (
  share_token is not null
  and share_token = coalesce(current_setting('request.headers', true)::json ->> 'x-share-token', '')
);
create policy "anonymous reads items for exact shared invoice" on public.invoice_items for select to anon using (
  exists (
    select 1 from public.invoices invoice
    where invoice.id = invoice_items.invoice_id
      and invoice.share_token is not null
      and invoice.share_token = coalesce(current_setting('request.headers', true)::json ->> 'x-share-token', '')
  )
);

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_org_id uuid;
  org_name text;
begin
  org_name := coalesce(new.raw_user_meta_data ->> 'org_name', split_part(coalesce(new.email, 'My'), '@', 1) || '''s workspace');
  insert into public.orgs (name, owner_id) values (org_name, new.id) returning id into new_org_id;
  insert into public.org_members (org_id, user_id, role) values (new_org_id, new.id, 'owner');
  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

create or replace function public.reserve_org_invoice_sequence(p_org_id uuid, p_year integer)
returns integer
language plpgsql
set search_path = public, private
as $$
declare
  next_sequence integer;
begin
  if not private.is_org_member(p_org_id) then
    raise exception 'Not allowed to reserve an invoice sequence for this organisation';
  end if;
  insert into public.org_invoice_counters (org_id, year, last_seq)
  values (p_org_id, p_year, 1)
  on conflict (org_id, year)
  do update set last_seq = public.org_invoice_counters.last_seq + 1
  returning last_seq into next_sequence;
  return next_sequence;
end;
$$;

grant execute on function public.reserve_org_invoice_sequence(uuid, integer) to authenticated;
