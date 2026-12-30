-- Executar em banco de teste, após a migração. Tudo é revertido.
begin;
insert into public.graduation_event(theme,details,closes_at)
values ('codigo','{"name":"Rafael Almeida","course":"Sistemas para Internet","day":"24","month":"abril","year":"2027","weekday":"sábado","time":"20h","place":"Casa das Oliveiras","city":"Santa Maria, RS","deadline":"10 de abril"}',now()+interval '1 hour')
on conflict (id) do update set closes_at=excluded.closes_at;

do $$
declare
  a text := private.issue_invitation('Convidado A');
  b text := private.issue_invitation('Convidado B');
begin
  assert a <> b;
  assert not has_table_privilege('anon', 'public.invitations', 'select');
  assert not has_function_privilege('authenticated','public.invitation_rsvp(text,boolean,boolean)','execute');
  assert public.invitation_rsvp('invalido') is null;
  assert public.invitation_rsvp(a,true,true)->>'withPartner' = 'true';
  assert public.invitation_rsvp(a)->>'withPartner' = 'true';
  assert public.invitation_rsvp(b)->>'attending' is null;
  assert public.invitation_rsvp(a,false,true)->>'error' = 'invalid';
  assert public.invitation_rsvp(a,true,null)->>'error' = 'invalid';
  assert public.invitation_rsvp(a,true,false)->>'withPartner' = 'false';
  assert public.invitation_rsvp(a,false)->>'attending' = 'false';
  update public.graduation_event set closes_at = now();
  assert public.invitation_rsvp(a,true)->>'error' = 'closed';
  assert public.invitation_rsvp(a)->>'attending' = 'false';
  update public.invitations set revoked_at=now()
    where token_hash=sha256(convert_to(b,'UTF8'));
  assert public.invitation_rsvp(b) is null;
end;
$$;
rollback;
