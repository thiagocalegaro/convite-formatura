create extension if not exists pgcrypto with schema extensions;
create schema if not exists private;

-- Há uma única festa. Somente os dados que podem aparecer no convite vão em details.
create table public.graduation_event (
  id smallint primary key default 1 check (id = 1),
  theme text not null check (theme in ('jardim', 'cartaz', 'aurora')),
  details jsonb not null,
  closes_at timestamptz not null,
  constraint valid_event_details check (
    jsonb_typeof(details) = 'object'
    and details ?& array['name','course','day','month','year','weekday','time','place','city','deadline']
    and details - array['name','course','day','month','year','weekday','time','place','city','deadline'] = '{}'::jsonb
    and not jsonb_path_exists(details, '$.* ? (@.type() != "string" || @ == "")')
  )
);

create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  token_hash bytea not null unique check (octet_length(token_hash) = 32),
  guest_name text not null check (
    char_length(guest_name) between 1 and 100 and guest_name !~ '[[:cntrl:]]'
    and guest_name !~ '^[[:space:]]|[[:space:]]$'
  ),
  attending boolean,
  partner_name text check (
    char_length(partner_name) between 1 and 100 and partner_name !~ '[[:cntrl:]]'
    and partner_name !~ '^[[:space:]]|[[:space:]]$'
  ),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  revoked_at timestamptz,
  check (partner_name is null or attending is true),
  check ((attending is null) = (responded_at is null))
);

alter table public.graduation_event enable row level security;
alter table public.invitations enable row level security;
revoke all on public.graduation_event, public.invitations from public, anon, authenticated, service_role;
grant select on public.graduation_event, public.invitations to service_role;
grant update (attending, partner_name, responded_at) on public.invitations to service_role;

create policy event_backend_read on public.graduation_event for select to service_role using (true);
create policy invitation_backend_read on public.invitations for select to service_role using (true);
create policy invitation_backend_save on public.invitations for update to service_role
  using (revoked_at is null) with check (revoked_at is null);

-- Uso exclusivo do organizador no SQL Editor. O token só aparece na emissão.
create function private.issue_invitation(p_guest_name text)
returns text
language plpgsql security invoker set search_path = ''
as $$
declare
  token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into public.invitations (guest_name, token_hash)
  values (btrim(p_guest_name), sha256(convert_to(token, 'UTF8')));
  return token;
end;
$$;
revoke all on function private.issue_invitation(text) from public, anon, authenticated, service_role;
grant execute on function private.issue_invitation(text) to postgres;

-- p_attending nulo consulta a resposta sem alterá-la.
create function public.invitation_rsvp(
  p_token text,
  p_attending boolean default null,
  p_partner_name text default null
)
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  invite public.invitations%rowtype;
  party public.graduation_event%rowtype;
  partner text := regexp_replace(p_partner_name, '^[[:space:]]+|[[:space:]]+$', '', 'g');
  checked_at timestamptz;
begin
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  -- Serializa mudanças no mesmo convite e respeita uma revogação concorrente.
  select * into invite from public.invitations
    where token_hash = sha256(convert_to(p_token, 'UTF8')) and revoked_at is null
    for update;
  if not found then return null; end if;

  select * into party from public.graduation_event where id = 1;
  if not found then return null; end if;

  checked_at := clock_timestamp();
  if p_attending is not null and checked_at >= party.closes_at then
    return jsonb_build_object('error', 'closed');
  end if;
  if p_partner_name is not null and (
    p_attending is not true or char_length(partner) not between 1 and 100
    or p_partner_name ~ '[[:cntrl:]]'
  ) then
    return jsonb_build_object('error', 'invalid');
  end if;

  if p_attending is not null then
    update public.invitations
      set attending = p_attending, partner_name = partner, responded_at = checked_at
      where id = invite.id
      returning * into invite;
  end if;

  return jsonb_build_object(
    'guestName', invite.guest_name, 'attending', invite.attending,
    'partnerName', invite.partner_name, 'closed', checked_at >= party.closes_at,
    'theme', party.theme, 'event', party.details
  );
end;
$$;
revoke all on function public.invitation_rsvp(text, boolean, text) from public, anon, authenticated;
grant execute on function public.invitation_rsvp(text, boolean, text) to service_role;
