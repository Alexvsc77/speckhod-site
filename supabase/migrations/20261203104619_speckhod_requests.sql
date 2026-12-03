create table public.speckhod_requests (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('order', 'quick', 'contact', 'partner')),
  category text not null,
  idempotency_key uuid not null,
  payload_hash text not null check (payload_hash ~ '^[0-9a-f]{64}$'),
  tracking_hash text unique check (tracking_hash ~ '^[0-9a-f]{64}$'),
  payload jsonb not null,
  unique (kind, idempotency_key),
  check ((tracking_hash is not null) = (kind in ('order', 'quick')))
);

create index speckhod_requests_created_at_idx
  on public.speckhod_requests (created_at);

create table public.speckhod_excel_access (
  client text primary key,
  key_hash text not null check (key_hash ~ '^[0-9a-f]{64}$')
);

alter table public.speckhod_requests enable row level security;
alter table public.speckhod_excel_access enable row level security;
revoke all on public.speckhod_requests, public.speckhod_excel_access
  from public, anon, authenticated, service_role;
grant select, insert on public.speckhod_requests to service_role;
grant usage on sequence public.speckhod_requests_id_seq to service_role;
grant select on public.speckhod_excel_access to service_role;

create function public.speckhod_write_preview(
  p_kind text,
  p_category text,
  p_key uuid,
  p_payload_hash text,
  p_tracking_hash text,
  p_payload jsonb
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  saved public.speckhod_requests%rowtype;
begin
  -- Serialize the quota check and insert, including concurrent retries.
  perform pg_catalog.pg_advisory_xact_lock(52029951023701);

  select * into saved
  from public.speckhod_requests
  where kind = p_kind and idempotency_key = p_key;

  if found then
    if saved.payload_hash <> p_payload_hash then
      return jsonb_build_object('state', 'conflict');
    end if;
    return jsonb_build_object('state', 'replayed', 'id', saved.id);
  end if;

  if (
    select count(*) from public.speckhod_requests
    where created_at >= now() - interval '24 hours'
  ) >= 60 or (
    select count(*) from public.speckhod_requests
    where created_at >= now() - interval '10 minutes'
  ) >= 12 then
    return jsonb_build_object('state', 'limited');
  end if;

  insert into public.speckhod_requests (
    kind, category, idempotency_key, payload_hash, tracking_hash, payload
  )
  values (p_kind, p_category, p_key, p_payload_hash, p_tracking_hash, p_payload)
  returning * into saved;

  return jsonb_build_object('state', 'created', 'id', saved.id);
end;
$$;

revoke execute on function public.speckhod_write_preview(text, text, uuid, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.speckhod_write_preview(text, text, uuid, text, text, jsonb)
  to service_role;
