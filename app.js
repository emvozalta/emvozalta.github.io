'use strict';
(()=>{
const $=i=>document.getElementById(i),N=window.Nativo;
const guarda=(k,v)=>localStorage.setItem(k,v),pega=(k,d)=>localStorage.getItem(k)??d;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const icone=n=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),u=document.createElementNS(s.namespaceURI,'use');u.setAttribute('href','#i-'+n);s.append(u);return s};
let E={},livros=[],L=null,id=null,caps=[],capAberto=-1,letras=[],rolou=0,ultimaFrase=-1,tela='',folhaTipo='';

// ---------- tema e letra
const sistemaEscuro=matchMedia('(prefers-color-scheme:dark)');
function tema(){const t=pega('tema','auto'),e=t==='escuro'||t==='auto'&&sistemaEscuro.matches;document.documentElement.classList.toggle('escuro',e);
  document.documentElement.style.setProperty('--letra',pega('letra','19')+'px');N.barras(e,tela!=='leitor')}
sistemaEscuro.onchange=tema;
function mostrar(t){tela=t;for(const x of['estante','leitor'])$(x).hidden=x!==t;tema()}
let tRecado;function recado(t){$('recado').textContent=t;$('recado').hidden=!t;clearTimeout(tRecado);tRecado=setTimeout(()=>$('recado').hidden=true,5000)}

// ---------- tempo
const duracao=s=>{const m=Math.round(s/60);return m<1?'menos de 1 min':m<60?m+' min':Math.floor(m/60)+' h'+(m%60?' '+m%60+' min':'')};
const falta=(de,ate)=>(letras[ate]-letras[de])/16.5/(E.vel||1);

// ---------- estante
function estante(){mostrar('estante');fechar();
  const a=livros.find(l=>l.id===E.id)||[...livros].sort((x,y)=>y.posEm-x.posEm)[0];
  $('atual').classList.toggle('vazio',!a);$('capa').hidden=$('continuar').hidden=!a;
  if(a){$('capa').firstChild.src=a.capa;$('titulo').textContent=a.nome;$('onde').textContent=resumo(a);
    $('continuar').textContent=a.pos?'Continuar':'Começar a ouvir';$('continuar').onclick=()=>abrir(a.id,true);$('capa').onclick=()=>abrir(a.id)}
  else{$('titulo').textContent='Sua estante está vazia';$('onde').textContent='Escolha um PDF e ele vira um livro para ouvir. O arquivo não sai do seu aparelho.'}
  const o=livros.filter(l=>l!==a);$('outros').hidden=!o.length;
  $('livros').replaceChildren(...o.map(l=>{const li=el('li'),b=el('button'),i=new Image;i.src=l.capa;i.alt='';
    b.append(i,el('b','',l.nome),el('small','',l.pos?pct(l):l.paginas+' p.'));b.onclick=()=>abrir(l.id);li.append(b);return li}))}
const pct=l=>Math.max(1,Math.round(100*(l.pos+1)/l.trechos))+'%';
const resumo=l=>l.pos?`${pct(l)} ouvido de ${l.paginas} páginas`:`${l.paginas} páginas`;

// ---------- livro
async function abrir(i,tocar){
  if(id!==i||!L){try{L=await N.texto(i)}catch{L=null;recado('Não consegui abrir este livro.');return}
    id=i;capAberto=-1;letras=[0];for(const t of L.trechos)letras.push(letras.at(-1)+t.f.reduce((a,k)=>a+L.frases[k].t.length,0));caps=capitulos()}
  mostrar('leitor');
  const l=livros.find(x=>x.id===i),t=E.id===i?E.trecho:Math.min(l?.pos||0,L.trechos.length-1);
  ultimaFrase=-1;rolou=0;marcar(t,E.id===i?E.frase:0,true);
  if(tocar&&!(E.id===i&&E.tocando))N.tocar(id,t,0);else N.adiantar(i,t)}
