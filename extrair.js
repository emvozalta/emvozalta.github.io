'use strict';
// Transforma o PDF em frases prontas para leitura, no próprio celular. Mesmas regras do extrair.py do PC.
(raiz=>{
const MAX=200,L='\\p{L}',NL='[^\\p{L}\\p{N}_]';
const P=Object.fromEntries(Object.entries({
pt:'de que não uma um para com por mais como mas foi ele ela seu sua ou quando muito nos já eu também só pelo pela até isso entre depois sem mesmo aos seus quem nas me esse eles você essa num nem suas meu às minha numa pelos havia seja será nós tenho lhe deles essas esses pelas este dele tu te vocês vos lhes meus minhas do da dos das em no na é são ao à está estava ser ter tinha fazer porque então ainda agora aqui ali todo toda todos era os as o a e se',
en:"the of and to in is you that it he was for on are with as his they be at one have this from had by but not what all were we when your can said there use an each which she do how their if will up other about out many then them these so some her would make like him into time has look two more my than been who its now did get i i'm don't it's",
es:'el los las y en que un una por con no para es al lo como más pero sus le ya este sí porque esta entre cuando muy sin sobre también me hasta hay donde quien desde todo nos durante todos uno les ni contra otros ese eso ante ellos esto mí antes algunos qué unos yo otro del la de su fue ser está tiene usted estoy nada mucho'
}).map(([k,v])=>[k,new Set(v.split(' '))]));
const U=Object.fromEntries(Object.entries(P).map(([k,v])=>[k,new Set([...v].filter(x=>!Object.entries(P).some(([j,o])=>j!==k&&o.has(x))))]));
const conta=(t,r)=>(t.match(r)||[]).length;
function pontos(t){t=t.toLowerCase();const ps=t.replace(/’/g,"'").match(/\p{L}+(?:'\p{L}+)?/gu)||[],r={};
  for(const k in P)r[k]=ps.reduce((n,p)=>n+P[k].has(p),0);r.pt+=2*conta(t,/[ãõ]|ç|lh|nh/g);r.es+=3*conta(t,/[ñ¿¡]/g);return[r,ps.length]}
const maior=o=>Object.keys(o).reduce((a,b)=>o[b]>o[a]?b:a);
function idioma(t,base){const[p,n]=pontos(t),m=maior(p);if(m===base||n<4)return base;
  const prova=new Set((t.toLowerCase().match(/\p{L}+/gu)||[]).filter(x=>U[m].has(x)));
  return prova.size>=2&&p[m]>=3&&p[m]/n>=.3&&p[m]>=2*p[base]+1?m:base}
const CLIT=new Set('se me te o a os as lo la los las lhe lhes nos vos no na nas'.split(' '));
const ABREV=new RegExp(`(?:(?:^|${NL})(?:sr|sra|srta|dr|dra|prof|profa|st|mr|mrs|ms|jr|vs|pág|p|cap|vol|n|av|art|arts|fig|figs|tab|eq|tel|qtd|págs|pp|obs|ed|gen|cel|sgt|ex)|(?:^|${NL})[a-z])\\.$`,'iu');
const FIM=/[.!?…:]["”’»)\]]*$/,PONTO=/[.!?…]["”’»)\]]*$/,COMECO=/^(?:["“‘«(\[–—-]*[A-ZÀ-Ý0-9]|[–—])/;
function juntar(ws){const r=[];for(const w of ws){const a=r[r.length-1];
  if(a&&/\p{L}-$/u.test(a.t)&&a.l!==w.l&&/^\p{Ll}/u.test(w.t)){const fica=CLIT.has(w.t.replace(new RegExp(NL,'gu'),''));a.t=(fica?a.t:a.t.slice(0,-1))+w.t;a.l=w.l}
  else r.push({...w})}return r}
function frases(ws){const r=[];let g=[];ws.forEach((w,i)=>{g.push(w);const p=ws[i+1]?.t;if(p===undefined||g.length>=45&&/[,;:]$/.test(w.t)||g.length>=70||PONTO.test(w.t)&&!ABREV.test(w.t)&&COMECO.test(p)){r.push(g);g=[]}});return r}
const mediana=a=>{a=Float64Array.from(a).sort();return a.length?a[a.length>>1]:0};

// Algumas fontes não dizem que letra é a ligadura "fi" ou "fl", e ela chega como um vazio no meio da palavra.
const ligar=t=>t.replace(/(\p{L}*)\0(\p{L}*)/gu,(m,a,b)=>a||b?a+(/^(?:or(?!d)|ex|ux|u[êei]|ig|agr|ash|autas?$|ech|anco|anel|amen|utu|oco|a[çc]|uor)/i.test(b)?'fl':'fi')+b:' ').replace(/[\0-\x1f]/g,' ');
// frase com palavras em versalete ("DEPOIS DE SABOREAR UMA DOR") é lida soletrando: volta para minúsculas
const semGrito=t=>{const n=conta(t,/\p{L}/gu),M=conta(t,/\p{Lu}/gu);if(n<12||M/n<.6)return t;t=t.toLowerCase();return t.replace(/\p{L}/u,c=>c.toUpperCase())};
// itens do pdf.js -> linhas com palavras
function linhasDaPagina(itens,pag,larg,alt,vista){let ls=[],at=null;
  for(const it of itens){if(!it.str||!it.transform)continue;const[a,b,c,d,e,f]=it.transform,[x,y]=vista(e,f),h=Math.hypot(c,d)||it.height||10,w=it.width;
    if(Math.abs(b)>Math.abs(a)*.5&&a<Math.abs(b))continue; // texto de lado: selo de margem
    const sobe=at&&(h<at.h*.8||at.h<h*.8)&&Math.abs(y-at.y)<Math.max(h,at.h)*.6&&x>=at.x1-2; // número de nota ou letra capitular pequena na mesma linha
    if(!at||!(Math.abs(y-at.y)<Math.min(h,at.h)*.4||sobe)||x<at.x1-h*1.5||x>at.x1+Math.max(60,h*6)||it.str.trim()&&x>at.x1+h*1.3&&at.t.trim()){const v=at;at={pag,y,h,x0:x,x1:x,t:'',fim:x};if(v&&Math.abs(y-v.y)<Math.min(h,v.h)*.4&&x>v.x1)at.cola=v;ls.push(at)}
    else if(x-at.x1>h*.18&&!/\s$/.test(at.t)&&!/^\s/.test(it.str))at.t+=' ';
    at.t+=it.str;if(it.str.trim()){if(h>at.h)at.h=h;at.x1=Math.max(at.x1,x+w)}}
  ls=arrumar(ls.filter(l=>l.t.trim()||l.cola),larg);
  return ls.map(l=>({...l,ws:ligar(l.t).replace(/\u00ad/g,'').normalize('NFC').split(/\s+/).filter(Boolean),y0:l.y-l.h*.8,y1:l.y+l.h*.25,larg,alt})).filter(l=>l.ws.length)}
// Vão largo na mesma linha: ou são duas colunas de texto intercaladas, ou uma tabela, ou só espaço.
function arrumar(ls,larg){
  const pares=ls.filter(l=>l.cola&&!l.cola.cola&&l.x1-l.x0>larg*.22&&l.cola.x1-l.cola.x0>larg*.22),meio=mediana(pares.map(l=>l.x0)),bons=pares.filter(l=>Math.abs(l.x0-meio)<8);
  if(bons.length>=5&&bons.length>=pares.length*.8){const r=[];let e=[],d=[];const solta=()=>{r.push(...e,...d);e=[];d=[]};
    for(const l of ls){delete l.cola;if(l.x0>=meio-8)d.push(l);else if(l.x1<=meio)e.push(l);else{solta();r.push(l)}}solta();return r}
  const filas=[];for(const l of ls){const f=filas[filas.length-1];if(l.cola&&f&&f[f.length-1]===l.cola)f.push(l);else filas.push([l])}
  const vaos=f=>f.slice(1).map((l,i)=>[f[i].x1,l.x0]),casa=(a,b)=>!!a&&!!b&&vaos(a).some(p=>vaos(b).some(q=>Math.abs(p[0]-q[0])<4||Math.abs(p[1]-q[1])<4)),r=[];
  filas.forEach((f,i)=>{const tab=casa(f,filas[i-1])||casa(f,filas[i+1]);let at=null;
    for(const l of f){if(at&&(tab||l.x0<=at.x1+Math.max(60,l.h*6))){at.t=at.t.trimEnd();at.t+=(tab&&/[\p{L}\p{N})%.]$/u.test(at.t)?', ':' ')+l.t;at.x1=l.x1;at.h=Math.max(at.h,l.h)}else r.push(at=l);at.tabela=tab}
    for(const l of f)delete l.cola});
  return r}
const ITEM=/^(?:[•●▪■◦‣∙·*]|[-–]$|\d{1,2}[.)]$|[a-z]\)$)/;
function blocos(ls){const gaps=[];ls.forEach((l,i)=>{const a=ls[i-1];if(a&&a.pag===l.pag&&l.y>a.y)gaps.push((l.y-a.y)/Math.max(l.h,a.h))});
  const normal=Math.min(mediana(gaps)||1.3,2.2);let b=0;ls.forEach((l,i)=>{const a=ls[i-1];if(a&&(a.pag!==l.pag||l.y<=a.y-2||(l.y-a.y)/Math.max(l.h,a.h)>normal*1.3))b++;l.bloco=b})}

function montar(linhas,paginas,capitulos,titulo,nome){
  if(!linhas.length)throw Error('Este PDF é só imagem (escaneado): não há texto para ler.');
  const chave=l=>l.ws.join(' ').toLowerCase().replace(/\d+/g,'#'),margem=l=>l.y1<l.alt*.09||l.y0>l.alt*.91,rep={};
  for(const l of linhas)if(margem(l))rep[chave(l)]=(rep[chave(l)]||0)+1;
  linhas=linhas.filter(l=>!(margem(l)&&(rep[chave(l)]>=4||new RegExp(`^(?:${NL}|#)*$`,'u').test(chave(l)))));
  if(!linhas.length)throw Error('Não encontrei texto legível neste PDF.');
  blocos(linhas);const altura=mediana(linhas.flatMap(l=>l.ws.map(()=>l.h))),dir={},esq={};
  for(const l of linhas){dir[l.bloco]=Math.max(dir[l.bloco]||0,l.x1)}
  const pars=[];let ant=null,nl=0;
  for(const l of linhas){const tit=l.h>altura*1.25;let novo=true;
    if(ant&&tit===ant.tit){const fechou=FIM.test(ant.ws[ant.ws.length-1]);
      if(tit)novo=ant.pag!==l.pag;
      else if(l.tabela||ant.tabela||/^[•●▪■◦‣∙]/.test(l.ws[0])||ITEM.test(l.ws[0])&&(fechou||ant.x1<dir[ant.bloco]-.08*l.larg))novo=true;
      else if(ant.bloco===l.bloco)novo=fechou&&(ant.x1<dir[ant.bloco]-.08*l.larg||l.x0>ant.x0+8);
      else novo=fechou||!/^[a-zà-ÿ(“"]/.test(l.ws[0])&&l.pag===ant.pag}
    l.tit=tit;if(novo)pars.push({tit,ws:[]});nl++;for(const t of l.ws)pars[pars.length-1].ws.push({t,p:l.pag,l:nl});ant=l}
  const[tot]=pontos(pars.map(p=>p.ws.map(w=>w.t).join(' ')).join(' ').slice(0,200000)),base=maior(tot),fs=[],trechos=[];
  for(const p of pars){let at=null;for(const g of frases(juntar(p.ws))){const t=g.map(w=>w.t).join(' ');if(!/[\p{L}\p{N}]/u.test(t))continue;
      const f={t,l:idioma(t,base),c:[[g[0].p]]},i=fs.push(f)-1;
      if(at&&at.l===f.l&&at.n+t.length<MAX){at.f.push(i);at.n+=t.length+1}else trechos.push(at={f:[i],l:f.l,n:t.length,tit:p.tit,fim:false})}
    if(at)at.fim=true}
  if(!trechos.length)throw Error('Não encontrei texto legível neste PDF.');
  for(const t of trechos)delete t.n;
  return{versao:1,titulo,idioma:base,paginas,frases:fs,trechos,capitulos,nome:titulo.trim()||nome.replace(/\.pdf$/i,'')}}

/** doc: documento já aberto pelo pdf.js */
async function extrair(doc,nome,andou){
  let ls=[],pgs=[];
  for(let n=1;n<=doc.numPages;n++){const p=await doc.getPage(n),v=p.getViewport({scale:1}),c=await p.getTextContent({disableNormalization:false});
    pgs.push([Math.round(v.width),Math.round(v.height)]);ls.push(...linhasDaPagina(c.items,n-1,v.width,v.height,(x,y)=>v.convertToViewportPoint(x,y)));p.cleanup();andou?.(n,doc.numPages)}
  const caps=[];async function anda(o){for(const x of o||[]){try{let d=x.dest;if(typeof d==='string')d=await doc.getDestination(d);if(d?.[0]!=null)caps.push({titulo:x.title.trim(),pag:typeof d[0]==='object'?await doc.getPageIndex(d[0]):d[0]})}catch{}await anda(x.items)}}
  await anda(await doc.getOutline().catch(()=>null));
  const m=await doc.getMetadata().catch(()=>null);return montar(ls,pgs,caps,String(m?.info?.Title||''),nome)}
raiz.Extrair={extrair,montar,idioma}})(typeof window==='undefined'?globalThis:window);
