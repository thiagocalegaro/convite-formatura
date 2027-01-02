# Convite de formatura

A página inicial é pública e consulta os dados reais da festa no Supabase a cada abertura. A convidada da demonstração é fictícia e as respostas são simuladas no navegador. Os links individuais permitem editar a resposta até o prazo da festa. Só o convidado principal recebe o link. Ao escolher “Vou acompanhado”, o convidado informa quantas pessoas vão com ele, sem incluir a si mesmo nem informar nomes. O painel soma o convidado e seus acompanhantes.

## Executar e publicar

Sirva a pasta `public/` com um servidor HTTP local, por exemplo `python -m http.server 8000 --directory public`. Não há etapa de compilação. A Vercel publica essa mesma pasta pelo repositório GitHub. As fontes Inter e JetBrains Mono acompanham suas licenças.

O Supabase hospeda a migração de `supabase/migrations/` e a Edge Function `rsvp`. A função usa a credencial interna do Supabase e recebe o código do convite no corpo de um POST. As tabelas e a função SQL de resposta não permitem acesso direto por visitantes. Ao mudar de projeto, atualize o endereço em `public/app.js` e em `vercel.json`. O arquivo `supabase/tests/rsvp.sql` testa a migração em uma base vazia e reverte os dados.

## Painel do organizador

Abra `/admin` (ou `/admin.html` no servidor local) e insira a chave privada do organizador. Use **Dados da festa** para atualizar os links existentes. Os campos de data e local ficam em aberto até o preenchimento. Sem prazo, o sistema aceita respostas por tempo indeterminado. Quando informado, o prazo inclui o dia inteiro no fuso de São Paulo.

Em **Novo convidado**, digite só o nome principal e escolha **Cadastrar e gerar link**. O botão **Copiar link** recupera o mesmo endereço a qualquer momento. Quem tiver o link pode ver e editar aquela resposta. Corrigir o nome mantém o link. Revogar desativa o link, remove a resposta dos totais e preserva a linha no banco.

O total inclui um lugar por convidado confirmado e mais um se ele levar o par. Pendentes e recusas não ocupam lugares. Os filtros afetam só a lista. O painel atualiza os números ao voltar à aba ou a cada 30 segundos com a página visível.

## Acesso administrativo

A Edge Function `admin` valida a chave em toda operação. A aba mantém apenas um token temporário durante recargas. Sair ou ficar 30 minutos sem atividade encerra a sessão. Mantenha a chave em um gerenciador de senhas. Não publique chaves, links ou listas de convidados.

Para provisionar ou trocar a chave, gere 32 bytes aleatórios em hexadecimal minúsculo em ambiente privado. Calcule localmente o SHA-256 da **string** de 64 caracteres em UTF-8. No SQL Editor, use apenas o resumo hexadecimal na consulta abaixo. Trocar a chave administrativa mantém os links individuais. Preserve a coluna `link_key` nos backups privados.

```sql
insert into private.invite_admin (access_hash)
values (decode('RESUMO_HEXADECIMAL', 'hex'))
on conflict (singleton) do update set access_hash = excluded.access_hash;
```

Os links administrativos usam HMAC-SHA256 do UUID de cada convite com uma chave independente no banco. Somente o hash do código é gravado na linha do convidado. Os convites devem ser emitidos pelo painel para serem recuperáveis. Ao migrar de projeto, publique as duas funções, ajuste o endereço também em `public/admin.js` e aplique as migrações em ordem.