function capitulos(){const pag=k=>L.frases[L.trechos[k].f[0]].c[0][0],n=L.trechos.length,r=[];
  let ini=L.capitulos.map(c=>[c.titulo,c.pag]);
  if(!ini.length)for(let p=0;p<L.paginas.length;p+=20)ini.push([`Páginas ${p+1} a ${Math.min(p+20,L.paginas.length)}`,p]);
  let k=0;for(const[t,p]of ini){while(k<n&&pag(k)<p)k++;if(k<n&&(!r.length||r.at(-1).de<k))r.push({t,de:k})}
  if(!r.length||r[0].de>0)r.unshift({t:'Início',de:0});r.forEach((c,i)=>c.ate=r[i+1]?.de??n);return r}
const capDe=t=>caps.findIndex(c=>t>=c.de&&t<c.ate);
function desenhar(c){capAberto=c;const f=document.createDocumentFragment();let p=null;
  for(let k=caps[c].de;k<caps[c].ate;k++){const t=L.trechos[k];if(!p)p=el(t.tit?'h2':'p');
    t.f.forEach((n,j)=>{const s=el('span','',L.frases[n].t);s.dataset.k=k;s.dataset.j=j;p.append(s,' ')});
    if(t.fim){f.append(p);p=null}}
  if(p)f.append(p);$('texto').replaceChildren(f);$('texto').scrollTop=0}
function marcar(k,j,forcar){if(!L)return;const c=capDe(k);if(c<0)return;if(c!==capAberto)desenhar(c);
  const chave=k*100+j;if(chave!==ultimaFrase||forcar){ultimaFrase=chave;$('texto').querySelector('.lendo')?.classList.remove('lendo');
    const s=$('texto').querySelector(`[data-k="${k}"][data-j="${j}"]`);s?.classList.add('lendo');if(s&&(forcar||Date.now()-rolou>6000))levar(s,forcar)}
  $('cap').firstChild.textContent=caps[c].t;$('trilho').firstChild.style.width=100*(letras[k]-letras[caps[c].de])/(letras[caps[c].ate]-letras[caps[c].de]||1)+'%';rodape(k,c)}
function levar(s,ja){const r=s.getBoundingClientRect(),b=$('texto').getBoundingClientRect();$('achar').hidden=true;
  if(!ja&&r.top>b.top+30&&r.bottom<b.top+b.height*.62)return;$('texto').scrollTo({top:$('texto').scrollTop+r.top-b.top-b.height*.26,behavior:ja?'auto':'smooth'})}
function rodape(k,c){$('resta').textContent=E.id===id&&E.esperando?'Preparando a voz…':`Faltam ${duracao(falta(k,caps[c].ate))} neste capítulo`}
for(const v of['touchmove','wheel'])$('texto').addEventListener(v,()=>{rolou=Date.now()},{passive:true});
$('texto').addEventListener('scroll',()=>{if(Date.now()-rolou>1500)return;const s=$('texto').querySelector('.lendo'),b=$('texto').getBoundingClientRect(),r=s?.getBoundingClientRect();
  $('achar').hidden=!!r&&r.bottom>b.top&&r.top<b.bottom},{passive:true});
$('achar').onclick=()=>{rolou=0;const[k,j]=agora();marcar(k,j,true)};
const agora=()=>E.id===id?[E.trecho,E.frase]:[Math.floor(ultimaFrase/100),ultimaFrase%100];
$('texto').onclick=e=>{const d=e.target.dataset;if(d.k!==undefined){rolou=0;N.tocar(id,+d.k,+d.j)}};
$('toca').onclick=()=>{if(E.id===id&&(E.tocando||E.esperando))N.pausar();else{const[k,j]=agora();N.tocar(id,k,j)}};
function pular(d){let[k,j]=agora();j+=d;if(j<0){if(--k<0)return;j=L.trechos[k].f.length-1}else if(j>=L.trechos[k].f.length){if(++k>=L.trechos.length)return;j=0}rolou=0;N.tocar(id,k,j)}
$('ant').onclick=()=>pular(-1);$('prox').onclick=()=>pular(1);
$('volta').onclick=()=>{livros=JSON.parse(N.livros());estante()};

