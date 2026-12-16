# Studio Luh Rodrigues

Site de agendamento com área da dona: agenda, clientes e horários. Roda na Cloudflare (Workers + banco D1).

## O que tem aqui

- `public/`: o site. Não precisa de build.
- `src/worker.js`: a API (pedidos, login e painel).
- `migrations/`: as tabelas do banco.
- `wrangler.jsonc`: nome do projeto e ligação com o banco.

## Publicar

No painel da Cloudflare: **Workers & Pages > Create > Import a repository**, escolha este repositório, mantenha o nome `studio-luh` e o comando `npx wrangler deploy`. Depois disso, cada mudança na `main` é publicada sozinha.

## Código de acesso da Luh (primeira senha ou senha esquecida)

No painel da Cloudflare, abra o banco `studio-luh` (D1), vá em **Console** e rode:

```sql
insert into ativacao (codigo, expira) values (upper(hex(randomblob(8))), unixepoch() + 172800) returning codigo;
```

Envie o código para ela. Ele vale 2 dias e uma única vez. Ela abre o endereço do site com `/luh` no final e cria a senha. Essa entrada não aparece no site. Criar uma senha nova encerra os acessos antigos.

## Segurança

- O site público só vê quais horários estão ocupados. Nomes e telefones exigem login.
- O banco impede duas clientes no mesmo horário.
- A senha não é guardada nem enviada: só um código derivado dela.

## Copiar para outro cliente

1. Copie o repositório e crie um banco D1 novo.
2. Em `wrangler.jsonc`, troque `name`, `database_name` e `database_id`. Ajuste o nome do banco também em `package.json`.
3. Rode `npm install` e `npm run banco` para criar as tabelas.
4. Troque textos, contatos e serviços em `public/index.html`, `public/js/config.js`, `public/js/site.js` e `public/js/painel.js`, e as cores em `public/css/estilo.css`.

## Testar no computador

`npm install` e `npm run dev`.
