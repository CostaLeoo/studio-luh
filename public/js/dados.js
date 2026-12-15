// Camada de dados: usa o banco pela API do site; com demo:true em js/config.js, salva só no aparelho.
const NUVEM=!CONFIG.demo;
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
  async lote(ops){const x=d();try{for(const[t,r,del]of ops){if(del){x[t]=x[t].filter(y=>y.id!==r);if(t==='clientes')x.agendamentos.forEach(a=>{if(a.cliente_id===r)a.cliente_id=null})}else if(t==='estudio')x.estudio={...r};else{if(t==='agendamentos'&&r.hora&&r.status!=='cancelado'&&x[t].some(a=>a.id!==r.id&&a.status!=='cancelado'&&a.dia===r.dia&&a.hora===r.hora))throw erro('ocupado');const i=x[t].findIndex(y=>y.id===r.id);i<0?x[t].push({...r}):x[t][i]={...r}}}}catch(e){D=null;throw e}salva()},
  zera(){D=semente();salva()}}})();

const Nuvem=(()=>{let sal=null;
 const api=async(rota,corpo)=>{let r;try{r=await fetch('/api/'+rota,corpo?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(corpo)}:{cache:'no-store'})}catch{throw erro('rede')}let x=null;try{x=await r.json()}catch{}if(!r.ok||!x)throw erro(x?.erro||'rede');return x};
 const hx=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
 // A senha não sai do aparelho: só um código derivado dela vai para o servidor
 const deriva=async(senha,sl)=>{const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha.normalize('NFKC')),'PBKDF2',false,['deriveBits']);return hx(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:new Uint8Array(sl.match(/../g).map(x=>parseInt(x,16)))},k,256))};
 return{
  agenda:()=>api('agenda'),pedir:p=>api('pedido',p),tudo:()=>api('painel'),lote:ops=>api('gravar',{ops}),sair:()=>api('sair',{}),
  async sessao(){const r=await api('sessao');sal=r.sal;return r.logada},temSenha:()=>!!sal,
  async entrar(senha){await api('entrar',{chave:await deriva(senha,sal)})},
  async ativar(codigo,senha){const s=hx(crypto.getRandomValues(new Uint8Array(16)));await api('ativar',{codigo,sal:s,chave:await deriva(senha,s)})}}})();
const Dados=NUVEM?Nuvem:Demo;
const MSG={ocupado:'Esse horário acabou de ser ocupado. Escolha outro.',dados_invalidos:'Confira o nome e o WhatsApp e tente de novo.',horario_invalido:'Esse horário não está mais disponível. Escolha outro.',muitos_pedidos:'Já existem pedidos seus esperando resposta. Fale com a Luh pelo WhatsApp.',senha:'Essa senha não confere. Tente de novo.',codigo:'Esse código não é válido ou já venceu. Peça um novo.',muitas_tentativas:'Muitas tentativas seguidas. Espere 15 minutos e tente de novo.',sessao:'Seu acesso expirou. Entre de novo.',rede:'Não conseguimos conectar. Confira a internet e tente de novo.'};
const msgErro=e=>MSG[e.cod]||MSG.rede;
