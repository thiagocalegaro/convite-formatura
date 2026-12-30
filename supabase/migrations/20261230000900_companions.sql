alter table public.invitations add column companion_count integer not null default 0;
update public.invitations set companion_count=1 where with_partner;
alter table public.invitations add constraint valid_companions
  check (companion_count >= 0 and with_partner = (companion_count > 0));
grant select (companion_count), update (companion_count) on public.invitations to service_role;

-- p_attending nulo consulta a resposta sem alterá-la.
create function public.invitation_rsvp_count(
  p_token text,
  p_attending boolean default null,
  p_companion_count integer default 0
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
  if p_companion_count is null or p_companion_count < 0 or (p_companion_count > 0 and p_attending is not true) then
    return jsonb_build_object('error', 'invalid');
  end if;

  if p_attending is not null then
    update public.invitations
      set attending = p_attending, companion_count = p_companion_count,
          with_partner = p_companion_count > 0, responded_at = checked_at
      where id = invite.id
      returning * into invite;
  end if;

  return jsonb_build_object(
    'guestName', invite.guest_name, 'attending', invite.attending,
    'withPartner', invite.with_partner, 'companionCount', invite.companion_count,
    'closed', checked_at >= party.closes_at,
    'theme', party.theme, 'event', party.details
  );
end;
$$;
revoke all on function public.invitation_rsvp_count(text, boolean, integer) from public, anon, authenticated;
grant execute on function public.invitation_rsvp_count(text, boolean, integer) to service_role;

-- Compatibilidade com a versão anterior.
create or replace function public.invitation_rsvp(
  p_token text, p_attending boolean default null, p_with_partner boolean default false
) returns jsonb language sql security invoker set search_path = ''
as $$
  select public.invitation_rsvp_count(p_token,p_attending,p_with_partner::integer);
$$;

create or replace function public.manage_invitations(p_digest text, p_action text, p_input jsonb)
returns jsonb language plpgsql security invoker set search_path = ''
as $$
declare
  secret bytea;
  guest_id uuid;
  label text;
  token text;
  party public.graduation_event%rowtype;
  guests jsonb;
  saved jsonb;
begin
  select link_key into secret from private.invite_admin
    where access_hash = decode(p_digest, 'hex');
  if not found then return jsonb_build_object('error','unauthorized'); end if;

  if p_action in ('rename','revoke','link') then
    guest_id := (p_input->>'id')::uuid;
    perform 1 from public.invitations where id=guest_id and revoked_at is null for update;
    if not found then return jsonb_build_object('error','missing'); end if;
  end if;

  if p_action in ('add','rename') then
    label := btrim(p_input->>'name');
    if label is null or length(label) not between 1 and 100 or label ~ '[[:cntrl:]]' then
      return jsonb_build_object('error','invalid');
    end if;
  end if;

  if p_action='add' then
    guest_id := gen_random_uuid();
    token := encode(extensions.hmac(uuid_send(guest_id),secret,'sha256'),'hex');
    insert into public.invitations(id,guest_name,token_hash)
      values (guest_id,label,sha256(convert_to(token,'UTF8')));
  elsif p_action='link' then
    token := encode(extensions.hmac(uuid_send(guest_id),secret,'sha256'),'hex');
    if not exists (select 1 from public.invitations where id=guest_id
        and token_hash=sha256(convert_to(token,'UTF8'))) then
      return jsonb_build_object('error','legacy');
    end if;
    return jsonb_build_object('token',token);
  elsif p_action='rename' then
    if p_input ? 'reply' then
      if coalesce(p_input->>'reply','') not in ('pending','solo','pair','no') then
        return jsonb_build_object('error','invalid');
      end if;
      update public.invitations set guest_name=label,
        attending=case when p_input->>'reply'='pending' then null else p_input->>'reply'<>'no' end,
        with_partner=p_input->>'reply'='pair',
        companion_count=case when p_input->>'reply'='pair'
          then coalesce((p_input->>'companionCount')::integer,1) else 0 end,
        responded_at=case when p_input->>'reply'='pending' then null else clock_timestamp() end
        where id=guest_id;
    else
      update public.invitations set guest_name=label where id=guest_id;
    end if;
  elsif p_action='revoke' then
    update public.invitations set revoked_at=clock_timestamp() where id=guest_id;
  elsif p_action='event' then
    saved := p_input->'details';
    insert into public.graduation_event(id,theme,details,closes_at)
    values (1,'codigo',saved,coalesce(((p_input->>'deadline')::date + 1)::timestamp
      at time zone 'America/Sao_Paulo','infinity'::timestamptz))
    on conflict (id) do update set details=excluded.details,closes_at=excluded.closes_at;
  elsif p_action is distinct from 'list' then
    return jsonb_build_object('error','invalid');
  end if;

  select * into party from public.graduation_event where id=1;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',id,'name',guest_name,'attending',attending,
    'withPartner',with_partner,'companionCount',companion_count,'respondedAt',responded_at
  ) order by created_at desc,id),'[]') into guests
    from public.invitations where revoked_at is null;
  return jsonb_build_object('guests',guests,'details',party.details,'token',token,
    'deadline',case when isfinite(party.closes_at) then
      (party.closes_at at time zone 'America/Sao_Paulo')::date - 1 end);
end;
$$;
revoke all on function public.manage_invitations(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.manage_invitations(text,text,jsonb) to service_role;
