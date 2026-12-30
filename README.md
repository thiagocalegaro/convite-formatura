# Convite de formatura

O site tem três modelos em português. A página inicial mostra os exemplos e permite testar a confirmação sem gravar dados. Os links individuais abrem diretamente o modelo escolhido e permitem editar a resposta até o prazo da festa. Só o convidado principal recebe o link. A opção de ir com o par confirma duas pessoas sem pedir o nome do acompanhante.

## Executar e publicar

Sirva a pasta `public/` com um servidor HTTP local, por exemplo `python -m http.server 8000 --directory public`. Não há etapa de compilação. A Vercel publica essa mesma pasta pelo repositório GitHub. As fontes Inter e JetBrains Mono acompanham suas licenças.

O Supabase hospeda a migração de `supabase/migrations/` e a Edge Function `rsvp`. A função usa a credencial interna do Supabase e recebe o código do convite no corpo de um POST. As tabelas e a função SQL de resposta não permitem acesso direto por visitantes. Ao mudar de projeto, atualize o endereço em `public/app.js` e em `vercel.json`. O arquivo `supabase/tests/rsvp.sql` testa a migração em uma base vazia e reverte os dados.

## Configurar a festa

Use o SQL Editor do Supabase com a conta do organizador. Troque os dados fictícios antes de executar. Escolha `codigo`, `cartaz` ou `aurora`. O texto de prazo é exibido no convite e `closes_at` define o instante de bloqueio. Mantenha os dois em acordo.

```sql
insert into public.graduation_event (theme, details, closes_at)
values (
  'codigo',
  '{"name":"Rafael Almeida","course":"Sistemas para Internet","day":"24","month":"abril","year":"2027","weekday":"sábado","time":"20h","place":"Casa das Oliveiras","city":"Santa Maria, RS","deadline":"10 de abril"}',
  '2027-04-11 00:00:00-03'
)
on conflict (id) do update set theme=excluded.theme, details=excluded.details, closes_at=excluded.closes_at;
```

## Emitir links e consultar respostas

Substitua o domínio pelo endereço de produção e os exemplos pelos amigos. Execute uma única vez por lista e guarde o resultado em local privado. O banco armazena só o hash do código, sem possibilidade de consultar o link depois. Quem tiver o link pode consultar e editar a resposta. Para substituir um link perdido, revogue o anterior pelo ID e emita outro.

```sql
select nome, 'https://seu-dominio.vercel.app/#' || private.issue_invitation(nome) as convite
from (values ('Marina'), ('Pedro')) as amigos(nome);

select id, guest_name, attending, with_partner, responded_at,
       case when attending then 1 + with_partner::int else 0 end as lugares
from public.invitations where revoked_at is null order by guest_name;

-- update public.invitations set revoked_at=now() where id='UUID DO CONVITE';
```

O campo `attending` fica nulo até a primeira resposta. Evite salvar listas, links privados ou credenciais no repositório público.
