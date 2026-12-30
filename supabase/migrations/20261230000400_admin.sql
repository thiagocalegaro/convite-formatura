-- A chave de acesso é provisionada fora do histórico do Git.
create table private.invite_admin (
  singleton boolean primary key default true check (singleton),
  access_hash bytea not null check (octet_length(access_hash) = 32),
  link_key bytea not null default extensions.gen_random_bytes(32)
);
alter table private.invite_admin enable row level security;
revoke all on private.invite_admin from public, anon, authenticated;
grant usage on schema private to service_role;
grant select on private.invite_admin to service_role;
grant insert (id,guest_name,token_hash), update (guest_name,revoked_at) on public.invitations to service_role;
grant insert, update on public.graduation_event to service_role;

create function public.manage_invitations(p_digest text, p_action text, p_input jsonb)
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
    update public.invitations set guest_name=label where id=guest_id;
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
    'withPartner',with_partner,'respondedAt',responded_at
  ) order by created_at desc,id),'[]') into guests
    from public.invitations where revoked_at is null;
  return jsonb_build_object('guests',guests,'details',party.details,'token',token,
    'deadline',case when isfinite(party.closes_at) then
      (party.closes_at at time zone 'America/Sao_Paulo')::date - 1 end);
end;
$$;
revoke all on function public.manage_invitations(text,text,jsonb) from public,anon,authenticated;
grant execute on function public.manage_invitations(text,text,jsonb) to service_role;

-- Os convites já aceitam respostas sem divulgar os dados fictícios da prévia.
insert into public.graduation_event(theme,details,closes_at) values
('codigo','{"name":"Convite","course":"Sistemas para Internet","day":"-","month":"-","year":"-","weekday":"-","time":"-","place":"-","city":"-","deadline":"-"}','infinity')
on conflict (id) do nothing;
