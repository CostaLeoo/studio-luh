// Funções usadas no site e na área da Luh
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoje=()=>iso(new Date()),ms=s=>{const[a,b,c]=s.split('-');return Date.UTC(a,b-1,c)},dif=(a,b)=>Math.round((ms(b)-ms(a))/864e5);
const agora=()=>{const n=new Date();return String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')};
const soma=(s,n)=>new Date(ms(s)+n*864e5).toISOString().slice(0,10),br=s=>s.split('-').reverse().join('/'),dm=s=>br(s).slice(0,5);
const SEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],dow=s=>new Date(ms(s)).getUTCDay(),sem=s=>SEM[dow(s)],Cap=s=>s[0].toUpperCase()+s.slice(1);
const longo=s=>new Date(ms(s)).toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'}),mesNome=m=>new Date(ms(m+'-01')).toLocaleDateString('pt-BR',{month:'long',year:'numeric',timeZone:'UTC'});
const mudaMes=(m,n)=>{const[a,b]=m.split('-').map(Number);return iso(new Date(a,b-1+n,1)).slice(0,7)};
const nd=n=>n===1?'1 dia':n+' dias',num=s=>String(s||'').replace(/\D/g,''),foneOk=s=>/^(55)?[1-9]\d{9,10}$/.test(num(s)),fim=s=>num(s).replace(/^55(?=\d{10,11}$)/,'');
const TIPO={a:'nova aplicação',m:'manutenção'},SV={c:'Cílios',s:'Sobrancelhas',l:'Lábios'};
const wa=(f,t)=>'https://wa.me/55'+fim(f)+'?text='+encodeURIComponent(t);
const uid=()=>crypto.randomUUID?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(+c^crypto.getRandomValues(new Uint8Array(1))[0]&15>>+c/4).toString(16));
const tipoDe=(ult,dia,prazo)=>ult&&dif(ult,dia)<=prazo?'m':'a';
let tt;function toast(t,ac){clearTimeout(tt);const e=$('toast');e.innerHTML='<span></span>';e.firstChild.textContent=t;if(ac){const b=document.createElement(ac.href?'a':'button');b.textContent=ac.t;if(ac.href){b.href=ac.href;b.target='_blank';b.rel='noopener'}else b.onclick=()=>{e.hidden=true;ac.f()};e.append(b)}e.hidden=false;tt=setTimeout(()=>e.hidden=true,ac?10000:5000)}
async function copia(t){try{await navigator.clipboard.writeText(t);toast('Mensagem copiada.')}catch{toast('Não deu para copiar. Selecione o texto e copie.')}}
// Calendário de um mês; f(dia) devolve {on:pode tocar, cls, sub, rot:texto para leitor de tela}
function calendario(mes,sel,f){const[y,m]=mes.split('-').map(Number),n=new Date(y,m,0).getDate();let h=SEM.map(x=>`<span>${x.slice(0,3)}</span>`).join('')+'<i></i>'.repeat(new Date(y,m-1,1).getDay());for(let i=1;i<=n;i++){const d=mes+'-'+String(i).padStart(2,'0'),r=f(d);h+=`<button type="button" data-d="${d}" class="${r.cls||''}" aria-label="${longo(d)}${r.rot?', '+r.rot:''}" aria-pressed="${sel===d}" ${r.on?'':'disabled'}>${i}${r.sub!=null?`<small>${r.sub}</small>`:''}</button>`}return h}
// Borboleta da marca (desenho próprio)
const bf=()=>{const w='<path d="M98 72C84 34 44 2 8 8C2 34 16 70 60 82Z" style="fill:var(--rose)"/><path d="M96 78C66 74 34 88 36 116C42 140 78 144 97 92Z" style="fill:var(--lid)"/><path d="M8 8C22 12 34 22 40 36C28 34 16 28 8 8ZM36 116C50 112 62 118 66 132C50 136 40 130 36 116Z" style="fill:var(--gold)"/><path d="M96 74Q60 50 26 22M96 74Q54 66 24 50M96 80Q70 94 48 124M96 80Q80 106 72 132" style="fill:none;stroke:#7a2f48;stroke-width:2"/>';return w+'<g transform="matrix(-1 0 0 1 200 0)">'+w+'</g><path d="M100 60Q106 84 100 116Q94 84 100 60M99 62Q92 40 78 32M101 62Q108 40 122 32" style="fill:var(--gold);stroke:var(--gold);stroke-width:2"/>'};
document.querySelectorAll('[data-bf]').forEach(e=>e.innerHTML=bf());
// Olho: cada cílio é um dia do prazo; os dias que passaram ficam claros
function olho(el,d,N,full){const P=t=>[300+235*Math.cos(t),150+115*Math.sin(t)];let s='';
 if(full)s+='<path d="M52 92Q180 -14 372 22Q486 44 556 112Q470 70 368 58Q190 38 52 92Z" style="fill:var(--ink)"/>';
 s+='<path d="M65 150Q300 '+(full?20:70)+' 535 150A235 115 0 0 1 65 150Z" style="fill:var(--lid)"/>';
 for(let i=0;i<N;i++){const u=N>1?i/(N-1):.5,t=Math.PI*(.97-.94*u),[x,y]=P(t),L=74+58*Math.sin(Math.PI*Math.min(1,u*.75+.12)),a=t+(.5-u)*.12,c=(u-.35)*62,ex=x+Math.cos(a)*L+c,ey=y+Math.sin(a)*L*.95,mx=x+Math.cos(a)*L*.62,my=y+Math.sin(a)*L*.8+10,w=5;
  s+=`<path d="M${x-w} ${y}Q${mx-3} ${my} ${ex} ${ey}Q${mx+6} ${my-4} ${x+w} ${y}Z" style="fill:var(${i<d?'--fade':'--ink'});opacity:${i<d?.5:1}"/>`}
 s+='<path d="M60 146A240 120 0 0 0 540 146L534 146A235 108 0 0 1 66 146Z" style="fill:var(--ink);stroke:var(--ink);stroke-width:5"/>';if(full)s+='<g transform="translate(430 -6) rotate(14) scale(.92)">'+bf()+'</g>';el.innerHTML=s}
