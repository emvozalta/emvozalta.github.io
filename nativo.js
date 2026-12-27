'use strict';
// Faz no navegador o que a parte nativa faz no app: guarda os livros, prepara a voz adiante e toca.
(()=>{
const TAXA=22050,ADIANTE=25*60,BLOCO=150; // segundos: folga preparada e tamanho de cada pedaço tocado
const VOZ='voz-2',ARQ='livros-1',avisar=m=>window.receber?.(m),recado=t=>avisar({tipo:'recado',t});
const pega=(k,d)=>{try{return localStorage.getItem(k)??d}catch{return d}},guarda=(k,v)=>{try{localStorage.setItem(k,v)}catch{}};
const mem=new Map();let livros=[],L=null,id='',trecho=0,frase=0,tocando=false,esperando=false,vel=+pega('vel',1),ficha=0;
let dormirEm=0,dormirNoTrecho=-1,ritmo=0,falha='';

// ---------- arquivos do aparelho
caches.delete('voz-1').catch(()=>{}); // a voz antiga não serve mais e ocupa 80 MB
const caixa=caches.open(ARQ).catch(()=>null),end=n=>new URL('guardado/'+n,location.href).href;
async function por(n,v){mem.set(n,v);const c=await caixa;if(c)await c.put(end(n),new Response(v))}
async function tirar(n){if(mem.has(n))return mem.get(n);const r=await(await caixa)?.match(end(n));return r?r.text():null}
async function apagar(n){mem.delete(n);await(await caixa)?.delete(end(n))}
const salvarLista=()=>por('lista',JSON.stringify(livros));
const inicio=(async()=>{try{livros=JSON.parse(await tirar('lista')||'[]')}catch{livros=[]}
  id=pega('livro','');if(!livros.some(l=>l.id===id))id='';if(id){try{L=JSON.parse(await tirar(id));trecho=Math.min(+pega('pos:'+id,0),L.trechos.length-1)}catch{id='';L=null}}})();

// ---------- voz
let worker,vozPronta=false,abrindo;
async function baixar(u,andou,tam){const c=await caches.open(VOZ).catch(()=>null),g=await c?.match(u);if(g){const b=await g.arrayBuffer();if(tam?b.byteLength===tam:b.byteLength){andou?.(b.byteLength);return b}}
  const r=await fetch(u);if(!r.ok)throw Error('rede');const ps=[];let n=0;
  if(r.body){const l=r.body.getReader();for(;;){const{done,value}=await l.read();if(done)break;ps.push(value);n+=value.length;andou?.(value.length)}}else ps.push(new Uint8Array(await r.arrayBuffer()));
  const b=new Blob(ps);ps.length=0;if(tam&&b.size!==tam)throw Error('rede');try{await c?.put(u,new Response(b))}catch{/* sem espaço: usa só desta vez */}return b.arrayBuffer()}
function voz(){return abrindo??=(async()=>{falha='';let ult=0;avisar({tipo:'voz',pct:0});
  const nomes=['pt_dict','en_dict','pt-BR','phondata','phonindex','phontab','intonations'],dados={};
  await Promise.all(nomes.map(async n=>{dados[n]=new Uint8Array(await baixar('motor/esp/'+n))}));
  const tokens=new TextDecoder().decode(await baixar('motor/tokens.txt')),modelo=new Uint8Array(63516185);
  let foi=0;const andou=n=>{foi+=n;const p=Math.min(.99,foi/modelo.length);if(p-ult>.01){ult=p;avisar({tipo:'voz',pct:p})}};
  await Promise.all([16000000, 16000000, 16000000, 15516185].map(async(t,i)=>modelo.set(new Uint8Array(await baixar(`motor/voz2.${i}.bin`,andou,t)),i*16000000))); // em partes: se a rede cair, o que já veio fica guardado
  avisar({tipo:'voz',pct:1});worker=new Worker('motor/voz.js',{type:'module'});
  await new Promise((ok,nao)=>{worker.onmessage=e=>{const m=e.data;if(m.tipo==='pronta'){vozPronta=true;ok()}else if(m.tipo==='falhou')nao(Error(m.t));else chegou(m)};worker.onerror=e=>{e.preventDefault?.();quebrou(e.message);nao(Error(e.message))};
    worker.postMessage({tipo:'abrir',modelo,dados,tokens},[modelo.buffer,...Object.values(dados).map(d=>d.buffer)])});
  avisar({tipo:'voz',pct:2});pedir()})().catch(e=>{abrindo=null;worker?.terminate();worker=null;vozPronta=false;falha=e.message||'?';avisar({tipo:'voz',pct:-1});if(esperando){pausar();recado(navigator.onLine===false||falha==='rede'?'Sem internet para baixar a voz. Isso só é preciso na primeira vez.':'A voz não abriu. Toque para tentar de novo.')}})}
function quebrou(){if(!vozPronta)return;vozPronta=false;worker?.terminate();worker=null;abrindo=null;voz()}

const sons=new Map();let chave=0,pedidos='',erros=new Map(); // trecho -> {som,tempos}
const cauda=n=>{const t=L.trechos[n];return(t.tit?.7:t.fim?.38:.12)};
function pedir(){if(!vozPronta||!L)return;const itens=[];let s=0;
  for(const n of sons.keys())if(n<trecho-3||n>trecho+600)sons.delete(n);
  for(let n=trecho;n<L.trechos.length&&s<ADIANTE&&itens.length<200;n++){const p=sons.get(n);if(p){s+=p.som.length/TAXA;continue}
    const f=L.trechos[n].f.map(k=>L.frases[k].t);s+=f.join(' ').length/15;itens.push({chave,n,frases:f})}
  worker.postMessage({tipo:'fila',itens})}
function chegou(m){if(m.chave!==chave)return;
  if(m.tipo==='erro'){const q=(erros.get(m.n)||0)+1;erros.set(m.n,q);if(q<2){pedir();return}m={n:m.n,som:new Int16Array(TAXA/2),tempos:L.trechos[m.n].f.map(()=>0),ms:0}} // um trecho impossível não para o livro
  sons.set(m.n,{som:m.som,tempos:m.tempos});if(m.ms>0&&m.som.length>TAXA){const r=m.som.length/TAXA/(m.ms/1000);ritmo=ritmo?ritmo*.8+r*.2:r}
  if(esperando&&m.n===trecho)comecar()}

// ---------- som: um só <audio>, que o iPhone deixa seguir com a tela apagada
const som=new Audio();som.preload='auto';som.setAttribute('playsinline','');som.preservesPitch=som.webkitPreservesPitch=true;
function wav(ps,n){const h=new DataView(new ArrayBuffer(44)),w=(o,s)=>[...s].forEach((c,i)=>h.setUint8(o+i,c.charCodeAt()));
  w(0,'RIFF');h.setUint32(4,36+n*2,true);w(8,'WAVEfmt ');h.setUint32(16,16,true);h.setUint16(20,1,true);h.setUint16(22,1,true);h.setUint32(24,TAXA,true);h.setUint32(28,TAXA*2,true);h.setUint16(32,2,true);h.setUint16(34,16,true);w(36,'data');h.setUint32(40,n*2,true);
  return URL.createObjectURL(new Blob([h,...ps],{type:'audio/wav'}))}
const silencio=wav([new Int16Array(TAXA)],TAXA);let bloco=null,url='',trocando=0;
function por_no_ar(u,laco){trocando++;const t=trocando;som.loop=laco;som.src=u;som.defaultPlaybackRate=som.playbackRate=laco?1:vel;
  if(url&&url!==u)URL.revokeObjectURL(url);url=u===silencio?'':u;
  return som.play().then(()=>{if(t===trocando)trocando=0},e=>{if(t!==trocando)return;trocando=0;if(e.name!=='AbortError'){pausar();recado('O iPhone não liberou o som. Toque de novo.')}})}
/** Junta os trechos já prontos, a partir de onde a leitura está, num áudio só. */
function montar(){const ps=[],marcas=[];let n=0;
  for(let k=trecho;k<L.trechos.length&&sons.has(k)&&(n<BLOCO*TAXA)&&!(k>trecho&&k===dormirNoTrecho);k++){const s=sons.get(k),j0=k===trecho?Math.min(frase,s.tempos.length-1):0,de=Math.round(s.tempos[j0]*TAXA);
    for(let j=j0;j<s.tempos.length;j++)marcas.push([(n-de)/TAXA+s.tempos[j],k,j]);
    const c=new Int16Array(cauda(k)*TAXA|0);ps.push(s.som.subarray(de),c);n+=s.som.length-de+c.length}
  return{ps,n,marcas,fim:marcas.at(-1)[1]}}
function comecar(){const b=montar();bloco=b;esperando=false;tocando=true;por_no_ar(wav(b.ps,b.n),false);b.ps=null;estado();pedir()}
function tocarDe(n,j){ficha++;trecho=Math.max(0,Math.min(n,L.trechos.length-1));frase=j;anotar();
  if(sons.has(trecho))return comecar();
  tocando=false;esperando=true;bloco=null;if(url||som.paused||!som.loop)por_no_ar(silencio,true);estado();voz();pedir()} // o silêncio segura o som ligado enquanto a voz não chega
som.onended=()=>{if(!bloco||!tocando)return;const n=bloco.fim+1;
  if(n>=L.trechos.length){pausar();return}
  trecho=n;frase=0;if(n===dormirNoTrecho){dormirNoTrecho=-1;anotar();pausar();return}tocarDe(n,0)};
som.ontimeupdate=()=>{if(dormirEm&&Date.now()>=dormirEm){dormirEm=0;pausar();return}if(!tocando||!bloco||trocando)return;
  const s=som.currentTime+.05;let k=0;while(k+1<bloco.marcas.length&&bloco.marcas[k+1][0]<=s)k++;const[,n,j]=bloco.marcas[k];
  if(n!==trecho||j!==frase){const novo=n!==trecho;trecho=n;frase=j;if(novo){anotar();pedir()}estado()}};
som.onpause=()=>{if(!trocando&&!som.ended&&(tocando||esperando))parar()}; // ligação, fone desconectado ou outro app
som.onerror=()=>{if(tocando&&url){sons.delete(trecho);tocarDe(trecho,frase)}};
function parar(){ficha++;tocando=esperando=false;bloco=null;anotar();estado()}
function pausar(){parar();som.pause()}
function anotar(){if(!id)return;guarda('pos:'+id,trecho);guarda('em:'+id,Date.now());guarda('livro',id)}

function pular(d){if(!L)return;let n=trecho,j=frase+d;if(j<0){if(--n<0)return;j=L.trechos[n].f.length-1}else if(j>=L.trechos[n].f.length){if(++n>=L.trechos.length)return;j=0}tocarDe(n,j)}
const continuar=()=>{if(L&&!tocando&&!esperando)tocarDe(trecho,frase)};
const MS=navigator.mediaSession;if(MS)for(const[a,f]of[['play',continuar],['pause',pausar],['previoustrack',()=>pular(-1)],['nexttrack',()=>pular(1)]])try{MS.setActionHandler(a,f)}catch{}
let meta='';function sistema(){if(!MS)return;MS.playbackState=tocando||esperando?'playing':'paused';const l=livros.find(x=>x.id===id);if(!l||meta===id)return;meta=id;
  try{MS.metadata=new MediaMetadata({title:l.nome,artist:'Em Voz Alta',artwork:l.capa?[{src:l.capa,type:'image/jpeg'}]:[]})}catch{}}
function estado(){avisar({tipo:'estado',e:{id,trecho,frase,tocando,esperando,ritmo:Math.round(ritmo*10)/10,vel,dormir:dormirNoTrecho>=0?-1:dormirEm?Math.max(1,dormirEm-Date.now()):0}});sistema()}
setInterval(()=>{if(dormirEm)estado()},30000);

// ---------- PDF novo
const campo=document.createElement('input');campo.type='file';campo.accept='application/pdf,.pdf';campo.hidden=true;document.body.append(campo);
const pdfs=new Map();
campo.onchange=()=>{const f=campo.files[0];campo.value='';if(f)receberPdf(f)};
async function receberPdf(f){if(f.size>150<<20)return recado('Este PDF passa de 150 MB.');avisar({tipo:'adicionando',sim:true});
  try{const b=await f.arrayBuffer(),h=new Uint8Array(await crypto.subtle.digest('SHA-256',b)),i=[...h.slice(0,8)].map(x=>x.toString(16).padStart(2,'0')).join('');
    if(livros.some(l=>l.id===i)){avisar({tipo:'adicionando',sim:false});return avisar({tipo:'abrir',id:i})}
    pdfs.set(i,b);avisar({tipo:'pdf',id:i,nome:f.name})}
  catch{avisar({tipo:'adicionando',sim:false});recado('Não consegui abrir este PDF. Tente de novo.')}}
addEventListener('dragover',e=>e.preventDefault());addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer?.files[0];if(f)receberPdf(f)});

