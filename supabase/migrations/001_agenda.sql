-- Studio Luh Rodrigues: banco da agenda (Supabase / Postgres)
-- Regra de acesso: clientes do site só usam as duas funções públicas do final.
-- Nomes e telefones só podem ser lidos por quem está na tabela "donas".

create table public.donas (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.estudio (
  id int primary key default 1 check (id = 1),
  dias int[] not null default '{1,2,3,4,5,6}',            -- 0 = domingo
  horas text[] not null default '{07:00,08:00,09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00,17:00}',
  max_dias int not null default 60 check (max_dias between 1 and 365),
  prazo int not null default 20 check (prazo between 1 and 90),
  whatsapp text not null default '' check (whatsapp ~ '^\d{0,13}$')
);
insert into public.estudio (id) values (1);

create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(nome) between 1 and 80),
  fone text not null default '' check (fone ~ '^\d{0,13}$'),
  ult date,                                               -- último procedimento de cílios
  tipo text not null default 'a' check (tipo in ('a','m')), -- aplicação ou manutenção
  obs text not null default '' check (length(obs) <= 600),
  criado_em timestamptz not null default now()
);

create table public.agendamentos (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid references public.clientes(id) on delete set null,
  nome text not null check (length(nome) between 1 and 80),
  fone text not null default '' check (fone ~ '^\d{0,13}$'),
  sv text not null check (sv in ('c','s','l')),           -- cílios, sobrancelhas, lábios
  estilo text not null default '' check (length(estilo) <= 60),
  hist text not null default '' check (hist in ('','nova','sim','naosei')),
  ultimo date,                                            -- data informada pela cliente
  dia date not null,
  hora text check (hora ~ '^([01]\d|2[0-3]):[0-5]\d$'),
  tipo text not null default '' check (tipo in ('','a','m')), -- preenchido ao atender
  status text not null default 'pendente' check (status in ('pendente','confirmado','feito','cancelado')),
  criado_em timestamptz not null default now()
);
-- O banco impede duas clientes no mesmo horário, mesmo se pedirem juntas.
create unique index um_por_horario on public.agendamentos (dia, hora)
  where status <> 'cancelado' and hora is not null;
create index agendamentos_fone on public.agendamentos (fone);
create index agendamentos_cliente on public.agendamentos (cliente_id);

create table public.bloqueios (
  id uuid primary key default gen_random_uuid(),
  dia date not null,
  hora text check (hora ~ '^([01]\d|2[0-3]):[0-5]\d$')     -- vazio = dia inteiro
);
create index bloqueios_dia on public.bloqueios (dia);

-- ---------- Segurança ----------
create function public.eh_dona() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.donas where user_id = (select auth.uid())) $$;

alter table public.donas        enable row level security;
alter table public.estudio      enable row level security;
alter table public.clientes     enable row level security;
alter table public.agendamentos enable row level security;
alter table public.bloqueios    enable row level security;

create policy dona on public.estudio      for all to authenticated using ((select public.eh_dona())) with check ((select public.eh_dona()));
create policy dona on public.clientes     for all to authenticated using ((select public.eh_dona())) with check ((select public.eh_dona()));
create policy dona on public.agendamentos for all to authenticated using ((select public.eh_dona())) with check ((select public.eh_dona()));
create policy dona on public.bloqueios    for all to authenticated using ((select public.eh_dona())) with check ((select public.eh_dona()));

revoke all on public.donas, public.estudio, public.clientes, public.agendamentos, public.bloqueios from anon, authenticated;
grant select, insert, update, delete on public.estudio, public.clientes, public.agendamentos, public.bloqueios to authenticated;

-- ---------- Funções públicas do site ----------
-- Devolve horários de atendimento e o que está ocupado, sem nenhum dado de cliente.
create function public.agenda_publica() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'dias', e.dias, 'horas', e.horas, 'max_dias', e.max_dias, 'prazo', e.prazo, 'whatsapp', e.whatsapp,
    'ocupados', coalesce((
      select jsonb_agg(jsonb_build_object('dia', x.dia, 'hora', x.hora)) from (
        select dia, hora from public.agendamentos where status <> 'cancelado' and hora is not null
        union select dia, hora from public.bloqueios
      ) x where x.dia between (now() at time zone 'America/Sao_Paulo')::date
                          and (now() at time zone 'America/Sao_Paulo')::date + e.max_dias), '[]'::jsonb))
  from public.estudio e where e.id = 1
$$;

create function public.pedir_horario(p_nome text, p_fone text, p_sv text, p_estilo text, p_hist text, p_ultimo date, p_dia date, p_hora text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  e public.estudio;
  agora timestamp := now() at time zone 'America/Sao_Paulo';
  v_fone text := regexp_replace(coalesce(p_fone, ''), '\D', '', 'g');
  v_nome text := btrim(regexp_replace(coalesce(p_nome, ''), '\s+', ' ', 'g'));
begin
  select * into e from public.estudio where id = 1;
  if length(v_nome) not between 1 and 80 or v_fone !~ '^(55)?[1-9]\d{9,10}$'
     or p_sv is null or p_sv not in ('c','s','l') or coalesce(p_hist, '') not in ('','nova','sim','naosei')
     or length(coalesce(p_estilo, '')) > 60 or p_ultimo > agora::date then
    raise exception 'dados_invalidos';
  end if;
  if p_dia is null or p_hora is null or p_dia < agora::date or p_dia > agora::date + e.max_dias
     or not (extract(dow from p_dia)::int = any (e.dias)) or not (p_hora = any (e.horas))
     or p_dia + p_hora::time <= agora then
    raise exception 'horario_invalido';
  end if;
  -- Freio contra excesso de pedidos
  perform pg_advisory_xact_lock(726001);
  if (select count(*) from public.agendamentos where fone = v_fone and status = 'pendente' and dia >= agora::date) >= 3
     or (select count(*) from public.agendamentos where status = 'pendente' and criado_em > now() - interval '1 hour') >= 30 then
    raise exception 'muitos_pedidos';
  end if;
  if exists (select 1 from public.bloqueios where dia = p_dia and (hora is null or hora = p_hora)) then
    raise exception 'ocupado';
  end if;
  insert into public.agendamentos (nome, fone, sv, estilo, hist, ultimo, dia, hora)
  values (v_nome, v_fone, p_sv, coalesce(p_estilo, ''), coalesce(p_hist, ''), p_ultimo, p_dia, p_hora);
exception when unique_violation then
  raise exception 'ocupado';
end $$;

revoke all on function public.eh_dona(), public.agenda_publica(), public.pedir_horario(text,text,text,text,text,date,date,text) from public, anon, authenticated;
grant execute on function public.eh_dona() to authenticated;
grant execute on function public.agenda_publica() to anon, authenticated;
grant execute on function public.pedir_horario(text,text,text,text,text,date,date,text) to anon, authenticated;
