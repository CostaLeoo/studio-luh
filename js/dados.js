// Camada de dados: usa o banco (Supabase) quando js/config.js está preenchido; senão, demonstração no aparelho.
const NUVEM=!!(CONFIG.supabaseUrl&&CONFIG.supabaseChave);
const PADRAO={id:1,dias:[1,2,3,4,5,6],horas:['07:00','08:00','09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'],max_dias:60,prazo:20,whatsapp:''};
const erro=c=>Object.assign(new Error(c),{cod:c});

const Demo=(()=>{const K='luh-demo-v2';let D=null;
 const semente=()=>{const id=uid,H=n=>soma(hoje(),n),C=(nome,ult,tipo)=>({id:id(),nome,fone:'',ult:ult===null?null:H(ult),tipo,obs:''}),c=[C('Camila (exemplo)',-18,'a'),C('Renata (exemplo)',-17,'m'),C('Juliana (exemplo)',-24,'a'),C('Patrícia (exemplo)',-19,'m'),C('Bianca (exemplo)',-6,'a')];
  const util=n=>{let d=H(n);while(!PADRAO.dias.includes(dow(d)))d=soma(d,1);return d},A=(x,sv,dia,hora,status,o)=>({id:id(),cliente_id:x.id||null,nome:x.nome,fone:'',sv,estilo:'',hist:'',ultimo:null,dia,hora,tipo:'',status,...o});
  return{estudio:{...PADRAO},clientes:c,agendamentos:[A(c[0],'c',util(1),'14:00','confirmado'),A(c[4],'s',util(1),'10:00','confirmado'),A(c[3],'c',util(3),'09:00','confirmado'),A({nome:'Larissa (exemplo)'},'c',util(2),'15:00','pendente',{hist:'nova',estilo:'Efeito fox'})],bloqueios:[]}};
 const ler=()=>{try{const x=JSON.parse(localStorage.getItem(K));if(x&&x.estudio&&Array.isArray(x.clientes))return x}catch{}return null};
 const d=()=>D=ler()||D||semente(),salva=()=>{try{localStorage.setItem(K,JSON.stringify(D))}catch{}};
 const ocup=x=>[...x.agendamentos.filter(a=>a.status!=='cancelado'&&a.hora).map(a=>({dia:a.dia,hora:a.hora})),...x.bloqueios.map(b=>({dia:b.dia,hora:b.hora}))];
 return{
  async agenda(){const x=d();return{...x.estudio,ocupados:ocup(x)}},
  async pedir(p){const x=d();if(ocup(x).some(o=>o.dia===p.dia&&(!o.hora||o.hora===p.hora)))throw erro('ocupado');x.agendamentos.push({id:uid(),cliente_id:null,tipo:'',status:'pendente',...p,ultimo:p.ultimo||null});salva()},
  async sessao(){return true},async tudo(){return JSON.parse(JSON.stringify(d()))},
  async grava(t,r){const x=d();if(t==='estudio')x.estudio={...r};else{if(t==='agendamentos'&&r.hora&&r.status!=='cancelado'&&x[t].some(a=>a.id!==r.id&&a.status!=='cancelado'&&a.dia===r.dia&&a.hora===r.hora))throw erro('ocupado');const i=x[t].findIndex(y=>y.id===r.id);i<0?x[t].push({...r}):x[t][i]={...r}}salva()},
  async apaga(t,id){const x=d();x[t]=x[t].filter(y=>y.id!==id);if(t==='clientes')x.agendamentos.forEach(a=>{if(a.cliente_id===id)a.cliente_id=null});salva()},
  zera(){D=semente();salva()}}})();

const Nuvem=(()=>{let cli;
 const sb=()=>cli||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.119.2/dist/umd/supabase.js';s.integrity='sha384-A97u3Qnt9GZHURO9YJZRe7VQgGUeFzcv6I1oIGnUTxQrCxnpQMwR0/G8F2zt9abZ';s.crossOrigin='anonymous';s.onload=()=>ok(window.supabase.createClient(CONFIG.supabaseUrl,CONFIG.supabaseChave));s.onerror=()=>{cli=null;no(erro('rede'))};document.head.append(s)});
 const ve=({data,error})=>{if(!error)return data;const m=error.message||'',c=['ocupado','dados_invalidos','horario_invalido','muitos_pedidos'].find(x=>m.includes(x));throw erro(c||(error.code==='23505'?'ocupado':/JWT|401|42501/.test(m+error.code)?'sessao':'rede'))};
 const LIM=1000,todas=async(t,f)=>{const s=await sb();let r=[];for(let i=0;;i+=LIM){const p=ve(await f(s.from(t).select('*')).order('id').range(i,i+LIM-1));r=r.concat(p);if(p.length<LIM)return r}};
 return{
  async agenda(){return ve(await(await sb()).rpc('agenda_publica'))},
  async pedir(p){ve(await(await sb()).rpc('pedir_horario',{p_nome:p.nome,p_fone:p.fone,p_sv:p.sv,p_estilo:p.estilo,p_hist:p.hist,p_ultimo:p.ultimo||null,p_dia:p.dia,p_hora:p.hora}))},
  async sessao(){const s=await sb();return!!(await s.auth.getSession()).data.session},
  async entrar(email,password){const s=await sb(),{error}=await s.auth.signInWithPassword({email,password});if(error)throw erro(error.status===400?'senha':'rede');if(!ve(await s.rpc('eh_dona'))){await s.auth.signOut();throw erro('nao_dona')}},
  async sair(){await(await sb()).auth.signOut()},
  async tudo(){const[e,clientes,agendamentos,bloqueios]=await Promise.all([todas('estudio',q=>q),todas('clientes',q=>q),todas('agendamentos',q=>q.neq('status','cancelado')),todas('bloqueios',q=>q.gte('dia',hoje()))]);if(!e[0])throw erro('sessao');return{estudio:e[0],clientes,agendamentos,bloqueios}},
  async grava(t,r){ve(await(await sb()).from(t).upsert(r))},
  async apaga(t,id){ve(await(await sb()).from(t).delete().eq('id',id))}}})();
const Dados=NUVEM?Nuvem:Demo;
const MSG={ocupado:'Esse horário acabou de ser ocupado. Escolha outro.',dados_invalidos:'Confira o nome e o WhatsApp e tente de novo.',horario_invalido:'Esse horário não está mais disponível. Escolha outro.',muitos_pedidos:'Já existem pedidos seus esperando resposta. Fale com a Luh pelo WhatsApp.',senha:'E-mail ou senha não conferem. Tente de novo.',nao_dona:'Esse e-mail não tem acesso à agenda.',sessao:'Seu acesso expirou. Entre de novo.',rede:'Não conseguimos conectar. Confira a internet e tente de novo.'};
const msgErro=e=>MSG[e.cod]||MSG.rede;
