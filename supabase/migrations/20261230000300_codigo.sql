alter table public.graduation_event drop constraint graduation_event_theme_check;
update public.graduation_event set theme='codigo' where theme='orbita';
alter table public.graduation_event add constraint graduation_event_theme_check
  check (theme in ('codigo', 'cartaz', 'aurora'));

drop function public.invitation_rsvp(text,boolean,text);
alter table public.invitations add column with_partner boolean not null default false;
update public.invitations set with_partner = true where partner_name is not null;
alter table public.invitations drop column partner_name,
  add constraint partner_requires_attendance check (not with_partner or attending is true);
grant update (with_partner) on public.invitations to service_role;

-- p_attending nulo consulta a resposta sem alterá-la.
create function public.invitation_rsvp(
  p_token text,
  p_attending boolean default null,
  p_with_partner boolean default false
)
returns jsonb
language plpgsql security invoker set search_path = ''
as $$
declare
  invite public.invitations%rowtype;
  party public.graduation_event%rowtype;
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
  if p_with_partner is null or (p_with_partner and p_attending is not true) then
    return jsonb_build_object('error', 'invalid');
  end if;

  if p_attending is not null then
    update public.invitations
      set attending = p_attending, with_partner = p_with_partner, responded_at = checked_at
      where id = invite.id
      returning * into invite;
  end if;

  return jsonb_build_object(
    'guestName', invite.guest_name, 'attending', invite.attending,
    'withPartner', invite.with_partner, 'closed', checked_at >= party.closes_at,
    'theme', party.theme, 'event', party.details
  );
end;
$$;
revoke all on function public.invitation_rsvp(text, boolean, boolean) from public, anon, authenticated;
grant execute on function public.invitation_rsvp(text, boolean, boolean) to service_role;
