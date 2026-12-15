-- Studio Luh Rodrigues: banco da agenda (Cloudflare D1)
create table estudio (
  id integer primary key check (id = 1),
  dias text not null,                                  -- JSON, 0 = domingo
  horas text not null,                                 -- JSON
  max_dias integer not null default 60 check (max_dias between 1 and 365),
  prazo integer not null default 20 check (prazo between 1 and 90),
  whatsapp text not null default ''
);
insert into estudio (id, dias, horas) values (1, '[1,2,3,4,5,6]', '["07:00","08:00","09:00","10:00","11:00","12:00","13:00","14:00","15:00","16:00","17:00"]');

create table clientes (
  id text primary key,
  nome text not null check (length(nome) between 1 and 80),
  fone text not null default '',
  ult text,                                            -- último procedimento de cílios
  tipo text not null default 'a' check (tipo in ('a','m')),
  obs text not null default '' check (length(obs) <= 600)
);

create table agendamentos (
  id text primary key,
  cliente_id text references clientes(id) on delete set null,
  nome text not null check (length(nome) between 1 and 80),
  fone text not null default '',
  sv text not null check (sv in ('c','s','l')),        -- cílios, sobrancelhas, lábios
  estilo text not null default '',
  hist text not null default '' check (hist in ('','nova','sim','naosei')),
  ultimo text,                                         -- data informada pela cliente
  dia text not null,
  hora text,
  tipo text not null default '' check (tipo in ('','a','m')),
  status text not null check (status in ('pendente','confirmado','feito','cancelado')),
  criado_em integer not null default (unixepoch())
);
-- O banco impede duas clientes no mesmo horário, mesmo se pedirem juntas.
create unique index um_por_horario on agendamentos (dia, hora) where status <> 'cancelado' and hora is not null;
create index ag_dia on agendamentos (dia);
create index ag_cliente on agendamentos (cliente_id);
create index ag_pendente on agendamentos (fone, dia) where status = 'pendente';

create table bloqueios (
  id text primary key,
  dia text not null,
  hora text                                            -- vazio = dia inteiro
);
create index bloqueios_dia on bloqueios (dia);

-- Acesso da dona. A senha nunca é guardada, só um código derivado dela.
create table conta (id integer primary key check (id = 1), sal text not null, hash text not null);
create table sessoes (hash text primary key, expira integer not null);
create table ativacao (codigo text primary key, expira integer not null);
create table tentativas (chave text primary key, n integer not null, ate integer not null);
