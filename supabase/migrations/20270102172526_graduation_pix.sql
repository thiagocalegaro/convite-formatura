create table private.graduation_pix (
  id integer primary key check (id=1),
  pix_key text not null,
  payload text not null,
  modules text not null check (modules ~ '^[01]+$' and length(modules) = 2025)
);
alter table private.graduation_pix enable row level security;
revoke all on private.graduation_pix from public,anon,authenticated;
grant select on private.graduation_pix to service_role;

create function public.invitation_rsvp_gift(
  p_token text, p_attending boolean default null, p_companion_count integer default 0
) returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  result jsonb := public.invitation_rsvp_count(p_token,p_attending,p_companion_count);
  gift jsonb;
begin
  if result->>'attending' = 'true' then
    select jsonb_build_object('key',pix_key,'code',payload,'modules',modules)
      into gift from private.graduation_pix where id=1;
    if gift is not null then
      result := result || jsonb_build_object('pix',gift);
    end if;
  end if;
  return result;
end;
$$;
revoke all on function public.invitation_rsvp_gift(text,boolean,integer) from public,anon,authenticated;
grant execute on function public.invitation_rsvp_gift(text,boolean,integer) to service_role;
