-- Invoice Builder v2: versioned compositions, assets, and starter-template visibility.
-- Existing design_json rows remain readable during the lazy v1 → v2 migration in app code.

create or replace function private.is_org_owner(target_org_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.org_members member
    where member.org_id = target_org_id
      and member.user_id = auth.uid()
      and member.role = 'owner'
  );
$$;

revoke all on function private.is_org_owner(uuid) from public, anon;
grant execute on function private.is_org_owner(uuid) to authenticated;

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.orgs(id) on delete cascade,
  kind text not null check (kind in ('logo', 'signature', 'image')),
  storage_path text not null unique,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  created_at timestamptz not null default now()
);

create index assets_org_id_idx on public.assets(org_id);
alter table public.assets enable row level security;
grant select, insert, update, delete on public.assets to authenticated;

create policy "members access assets" on public.assets
  for all to authenticated
  using (private.is_org_member(org_id))
  with check (private.is_org_member(org_id));

alter table public.templates
  add column if not exists schema_version integer not null default 2 check (schema_version >= 1),
  add column if not exists composition jsonb,
  add column if not exists visibility text not null default 'private' check (visibility in ('private', 'global'));

alter table public.invoices
  add column if not exists payment_method text,
  add column if not exists bank_detail jsonb,
  add column if not exists contact_override jsonb,
  add column if not exists signature_name text,
  add column if not exists signature_jabatan text,
  add column if not exists signature_asset_id uuid references public.assets(id) on delete set null,
  add column if not exists composition_snapshot jsonb,
  add column if not exists composition_schema_version integer check (composition_schema_version is null or composition_schema_version >= 1);

alter table public.templates
  add constraint templates_composition_object_check
  check (composition is null or jsonb_typeof(composition) = 'object') not valid;

alter table public.invoices
  add constraint invoices_composition_snapshot_object_check
  check (composition_snapshot is null or jsonb_typeof(composition_snapshot) = 'object') not valid;

-- The old generic policy let every org member promote a template to global. Replace it with
-- member-private writes, owner-managed global writes, and a narrow cross-org read policy.
drop policy if exists "members access templates" on public.templates;

create policy "members read own templates" on public.templates
  for select to authenticated
  using (private.is_org_member(org_id));

create policy "members create private templates" on public.templates
  for insert to authenticated
  with check (private.is_org_member(org_id) and visibility = 'private');

create policy "members update private templates" on public.templates
  for update to authenticated
  using (private.is_org_member(org_id) and visibility = 'private')
  with check (private.is_org_member(org_id) and visibility = 'private');

create policy "members delete private templates" on public.templates
  for delete to authenticated
  using (private.is_org_member(org_id) and visibility = 'private');

create policy "owners manage templates" on public.templates
  for all to authenticated
  using (private.is_org_owner(org_id))
  with check (private.is_org_owner(org_id));

create policy "authenticated reads global templates" on public.templates
  for select to authenticated
  using (visibility = 'global');

insert into storage.buckets (id, name, public)
values ('invoice-assets', 'invoice-assets', false)
on conflict (id) do update set public = false;

-- Storage object paths must be `{org_id}/{kind}/{uuid}.{ext}`. We check only the first path
-- segment in RLS; the app validates the remaining kind/UUID/extension before upload.
create policy "members read invoice assets" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'invoice-assets'
    and exists (
      select 1 from public.org_members member
      where member.user_id = auth.uid()
        and member.org_id::text = (storage.foldername(name))[1]
    )
  );

create policy "members upload invoice assets" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'invoice-assets'
    and exists (
      select 1 from public.org_members member
      where member.user_id = auth.uid()
        and member.org_id::text = (storage.foldername(name))[1]
    )
  );

create policy "members update invoice assets" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'invoice-assets'
    and exists (
      select 1 from public.org_members member
      where member.user_id = auth.uid()
        and member.org_id::text = (storage.foldername(name))[1]
    )
  )
  with check (
    bucket_id = 'invoice-assets'
    and exists (
      select 1 from public.org_members member
      where member.user_id = auth.uid()
        and member.org_id::text = (storage.foldername(name))[1]
    )
  );

create policy "members delete invoice assets" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'invoice-assets'
    and exists (
      select 1 from public.org_members member
      where member.user_id = auth.uid()
        and member.org_id::text = (storage.foldername(name))[1]
    )
  );
