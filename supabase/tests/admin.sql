-- Executar em base de teste após as migrações.
begin;
insert into private.invite_admin(access_hash)
  values(extensions.gen_random_bytes(32)) on conflict do nothing;
set local role service_role;
do $$
declare
  digest text := (select encode(access_hash,'hex') from private.invite_admin);
  new_guest jsonb;
  invite_id text;
  result jsonb;
  params jsonb;
begin
  assert not has_function_privilege('anon','public.manage_invitations(text,text,jsonb)','execute');
  assert not has_function_privilege('authenticated','public.manage_invitations(text,text,jsonb)','execute');
  assert public.manage_invitations('','list','{}')->>'error' = 'unauthorized';
  params := jsonb_build_object('details',(select details from public.graduation_event),'deadline','2099-04-01');
  result := public.manage_invitations(digest,'event',params);
  assert result->>'deadline' = '2099-04-01';
  new_guest := public.manage_invitations(digest,'add','{"name":"Teste temporário"}');
  assert not (public.invitation_rsvp_gift(new_guest->>'token') ? 'pix');
  assert not (public.invitation_rsvp_gift(new_guest->>'token',false,0) ? 'pix');
  assert (public.invitation_rsvp_gift(new_guest->>'token',true,2) ? 'pix')
    = exists (select 1 from private.graduation_pix);
  assert not has_function_privilege('anon','public.invitation_rsvp_gift(text,boolean,integer)','execute');
  select id into invite_id from public.invitations
    where token_hash=sha256(convert_to(new_guest->>'token','UTF8'));
  params := jsonb_build_object('id',invite_id);
  assert public.manage_invitations(digest,'link',params)->>'token' = new_guest->>'token';
  assert public.invitation_rsvp(new_guest->>'token',true,true)->>'withPartner'='true';
  params := params || '{"name":"Teste editado"}'::jsonb;
  perform public.manage_invitations(digest,'rename',params || '{"reply":"solo"}'::jsonb);
  assert public.invitation_rsvp(new_guest->>'token')->>'withPartner'='false';
  perform public.manage_invitations(digest,'rename',params || '{"reply":"no"}'::jsonb);
  assert public.invitation_rsvp(new_guest->>'token')->>'attending'='false';
  perform public.manage_invitations(digest,'rename',params || '{"reply":"pair"}'::jsonb);
  assert public.invitation_rsvp(new_guest->>'token')->>'withPartner'='true';
  assert public.invitation_rsvp_count(new_guest->>'token')->>'companionCount'='1';
  perform public.manage_invitations(digest,'rename',params || '{"reply":"pair","companionCount":3}'::jsonb);
  assert public.invitation_rsvp_count(new_guest->>'token')->>'companionCount'='3';
  perform public.manage_invitations(digest,'rename',params || '{"reply":"pending"}'::jsonb);
  assert public.invitation_rsvp_count(new_guest->>'token')->>'companionCount'='0';
  assert public.invitation_rsvp(new_guest->>'token')->>'attending' is null;
  perform public.manage_invitations(digest,'revoke',params);
  assert public.invitation_rsvp(new_guest->>'token') is null;
end;
$$;
rollback;
