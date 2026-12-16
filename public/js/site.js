// Página das clientes: agendamento com uma pergunta por vez
{
let A=null,falhou=false,mes=hoje().slice(0,7),ocupado=false;
const W={i:0,sv:'',estilo:'',hist:'',ultimo:'',dia:'',hora:'',nome:'',fone:'',ok:false,err:''};
const passos=()=>W.sv==='c'||!W.sv?['sv','estilo','hist','dia','hora','dados']:['sv','dia','hora','dados'];
const ocup=d=>A.ocupados.filter(o=>o.dia===d),livres=d=>{const o=ocup(d);if(o.some(x=>!x.hora)||!A.dias.includes(dow(d))||d<hoje()||d>soma(hoje(),A.max_dias))return[];return A.horas.filter(h=>(d>hoje()||h>agora())&&!o.some(x=>x.hora===h)).sort()};
const tipo=()=>W.hist==='naosei'?'a Luh confirma se é manutenção':TIPO[tipoDe(W.hist==='sim'?W.ultimo:'',W.dia||hoje(),A.prazo)];
const servico=()=>SV[W.sv]+(W.sv==='c'&&W.hist&&(W.hist!=='sim'||W.ultimo)?': '+tipo():'');
const op=(k,v,t,s)=>`<button type="button" data-k="${k}" data-v="${esc(v)}" aria-pressed="${W[k]===v}"><span>${t}${s?`<small>${s}</small>`:''}</span></button>`;
const T={
 sv:()=>['O que você quer fazer?','',`<div class="esc">${op('sv','c','Cílios','Aplicação ou manutenção')}${op('sv','s','Sobrancelhas')}${op('sv','l','Lábios','Spa dos lábios e henna labial')}</div>`],
 estilo:()=>['Qual estilo de cílios?','Se tiver dúvida, escolha a primeira opção.',`<div class="esc">${['Quero ajuda para escolher','Fio a fio','Volume wispy','Efeito fox','Cílios gringos','Cílios coloridos'].map(x=>op('estilo',x,x)).join('')}</div>`],
 hist:()=>['Você já fez cílios com a Luh?','',W.hist==='sim'?`<form id="fU" class="g" style="margin-top:20px" novalidate><label>Em que dia foi a última vez?<input type="date" id="ult" max="${hoje()}" value="${W.ultimo}"></label><button class="btn main big wide">Continuar</button><button type="button" class="btn wide" data-k="hist" data-v="naosei">Não lembro a data</button></form>`:`<div class="esc">${op('hist','nova','Não, é a primeira vez')}${op('hist','sim','Sim, e sei a data')}${op('hist','naosei','Sim, mas não lembro quando')}</div>`],
 dia:()=>['Qual dia você prefere?',W.sv==='c'&&W.hist==='sim'&&dif(W.ultimo,hoje())<=A.prazo?`Até ${dm(soma(W.ultimo,A.prazo))} você ainda faz manutenção. Depois, é nova aplicação.`:'Toque em um dos dias em destaque.',`<div class="mon"><button type="button" data-m="-1" aria-label="Mês anterior" ${mes<=hoje().slice(0,7)?'disabled':''}>‹</button><span aria-live="polite">${Cap(mesNome(mes))}</span><button type="button" data-m="1" aria-label="Próximo mês" ${mes>=soma(hoje(),A.max_dias).slice(0,7)?'disabled':''}>›</button></div><div class="cal">${calendario(mes,W.dia,d=>({on:livres(d).length>0}))}</div>`],
 hora:()=>{const L=livres(W.dia),b=(t,f)=>{const x=L.filter(f);return x.length?`<h4 style="margin-top:16px">${t}</h4><div class="hrs">${x.map(h=>`<button type="button" data-k="hora" data-v="${h}" aria-pressed="${W.hora===h}">${h}</button>`).join('')}</div>`:''};return['Qual horário?',Cap(longo(W.dia))+'.',b('Manhã',h=>h<'12:00')+b('Tarde',h=>h>='12:00'&&h<'18:00')+b('Noite',h=>h>='18:00')||'<p style="margin-top:18px">Esse dia lotou. Volte e escolha outro.</p>']},
 dados:()=>['Para terminar, seus dados','',`<dl class="res"><div><dt>Serviço</dt><dd>${esc(servico())}</dd></div>${W.sv==='c'?`<div><dt>Estilo</dt><dd>${esc(W.estilo)}</dd></div>`:''}<div><dt>Dia</dt><dd>${longo(W.dia)}</dd></div><div><dt>Horário</dt><dd>${W.hora}</dd></div></dl><form id="fD" class="g" novalidate><label>Seu nome<input id="nome" autocomplete="name" maxlength="80" value="${esc(W.nome)}"></label><label>Seu WhatsApp com DDD<input id="fone" type="tel" inputmode="tel" autocomplete="tel" maxlength="20" value="${esc(W.fone)}"></label><p class="note">Seu nome e WhatsApp são usados só para o seu agendamento.</p><button class="btn main big wide" id="envia">Pedir este horário</button></form>`]};
const texto=()=>`Oi, Luh! Pedi um horário pelo site.\n\nNome: ${W.nome}\nServiço: ${servico()}${W.sv==='c'?'\nEstilo: '+W.estilo:''}\nDia: ${longo(W.dia)}\nHorário: ${W.hora}`;
function pinta(foco){const e=$('wz');
 if(!A){e.innerHTML=falhou?`<div class="card g"><h3>A agenda não abriu</h3><p>Confira a internet e tente de novo, ou chame a Luh no WhatsApp.</p><button class="btn main" data-x="recarrega">Tentar de novo</button><a class="btn" href="${CONFIG.linkWhats}" target="_blank" rel="noopener">Chamar no WhatsApp</a></div>`:'<div class="card"><p>Abrindo a agenda…</p></div>';return}
 if(W.ok){const f=foneOk(A.whatsapp);e.innerHTML=`<div class="card"><h3 tabindex="-1" id="wT">Pedido enviado!</h3><p class="sub">A Luh vai confirmar pelo seu WhatsApp. O horário está guardado para você enquanto isso.</p><dl class="res"><div><dt>Serviço</dt><dd>${esc(servico())}</dd></div><div><dt>Dia</dt><dd>${longo(W.dia)}</dd></div><div><dt>Horário</dt><dd>${W.hora}</dd></div></dl><div class="g"><a class="btn main big" id="avisa" href="${f?esc(wa(A.whatsapp,texto())):CONFIG.linkWhats}" target="_blank" rel="noopener">Avisar a Luh no WhatsApp</a>${f?'':'<p class="note">A mensagem é copiada sozinha: cole na conversa e envie.</p>'}<button class="btn" data-x="novo">Fazer outro pedido</button></div>${NUVEM?'':'<p class="note" style="margin-top:16px">Demonstração: o pedido aparece na agenda da Luh, aberta neste mesmo aparelho.</p>'}</div>`;if(!f)$('avisa').onclick=()=>copia(texto())}
 else{const p=passos(),[t,s,h]=T[p[W.i]]();e.innerHTML=`<div class="card"><b>Passo ${W.i+1} de ${p.length}</b><div class="prog" aria-hidden="true">${p.map((_,i)=>`<i class="${i<=W.i?'on':''}"></i>`).join('')}</div><h3 tabindex="-1" id="wT">${t}</h3>${s?`<p class="sub">${s}</p>`:''}${h}<p class="err" id="wErr" role="alert" style="margin-top:14px" ${W.err?'':'hidden'}>${esc(W.err)}</p>${W.i?'<button type="button" class="btn volta" data-x="volta">‹ Voltar</button>':''}</div>`;W.err=''}
 if(foco){$('wT').focus({preventScroll:true});const r=$('agendar').getBoundingClientRect().top;if(r<-40||r>innerHeight/2)$('agendar').scrollIntoView()}}
const vai=n=>{W.i=n;pinta(true)},erra=(t,c)=>{const x=$('wErr');x.textContent=t;x.hidden=false;c&&$(c).focus()};
async function carrega(){try{A=await Dados.agenda();falhou=false}catch{falhou=true}if(A)olho($('pzEye'),+$('dias').value,A.prazo);regua();pinta()}
window.recarregaSite=()=>{if(!W.ok&&W.i===0)carrega();else Dados.agenda().then(x=>{A=x}).catch(()=>{})};
$('wz').addEventListener('click',e=>{const b=e.target.closest('button');if(!b||ocupado)return;const{k,v,d,m,x}=b.dataset;
 if(k){if(k==='sv'&&v!==W.sv)Object.assign(W,{estilo:'',hist:'',ultimo:''});W[k]=v;if(k==='hist'&&v==='sim'){pinta(true);return}if(k==='hist')W.ultimo='';vai(W.i+1)}
 else if(d){if(W.dia!==d)W.hora='';W.dia=d;vai(W.i+1)}
 else if(m){mes=mudaMes(mes,+m);pinta();$('wz').querySelector(`[data-m="${m}"]:not(:disabled)`)?.focus()}
 else if(x==='volta'){if(passos()[W.i]==='hist'&&W.hist==='sim'){W.hist='';pinta(true)}else vai(W.i-1)}
 else if(x==='recarrega'){falhou=false;pinta();carrega()}
 else if(x==='novo'){Object.assign(W,{i:0,sv:'',estilo:'',hist:'',ultimo:'',dia:'',hora:'',ok:false});pinta(true);carrega()}});
$('wz').addEventListener('input',e=>{if(e.target.id==='nome')W.nome=e.target.value;if(e.target.id==='fone')W.fone=e.target.value;$('wErr').hidden=true});
$('wz').addEventListener('submit',async e=>{e.preventDefault();if(ocupado)return;
 if(e.target.id==='fU'){const v=$('ult').value;if(!v)return erra('Escolha a data ou toque em "Não lembro a data".','ult');if(v>hoje())return erra('Essa data ainda não chegou. Confira o dia.','ult');W.ultimo=v;return vai(W.i+1)}
 W.nome=W.nome.trim().replace(/\s+/g,' ');if(!W.nome)return erra('Escreva seu nome.','nome');if(!foneOk(W.fone))return erra('Escreva o WhatsApp com DDD, como 19 91234-5678.','fone');
 ocupado=true;$('envia').disabled=true;$('envia').textContent='Enviando…';
 try{await Dados.pedir({nome:W.nome,fone:fim(W.fone),sv:W.sv,estilo:W.estilo,hist:W.hist,ultimo:W.ultimo,dia:W.dia,hora:W.hora});W.ok=true;ocupado=false;pinta(true)}
 catch(x){ocupado=false;if(x.cod==='ocupado'||x.cod==='horario_invalido'){try{A=await Dados.agenda()}catch{}W.hora='';W.err=msgErro(x);vai(passos().indexOf(livres(W.dia).length?'hora':'dia'))}else{pinta();erra(msgErro(x))}}});
function regua(){const N=A?.prazo||20,d=+$('dias').value,r=N-d;olho($('pzEye'),d,N);$('diasOut').textContent=(d===0?'Fez hoje':nd(d))+': '+(r>0?'ainda dá manutenção por '+nd(r):r===0?'último dia para manutenção':'já é nova aplicação')}
$('dias').oninput=regua;olho($('heroEye'),0,20,1);
const vis=new Map(),vo=new IntersectionObserver(x=>{x.forEach(e=>vis.set(e.target,e.isIntersecting));$('fix').classList.toggle('off',[...vis.values()].includes(true))});[$('agendar'),$('onde'),...document.querySelectorAll('#site .btn.big')].forEach(e=>e!==$('fix')&&vo.observe(e));
pinta();carrega();
}