// ---------- folhas
function folha(tipo,titulo,...c){folhaTipo=tipo;$('ftitulo').textContent=titulo;$('fcorpo').replaceChildren(...c);if($('folha').hidden)$('folha').scrollTop=0;$('folha').hidden=$('veu').hidden=false}
function fechar(){folhaTipo='';$('folha').hidden=$('veu').hidden=true}
$('veu').onclick=fechar;
function grade(cls,ops,atual,fn){const g=el('div','grade '+cls);for(const[v,t]of ops){const b=el('button','',t);b.setAttribute('aria-pressed',String(v)===String(atual));b.onclick=()=>fn(v);g.append(b)}return g}
function verCaps(){const at=capDe(agora()[0]);folha('caps','Capítulos',...caps.map((c,i)=>{const d=el('div','linha'+(i===at?' atual':'')),b=el('button');
    b.append(el('b','',c.t),el('small','',duracao(falta(c.de,c.ate))));b.onclick=()=>{fechar();rolou=0;N.tocar(id,c.de,0)};d.append(b);return d}))}
$('cap').onclick=()=>{verCaps();$('fcorpo').querySelector('.atual')?.scrollIntoView({block:'center'})};
function verAjustes(){const corpo=[el('h3','','Tamanho da letra'),grade('cinco',[[16,'A'],[19,'A'],[22,'A'],[26,'A'],[31,'A']],pega('letra','19'),v=>{guarda('letra',v);tema();verAjustes()}),
    el('h3','','Tema'),grade('tres',[['auto','Automático'],['claro','Claro'],['escuro','Escuro']],pega('tema','auto'),v=>{guarda('tema',v);tema();verAjustes()})];
  [...corpo[1].children].forEach((b,i)=>b.style.cssText=`font:600 ${15+i*4}px Literata`);
  if(tela==='leitor'){const s=el('button','solto','Tirar este livro daqui');s.onclick=()=>{if(confirm('Tirar este livro da estante? O PDF original continua onde está.')){const i=id;L=null;id=null;N.apagarLivro(i);livros=livros.filter(l=>l.id!==i);estante()}};corpo.push(s)}
  if(E.ritmo)corpo.push(el('p','nota',`Neste aparelho, 1 minuto de trabalho prepara ${String(E.ritmo).replace('.',',')} min de fala.`));
  corpo.push(el('p','nota','No iPhone, toque em Compartilhar e em "Adicionar à Tela de Início". Sem isso, o Safari pode apagar os livros depois de alguns dias sem uso.'));
  corpo.push(el('p','nota','Voz criada com o OmniVoice (CC BY-NC 4.0) e o Piper. Uso não comercial.'));
  folha('ajustes','Ajustes',...corpo)}
$('aa').onclick=$('conf').onclick=verAjustes;
$('vel').onclick=()=>folha('vel','Velocidade',grade('',[.8,.9,1,1.1,1.2,1.35,1.5,1.75].map(v=>[v,num(v)]),E.vel,v=>{N.velocidade(v);fechar()}));
const num=v=>String(v).replace('.',',')+'×';
$('dormir').onclick=()=>folha('dormir','Desligar sozinho',...[[15,'Em 15 minutos'],[30,'Em 30 minutos'],[45,'Em 45 minutos'],[60,'Em 1 hora'],[-1,'No fim deste capítulo'],[0,'Não desligar']].map(([m,t])=>{
  const d=el('div','linha'),b=el('button','',t);b.onclick=()=>{N.dormir(m,m===-1?caps[capDe(agora()[0])].ate:0);fechar()};d.append(b);return d}));

