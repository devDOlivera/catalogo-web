-- Catálogo web: tablas, permisos y almacenamiento de fotos.
-- Pegá TODO este archivo en Supabase > SQL Editor > New query y tocá "Run".
-- Se puede correr más de una vez sin problema.

-- 1) Tablas ---------------------------------------------------------------

-- Usuarios que pueden administrar la tienda.
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- Ajustes de la tienda (una sola fila, id = 1).
create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb
);

-- Productos del catálogo.
create table if not exists public.products (
  id          text primary key,
  name        text not null,
  price       numeric(12,2) not null check (price >= 0),
  old_price   numeric(12,2),
  category    text not null default '',
  description text not null default '',
  sizes       text[] not null default '{}',
  colors      jsonb not null default '[]'::jsonb,   -- [{ "n": "Negro", "h": "#1d1d1f" }]
  stock       int not null default 0,
  active      boolean not null default true,        -- visible en la tienda
  featured    boolean not null default false,       -- aparece primero
  img         text,                                 -- URL pública de la foto
  shape       text not null default 'remera',       -- ilustración si no hay foto
  tone        text,
  created_at  timestamptz not null default now()
);
create index if not exists products_active_idx on public.products (active, featured desc, created_at desc);

insert into public.settings (id, data)
values (1, '{"name":"Mi tienda","tagline":"Elegí tus productos y enviá el pedido por WhatsApp.","whatsapp":"","currency":"$","accent":"#ff5a36","delivery":true,"pickup":true}')
on conflict (id) do nothing;

-- 2) ¿Quién es administrador? ------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 3) Permisos (Row Level Security) -------------------------------------------
alter table public.admins   enable row level security;
alter table public.settings enable row level security;
alter table public.products enable row level security;

grant select on public.products, public.settings to anon, authenticated;
grant insert, update, delete on public.products, public.settings to authenticated;
grant select on public.admins to authenticated;

drop policy if exists "ver mi registro de admin" on public.admins;
create policy "ver mi registro de admin" on public.admins
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "todos ven los ajustes" on public.settings;
create policy "todos ven los ajustes" on public.settings
  for select using (true);
drop policy if exists "admins crean ajustes" on public.settings;
create policy "admins crean ajustes" on public.settings
  for insert to authenticated with check (public.is_admin());
drop policy if exists "admins editan ajustes" on public.settings;
create policy "admins editan ajustes" on public.settings
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "todos ven productos visibles" on public.products;
create policy "todos ven productos visibles" on public.products
  for select using (active or public.is_admin());
drop policy if exists "admins crean productos" on public.products;
create policy "admins crean productos" on public.products
  for insert to authenticated with check (public.is_admin());
drop policy if exists "admins editan productos" on public.products;
create policy "admins editan productos" on public.products
  for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admins borran productos" on public.products;
create policy "admins borran productos" on public.products
  for delete to authenticated using (public.is_admin());

-- 4) Fotos (Storage) -----------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('productos', 'productos', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists "admins ven fotos" on storage.objects;
create policy "admins ven fotos" on storage.objects
  for select to authenticated using (bucket_id = 'productos' and public.is_admin());
drop policy if exists "admins suben fotos" on storage.objects;
create policy "admins suben fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'productos' and public.is_admin());
drop policy if exists "admins reemplazan fotos" on storage.objects;
create policy "admins reemplazan fotos" on storage.objects
  for update to authenticated using (bucket_id = 'productos' and public.is_admin()) with check (bucket_id = 'productos' and public.is_admin());
drop policy if exists "admins borran fotos" on storage.objects;
create policy "admins borran fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'productos' and public.is_admin());
