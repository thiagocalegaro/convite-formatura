create table private.admin_sessions (
  token_hash bytea primary key,
  key_hash bytea not null,
  expires_at timestamptz not null
);
alter table private.admin_sessions enable row level security;
revoke all on private.admin_sessions from public,anon,authenticated;
grant select,insert,update,delete on private.admin_sessions to service_role;

create function public.admin_request(p_digest text,p_session text,p_action text,p_input jsonb,p_active boolean)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  auth bytea;
  token text;
  fingerprint bytea := sha256(convert_to(p_session,'UTF8'));
  expiry timestamptz := clock_timestamp() + interval '30 minutes';
  result jsonb;
begin
  if p_action='logout' then
    delete from private.admin_sessions where token_hash=fingerprint;
    return '{}'::jsonb;
  end if;
  if p_session is null then
    select access_hash into auth from private.invite_admin where access_hash=decode(p_digest,'hex');
    if auth is not null and p_action='list' then
      delete from private.admin_sessions where expires_at<=now();
      token := encode(extensions.gen_random_bytes(32),'hex');
      insert into private.admin_sessions values (sha256(convert_to(token,'UTF8')),auth,expiry);
    end if;
  else
    select s.key_hash into auth from private.admin_sessions s
      join private.invite_admin a on a.access_hash=s.key_hash
      where s.token_hash=fingerprint and s.expires_at>clock_timestamp() for update of s;
    if auth is not null and p_active then
      update private.admin_sessions set expires_at=expiry where token_hash=fingerprint;
    end if;
  end if;
  if auth is null then return '{"error":"unauthorized"}'::jsonb; end if;
  result := public.manage_invitations(encode(auth,'hex'),p_action,p_input);
  if token is not null then result := result || jsonb_build_object('session',token); end if;
  return result;
end;
$$;
revoke all on function public.admin_request(text,text,text,jsonb,boolean) from public,anon,authenticated;
grant execute on function public.admin_request(text,text,text,jsonb,boolean) to service_role;