// ---------- PDF novo
let preparando=false;
const botaoNovo=t=>{$('novo').lastElementChild.textContent=t||'Adicionar PDF';$('novo').disabled=!!t};
$('novo').onclick=()=>N.escolherPdf();
async function preparar(i,nome){if(preparando)return;preparando=true;N.acordada(true);let doc;
  try{const lib=await import('./pdfjs/pdf.min.mjs');globalThis.pdfjsWorker=await import('./pdfjs/pdf.worker.min.mjs');
    const dadosPdf=N.pdf(i);if(!dadosPdf)throw Error('Não consegui abrir este PDF.');
    const tarefa=lib.getDocument({data:dadosPdf,cMapUrl:'pdfjs/cmaps/',cMapPacked:true,standardFontDataUrl:'pdfjs/standard_fonts/',isEvalSupported:false});
    tarefa.onPassword=()=>{tarefa.destroy();throw Error('Este PDF tem senha.')};
    doc=await tarefa.promise;
    const capa=await fazerCapa(doc).catch(()=>'');
    const d=await Extrair.extrair(doc,nome,(n,t)=>botaoNovo(`Lendo página ${n} de ${t}`));
    N.guardarLivro(i,JSON.stringify(d),capa,d.paginas.length,d.trechos.length,d.nome)}
  catch(e){N.guardarLivro(i,null,'',0,0,'');recado(/^(Este PDF|Não)/.test(e?.message)?e.message:e?.name==='PasswordException'?'Este PDF tem senha.':'Não consegui ler este PDF. O arquivo pode estar com defeito.')}
  finally{doc?.destroy();preparando=false;N.acordada(false)}}
async function fazerCapa(doc){const p=await doc.getPage(1),v0=p.getViewport({scale:1}),v=p.getViewport({scale:600/v0.width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;
  await p.render({canvasContext:c.getContext('2d'),viewport:v}).promise;p.cleanup();return c.toDataURL('image/jpeg',.85).split(',')[1]}

// ---------- avisos da parte nativa
window.receber=m=>{
  if(m.tipo==='estado'){E=m.e;
    if(!tela){livros=JSON.parse(N.livros());estante()}
    if(tela==='leitor'){const meu=E.id===id,on=meu&&(E.tocando||E.esperando);$('toca').querySelector('use').setAttribute('href',on?'#i-pausa':'#i-toca');$('toca').setAttribute('aria-label',on?'Pausar':'Ouvir');$('toca').classList.toggle('espera',!!(meu&&E.esperando));
      if(meu)marcar(E.trecho,E.frase);else rodape(agora()[0],capDe(agora()[0]))}
    $('vel').textContent=num(E.vel);$('dormir').lastChild.textContent=E.dormir>0?Math.ceil(E.dormir/60000)+' min':E.dormir<0?'fim':'';
  }else if(m.tipo==='livros'){livros=JSON.parse(N.livros());if(tela==='estante')estante()}
  else if(m.tipo==='voz'){const v=$('voz');v.hidden=m.pct===2;v.disabled=m.pct>=0;v.textContent=m.pct<0?'A voz não baixou. Tentar de novo':m.pct<1?`Baixando a voz, só na primeira vez: ${Math.round(m.pct*100)}%`:'Abrindo a voz…'}
  else if(m.tipo==='recado')recado(m.t);
  else if(m.tipo==='margens'){document.documentElement.style.setProperty('--topo',m.topo+'px');document.documentElement.style.setProperty('--base',m.base+'px')}
  else if(m.tipo==='adicionando')botaoNovo(m.sim?'Abrindo o PDF…':'');
  else if(m.tipo==='pdf')preparar(m.id,m.nome);
  else if(m.tipo==='abrir'){livros=JSON.parse(N.livros());abrir(m.id)}};
$('voz').onclick=()=>N.tentarVoz();
window.voltar=()=>{if(folhaTipo){fechar();return true}if(tela==='leitor'){$('volta').click();return true}return false};
N.pronto()})();
