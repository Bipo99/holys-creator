-- Area clienti Holys Creator: schema, RLS, funzioni, storage.
-- Spec: docs/superpowers/specs/2026-12-07-area-clienti-design.md

create extension if not exists pgcrypto;

-- ---------- tabelle ----------
create table public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  role text not null check (role in ('staff', 'client')),
  client_id uuid references public.clients (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((role = 'client') = (client_id is not null))
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  channel text not null check (channel in ('instagram', 'facebook', 'linkedin', 'tiktok', 'youtube', 'altro')),
  format text not null check (format in ('post', 'carosello', 'reel', 'storia', 'video')),
  due_date date,
  stage text not null default 'brief'
    check (stage in ('brief', 'in_lavorazione', 'bozza_pronta', 'in_revisione', 'approvato', 'programmato', 'pubblicato')),
  changes_requested boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index posts_client_idx on public.posts (client_id);

create table public.post_versions (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  number int not null,
  caption text not null default '',
  media jsonb not null default '[]'::jsonb,
  author_id uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (post_id, number)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  version_id uuid references public.post_versions (id) on delete set null,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (length(trim(body)) > 0),
  created_at timestamptz not null default now()
);
create index comments_post_idx on public.comments (post_id);

create table public.post_events (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  client_id uuid not null references public.clients (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  kind text not null check (kind in ('stage_change', 'approved', 'changes_requested', 'new_version')),
  from_stage text,
  to_stage text,
  version_id uuid references public.post_versions (id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);
create index post_events_post_idx on public.post_events (post_id);

-- ---------- helper ----------
create or replace function public.is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'staff');
$$;

create or replace function public.my_client_id() returns uuid
language sql stable security definer set search_path = public as $$
  select client_id from profiles where id = auth.uid();
$$;

-- profilo creato alla creazione dell'utente (invito), dai metadati
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name, role, client_id)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'role', 'client'),
    nullif(new.raw_user_meta_data ->> 'client_id', '')::uuid
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger posts_touch before update on public.posts
  for each row execute function public.touch_updated_at();

-- ---------- RLS ----------
alter table public.clients enable row level security;
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.post_versions enable row level security;
alter table public.comments enable row level security;
alter table public.post_events enable row level security;

create policy clients_read on public.clients for select using (is_staff() or id = my_client_id());
create policy clients_staff_write on public.clients for all using (is_staff()) with check (is_staff());

-- un utente vede se stesso, i colleghi della stessa azienda e lo staff (per i nomi nei commenti)
create policy profiles_read on public.profiles for select using (
  is_staff() or id = auth.uid() or role = 'staff' or (client_id is not null and client_id = my_client_id())
);
create policy profiles_staff_write on public.profiles for update using (is_staff()) with check (is_staff());

create policy posts_read on public.posts for select using (is_staff() or client_id = my_client_id());
create policy posts_staff_insert on public.posts for insert with check (is_staff());
create policy posts_staff_delete on public.posts for delete using (is_staff());
-- nessuna policy update: i cambi di fase passano dalle funzioni qui sotto

create policy versions_read on public.post_versions for select using (
  exists (select 1 from posts p where p.id = post_id and (is_staff() or p.client_id = my_client_id()))
);

create policy comments_read on public.comments for select using (
  exists (select 1 from posts p where p.id = post_id and (is_staff() or p.client_id = my_client_id()))
);
create policy comments_insert on public.comments for insert with check (
  author_id = auth.uid()
  and exists (select 1 from posts p where p.id = post_id and (is_staff() or p.client_id = my_client_id()))
);

create policy events_read on public.post_events for select using (is_staff() or client_id = my_client_id());

-- ---------- azioni ----------
create or replace function public.client_decide(p_post uuid, p_decision text, p_comment text default null)
returns public.posts
language plpgsql security definer set search_path = public as $$
declare
  v_post posts;
  v_version uuid;
