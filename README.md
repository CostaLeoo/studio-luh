# Studio Luh Rodrigues

Site de agendamento com área da dona: agenda, clientes e horários.

## O que tem aqui

- `index.html`, `css/`, `js/`: o site. Não precisa de instalação nem de build.
- `js/config.js`: endereço e chave pública do banco. Vazio, o site abre em modo demonstração.
- `supabase/migrations/`: tabelas, regras de acesso e funções do banco.

## Como funciona

- A cliente responde uma pergunta por vez e pede o horário. O banco impede dois pedidos no mesmo horário.
- A Luh entra em `#painel` com e-mail e senha para confirmar pedidos, ver a agenda, controlar o prazo da manutenção e mudar os horários de atendimento.
- O site público só consegue ver horários ocupados e enviar pedidos. Nomes e telefones só aparecem para quem está na tabela `donas`.

## Criar o acesso da Luh

1. No Supabase, abra **Authentication > Users > Add user**, crie o usuário com o e-mail e uma senha forte e marque a confirmação automática.
2. No **SQL Editor**, rode (trocando o e-mail):

```sql
insert into public.donas (user_id) select id from auth.users where email = 'EMAIL_DA_LUH';
```

3. Em **Authentication > Sign In / Providers**, desligue a criação de novas contas.

## Publicar

É um site estático: conecte este repositório à Vercel, Netlify ou Cloudflare Pages, sem comando de build e com a raiz como pasta de saída.

Nunca coloque a chave `service_role` ou `secret` neste repositório.
