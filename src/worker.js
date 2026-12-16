// API do Studio Luh Rodrigues. As páginas do site são servidas direto de /public.
const DIA = /^\d{4}-\d\d-\d\d$/, HORA = /^([01]\d|2[0-3]):[0-5]\d$/, ID = /^[0-9a-f-]{36}$/;
const FONE = /^[1-9]\d{9,10}$/, SESSAO = 30 * 86400;
const seg = () => Math.floor(Date.now() / 1000);
class Erro extends Error { constructor(cod, status = 400) { super(cod); this.cod = cod; this.status = status; } }
const exige = (ok, cod = 'dados_invalidos', st) => { if (!ok) throw new Erro(cod, st); };
const json = (x, status = 200, h = {}) => new Response(JSON.stringify(x), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...h } });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const sha = async t => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
const aleatorio = () => hex(crypto.getRandomValues(new Uint8Array(32)));
// Relógio do estúdio
const agora = () => { const [d, h] = new Date().toLocaleString('sv-SE', { timeZone: 'America/Sao_Paulo' }).split(' '); return { dia: d, hora: h.slice(0, 5) }; };
const soma = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const diaOk = d => typeof d === 'string' && DIA.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')) && soma(d, 0) === d;
const texto = (s, max) => { exige(typeof s === 'string' && s.length <= max); return s; };
const fim = s => String(s ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
const foneVazioOuOk = s => { const f = fim(s); exige(f === '' || FONE.test(f)); return f; };

// Limite de tentativas por chave dentro de uma janela de tempo
async function limite(db, chave, max, janela) {
  const t = seg(), r = await db.prepare('insert into tentativas (chave, n, ate) values (?1, 1, ?2) on conflict (chave) do update set n = case when ate < ?3 then 1 else n + 1 end, ate = case when ate < ?3 then ?2 else ate end returning n').bind(chave, t + janela, t).first();
  exige(r.n <= max, 'muitas_tentativas', 429);
}
const estudio = async db => { const e = await db.prepare('select * from estudio where id = 1').first(); return { ...e, dias: JSON.parse(e.dias), horas: JSON.parse(e.horas) }; };

async function agenda(db) {
  const e = await estudio(db), h = agora().dia, f = soma(h, e.max_dias);
  const [a, b] = await db.batch([
    db.prepare("select dia, hora from agendamentos where status <> 'cancelado' and hora is not null and dia between ? and ?").bind(h, f),
    db.prepare('select dia, hora from bloqueios where dia between ? and ?').bind(h, f)]);
  return { dias: e.dias, horas: e.horas, max_dias: e.max_dias, prazo: e.prazo, whatsapp: e.whatsapp, ocupados: [...a.results, ...b.results] };
}

async function pedir(db, p, ip) {
  const e = await estudio(db), n = agora(), nome = texto(p.nome, 200).trim().replace(/\s+/g, ' '), fone = fim(p.fone);
  exige(nome.length >= 1 && nome.length <= 80 && FONE.test(fone) && ['c', 's', 'l'].includes(p.sv) && ['', 'nova', 'sim', 'naosei'].includes(p.hist ?? ''));
  const estilo = texto(p.estilo ?? '', 60), ultimo = p.ultimo || null;
  exige(!ultimo || (diaOk(ultimo) && ultimo <= n.dia));
  exige(diaOk(p.dia) && HORA.test(p.hora) && p.dia >= n.dia && p.dia <= soma(n.dia, e.max_dias) && e.dias.includes(new Date(p.dia + 'T00:00:00Z').getUTCDay()) && e.horas.includes(p.hora) && (p.dia > n.dia || p.hora > n.hora), 'horario_invalido', 409);
  await limite(db, 'pedido:' + ip, 12, 3600);
  const q = await db.prepare("select count(*) n from agendamentos where fone = ? and status = 'pendente' and dia >= ?").bind(fone, n.dia).first();
  exige(q.n < 3, 'muitos_pedidos', 429);
  const r = await db.prepare(`insert into agendamentos (id, nome, fone, sv, estilo, hist, ultimo, dia, hora, status)
    select ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 'pendente' where not exists (select 1 from bloqueios where dia = ?8 and (hora is null or hora = ?9))`)
    .bind(crypto.randomUUID(), nome, fone, p.sv, estilo, p.hist ?? '', ultimo, p.dia, p.hora).run();
  exige(r.meta.changes === 1, 'ocupado', 409);
}

// ---------- acesso da dona ----------
const cookie = (v, idade) => `__Host-luh=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${idade}`;
const token = rq => (rq.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-luh=([0-9a-f]{64})(?:;|$)/)?.[1];
async function logada(db, rq) { const t = token(rq); return !!t && !!(await db.prepare('select 1 x from sessoes where hash = ? and expira > ?').bind(await sha(t), seg()).first()); }
async function abreSessao(db) { const t = aleatorio(); await db.batch([db.prepare('delete from sessoes where expira < ?').bind(seg()), db.prepare('delete from tentativas where ate < ?').bind(seg()), db.prepare('insert into sessoes values (?, ?)').bind(await sha(t), seg() + SESSAO)]); return json({ ok: true }, 200, { 'set-cookie': cookie(t, SESSAO) }); }
async function ativar(db, p, ip) {
  await limite(db, 'ativar:' + ip, 10, 900);
  exige(typeof p.codigo === 'string' && /^[0-9a-f]{64}$/.test(p.chave) && /^[0-9a-f]{32}$/.test(p.sal));
  const c = p.codigo.toUpperCase().replace(/[^0-9A-Z]/g, '');
  const r = c && await db.prepare('delete from ativacao where codigo = ? and expira > ? returning codigo').bind(c, seg()).first();
  exige(r, 'codigo', 403);
  await db.batch([db.prepare('insert into conta values (1, ?, ?) on conflict (id) do update set sal = excluded.sal, hash = excluded.hash').bind(p.sal, await sha(p.chave)), db.prepare('delete from sessoes'), db.prepare('delete from ativacao')]);
  return abreSessao(db);
}
async function entrar(db, p, ip) {
  await limite(db, 'entrar:' + ip, 10, 900); await limite(db, 'entrar:todos', 200, 900);
  exige(/^[0-9a-f]{64}$/.test(p.chave));
  const c = await db.prepare('select hash from conta where id = 1').first();
  exige(c && c.hash === await sha(p.chave), 'senha', 403);
  return abreSessao(db);
}

// ---------- painel ----------
async function tudo(db) {
  const d = agora().dia, [c, a, b] = await db.batch([db.prepare('select * from clientes'),
    db.prepare("select id, cliente_id, nome, fone, sv, estilo, hist, ultimo, dia, hora, tipo, status from agendamentos where dia >= ? and status <> 'cancelado'").bind(soma(d, -400)),
    db.prepare('select * from bloqueios where dia >= ?').bind(d)]);
  return { estudio: await estudio(db), clientes: c.results, agendamentos: a.results, bloqueios: b.results };
}
const T = {
  clientes: r => ({ id: r.id, nome: texto(r.nome, 80), fone: foneVazioOuOk(r.fone), ult: r.ult || null, tipo: r.tipo, obs: texto(r.obs ?? '', 600) }),
  agendamentos: r => { exige(diaOk(r.dia) && (!r.hora || HORA.test(r.hora)) && (!r.cliente_id || ID.test(r.cliente_id))); return { id: r.id, cliente_id: r.cliente_id || null, nome: texto(r.nome, 80), fone: foneVazioOuOk(r.fone), sv: r.sv, estilo: texto(r.estilo ?? '', 60), hist: r.hist ?? '', ultimo: r.ultimo || null, dia: r.dia, hora: r.hora || null, tipo: r.tipo ?? '', status: r.status }; },
  bloqueios: r => { exige(diaOk(r.dia) && (!r.hora || HORA.test(r.hora))); return { id: r.id, dia: r.dia, hora: r.hora || null }; },
  estudio: r => { exige(Array.isArray(r.dias) && r.dias.length && r.dias.every(x => Number.isInteger(x) && x >= 0 && x <= 6) && Array.isArray(r.horas) && r.horas.length && r.horas.length <= 100 && r.horas.every(x => HORA.test(x)) && Number.isInteger(r.prazo)); return { id: 1, dias: JSON.stringify([...new Set(r.dias)]), horas: JSON.stringify([...new Set(r.horas)].sort()), prazo: r.prazo, whatsapp: foneVazioOuOk(r.whatsapp) }; }
};
// Grava um conjunto de mudanças: ou entram todas, ou nenhuma
async function gravar(db, ops) {
  exige(Array.isArray(ops) && ops.length && ops.length <= 50);
  await db.batch(ops.map(o => {
    exige(Array.isArray(o) && Object.hasOwn(T, o[0])); const [t, x, apaga] = o;
    if (apaga) { exige(t !== 'estudio' && ID.test(x)); return db.prepare(`delete from ${t} where id = ?`).bind(x); }
    exige(x && typeof x === 'object' && (t === 'estudio' || ID.test(x.id)));
    const r = T[t](x), k = Object.keys(r); for (const d of ['ult', 'ultimo']) exige(!r[d] || diaOk(r[d]));
    if (t === 'estudio') return db.prepare('update estudio set dias = ?, horas = ?, prazo = ?, whatsapp = ? where id = 1').bind(r.dias, r.horas, r.prazo, r.whatsapp);
    return db.prepare(`insert into ${t} (${k}) values (${k.map(() => '?')}) on conflict (id) do update set ${k.slice(1).map(c => `${c} = excluded.${c}`)}`).bind(...Object.values(r));
  }));
}

async function api(rq, env) {
  const u = new URL(rq.url), db = env.DB, rota = rq.method + ' ' + u.pathname.slice(4);
  let p;
  if (rq.method === 'POST') {
    const o = rq.headers.get('origin'); exige(!o || o === u.origin, 'origem', 403);
    exige((rq.headers.get('content-type') || '').startsWith('application/json'), 'dados_invalidos', 415);
    const t = await rq.text(); exige(t.length <= 100000); try { p = JSON.parse(t); } catch { exige(false); } exige(p && typeof p === 'object');
  }
  const ip = (await sha('luh:' + (rq.headers.get('cf-connecting-ip') || 'local'))).slice(0, 24);
  switch (rota) {
    case 'GET /agenda': return json(await agenda(db));
    case 'POST /pedido': await pedir(db, p, ip); return json({ ok: true });
    case 'GET /sessao': { const c = await db.prepare('select sal from conta where id = 1').first(); return json({ logada: await logada(db, rq), sal: c?.sal || null }); }
    case 'POST /ativar': return ativar(db, p, ip);
    case 'POST /entrar': return entrar(db, p, ip);
    case 'POST /sair': { const t = token(rq); if (t) await db.prepare('delete from sessoes where hash = ?').bind(await sha(t)).run(); return json({ ok: true }, 200, { 'set-cookie': cookie('', 0) }); }
    case 'GET /painel': case 'POST /gravar':
      exige(await logada(db, rq), 'sessao', 401);
      if (rq.method === 'GET') return json(await tudo(db));
      await gravar(db, p.ops); return json({ ok: true });
  }
  throw new Erro('nao_existe', 404);
}
export default {
  async fetch(rq, env) {
    const u = new URL(rq.url);
    // Entrada da dona: não aparece no site, só para quem tem o endereço
    if (/^\/luh\/?$/i.test(u.pathname)) return Response.redirect(u.origin + '/#painel', 302);
    if (!u.pathname.startsWith('/api/')) return env.ASSETS.fetch(rq);
    try { return await api(rq, env); } catch (e) {
      if (e instanceof Erro) return json({ erro: e.cod }, e.status);
      const m = String(e?.message || '');
      if (/UNIQUE constraint failed: agendamentos\.dia/.test(m)) return json({ erro: 'ocupado' }, 409);
      if (/CHECK constraint|NOT NULL constraint|FOREIGN KEY/.test(m)) return json({ erro: 'dados_invalidos' }, 400);
      console.error('falha', rq.method, new URL(rq.url).pathname, m.slice(0, 200)); return json({ erro: 'interno' }, 500);
    }
  }
};