begin
  select * into v_post from posts where id = p_post for update;
  if v_post.id is null or v_post.client_id is distinct from my_client_id() then
    raise exception 'Post non trovato.' using errcode = 'P0002';
  end if;
  if v_post.stage <> 'in_revisione' then
    raise exception 'Il post non è più in revisione.' using errcode = 'P0001';
  end if;
  select id into v_version from post_versions where post_id = p_post order by number desc limit 1;

  if p_decision = 'approve' then
    update posts set stage = 'approvato', changes_requested = false where id = p_post returning * into v_post;
    insert into post_events (post_id, client_id, actor_id, kind, from_stage, to_stage, version_id)
    values (p_post, v_post.client_id, auth.uid(), 'approved', 'in_revisione', 'approvato', v_version);
    if coalesce(trim(p_comment), '') <> '' then
      insert into comments (post_id, version_id, author_id, body) values (p_post, v_version, auth.uid(), trim(p_comment));
    end if;
  elsif p_decision = 'changes' then
    if coalesce(trim(p_comment), '') = '' then
      raise exception 'Il commento è obbligatorio.' using errcode = 'P0001';
    end if;
    update posts set stage = 'in_lavorazione', changes_requested = true where id = p_post returning * into v_post;
    insert into comments (post_id, version_id, author_id, body) values (p_post, v_version, auth.uid(), trim(p_comment));
    insert into post_events (post_id, client_id, actor_id, kind, from_stage, to_stage, version_id, note)
    values (p_post, v_post.client_id, auth.uid(), 'changes_requested', 'in_revisione', 'in_lavorazione', v_version, trim(p_comment));
  else
    raise exception 'Decisione non valida.' using errcode = 'P0001';
  end if;
  return v_post;
end $$;

create or replace function public.staff_set_stage(p_post uuid, p_stage text)
returns public.posts
language plpgsql security definer set search_path = public as $$
declare
  v_post posts;
  v_from text;
begin
  if not is_staff() then raise exception 'Operazione riservata allo staff.' using errcode = '42501'; end if;
  if p_stage = 'approvato' then raise exception 'Solo il cliente può approvare un post.' using errcode = 'P0001'; end if;
  select * into v_post from posts where id = p_post for update;
  if v_post.id is null then raise exception 'Post non trovato.' using errcode = 'P0002'; end if;
  v_from := v_post.stage;
  if v_from = p_stage then return v_post; end if;
  update posts set stage = p_stage,
    changes_requested = case when p_stage = 'in_revisione' then false else changes_requested end
  where id = p_post returning * into v_post;
  insert into post_events (post_id, client_id, actor_id, kind, from_stage, to_stage)
  values (p_post, v_post.client_id, auth.uid(), 'stage_change', v_from, p_stage);
  return v_post;
end $$;

create or replace function public.staff_add_version(p_post uuid, p_caption text, p_media jsonb)
returns public.post_versions
language plpgsql security definer set search_path = public as $$
declare
  v_post posts;
  v_ver post_versions;
  v_from text;
begin
  if not is_staff() then raise exception 'Operazione riservata allo staff.' using errcode = '42501'; end if;
  select * into v_post from posts where id = p_post for update;
  if v_post.id is null then raise exception 'Post non trovato.' using errcode = 'P0002'; end if;
  insert into post_versions (post_id, number, caption, media, author_id)
  values (p_post, coalesce((select max(number) from post_versions where post_id = p_post), 0) + 1,
          coalesce(p_caption, ''), coalesce(p_media, '[]'::jsonb), auth.uid())
  returning * into v_ver;
  insert into post_events (post_id, client_id, actor_id, kind, version_id)
  values (p_post, v_post.client_id, auth.uid(), 'new_version', v_ver.id);
  v_from := v_post.stage;
  if v_from <> 'in_revisione' then
    update posts set stage = 'in_revisione', changes_requested = false where id = p_post;
    insert into post_events (post_id, client_id, actor_id, kind, from_stage, to_stage, version_id)
    values (p_post, v_post.client_id, auth.uid(), 'stage_change', v_from, 'in_revisione', v_ver.id);
  else
    update posts set changes_requested = false where id = p_post;
  end if;
  return v_ver;
end $$;

revoke execute on function public.client_decide(uuid, text, text) from public, anon;
revoke execute on function public.staff_set_stage(uuid, text) from public, anon;
revoke execute on function public.staff_add_version(uuid, text, jsonb) from public, anon;
grant execute on function public.client_decide(uuid, text, text) to authenticated;
grant execute on function public.staff_set_stage(uuid, text) to authenticated;
grant execute on function public.staff_add_version(uuid, text, jsonb) to authenticated;

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-media', 'post-media', false, 52428800,
        array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- path: {client_id}/{post_id}/{file}
create policy media_read on storage.objects for select to authenticated using (
  bucket_id = 'post-media' and (is_staff() or (storage.foldername(name))[1] = my_client_id()::text)
);
create policy media_staff_insert on storage.objects for insert to authenticated with check (
  bucket_id = 'post-media' and is_staff()
);
create policy media_staff_delete on storage.objects for delete to authenticated using (
  bucket_id = 'post-media' and is_staff()
);

-- ---------- realtime ----------
alter publication supabase_realtime add table public.posts, public.comments, public.post_events;