let trava;
window.Nativo={
  async pronto(){await inicio;estado();voz()},
  livros:()=>JSON.stringify(livros.map(l=>({...l,pos:+pega('pos:'+l.id,0),posEm:+pega('em:'+l.id,0)}))),
  texto:async i=>JSON.parse(await tirar(i)),
  pdf:i=>{const b=pdfs.get(i);pdfs.delete(i);return b},
  async tocar(i,n,j){if(i!==id||!L){por_no_ar(silencio,true);esperando=false;tocando=false;bloco=null;let l;try{l=JSON.parse(await tirar(i))}catch{}if(!l){som.pause();return recado('Não consegui abrir este livro.')}
      L=l;id=i;meta='';chave++;sons.clear();erros.clear()}
    if(dormirNoTrecho>=0&&n>=dormirNoTrecho)dormirNoTrecho=-1;tocarDe(n,j)},
  /** Livro aberto na tela: já vai preparando a voz, para o play sair na hora. */
  async adiantar(i,n){if(tocando||esperando||i===id&&L)return;let l;try{l=JSON.parse(await tirar(i))}catch{}if(!l||tocando||esperando)return;L=l;id=i;meta='';chave++;sons.clear();erros.clear();trecho=n;frase=0;estado();pedir()},
  pausar,
  velocidade(v){vel=v;guarda('vel',v);if(tocando)som.playbackRate=v;som.defaultPlaybackRate=v;estado()},
  dormir(m,n){dormirEm=m>0?Date.now()+m*60000:0;dormirNoTrecho=m<0?n:-1;
    if(dormirNoTrecho>=0&&tocando&&bloco.fim>=dormirNoTrecho)tocarDe(trecho,frase);else estado()}, // refaz o áudio para terminar no lugar certo
  apagarLivro(i){if(i===id){pausar();id='';L=null;sons.clear();chave++;try{localStorage.removeItem('livro')}catch{}}livros=livros.filter(l=>l.id!==i);try{localStorage.removeItem('pos:'+i);localStorage.removeItem('em:'+i)}catch{}apagar(i);salvarLista();estado()},
  async guardarLivro(i,texto,capa,paginas,trechos,nome){
    try{if(texto){await por(i,texto);livros.push({id:i,nome,paginas,trechos,capa:capa?'data:image/jpeg;base64,'+capa:''});await salvarLista();mem.delete(i);if(!await caixa)mem.set(i,texto);guarda('em:'+i,Date.now());navigator.storage?.persist?.().catch(()=>{});avisar({tipo:'abrir',id:i})}}
    catch{livros=livros.filter(l=>l.id!==i);recado('Não consegui guardar o livro. Veja se há espaço no celular.')}
    finally{avisar({tipo:'adicionando',sim:false})}},
  async acordada(s){try{if(s)trava=await navigator.wakeLock?.request('screen');else{trava?.release();trava=null}}catch{}},
  escolherPdf:()=>campo.click(),
  barras(escuro,colorida){document.querySelector('meta[name=theme-color]').content=colorida?(escuro?'#212429':'#ffe04a'):(escuro?'#131416':'#ffffff')},
  tentarVoz:()=>voz(),
  _:{som,sons,get bloco(){return bloco},get ritmo(){return ritmo},voz:()=>vozPronta}};
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
