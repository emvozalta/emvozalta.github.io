// O Narrador, rodando num worker: recebe frases, devolve som. Nada sai do aparelho.
import * as ort from'./ort.wasm.min.mjs';import{preparar,pedacos}from'./fala.js';import{fonemas}from'./fonemas.js';
const TAXA=22050,PAUSA=TAXA/5|0,MAX=150;let sessao,esp,ids;
const fila=[];let ocupado=false;
onmessage=e=>{const m=e.data;if(m.tipo==='abrir')abrir(m).then(()=>{postMessage({tipo:'pronta'});girar()},x=>postMessage({tipo:'falhou',t:String(x?.message||x)}));
  else if(m.tipo==='fila'){fila.length=0;fila.push(...m.itens);girar()}};
async function abrir({modelo,dados,tokens}){
  globalThis.ESP=dados;esp=await(await import('./espeak.js')).motor;if(esp.set_voice('pt-br'))throw Error('português não abriu');
  ids=new Map(tokens.split('\n').filter(Boolean).map(l=>{const k=l.lastIndexOf(' ');return[l.slice(0,k),BigInt(l.slice(k+1))]}));
  ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths=new URL('./',import.meta.url).href;
  sessao=await ort.InferenceSession.create(modelo,{executionProviders:['wasm'],graphOptimizationLevel:'all',enableCpuMemArena:false,enableMemPattern:false})}
async function girar(){if(ocupado||!sessao)return;ocupado=true;
  while(fila.length){const q=fila.shift(),t0=performance.now();
    try{const r=await falar(q.frases);postMessage({tipo:'som',chave:q.chave,n:q.n,...r,ms:performance.now()-t0},[r.som.buffer])}
    catch(x){postMessage({tipo:'erro',chave:q.chave,n:q.n,t:String(x?.message||x)})}
    await new Promise(r=>setTimeout(r))} // deixa um toque em outro ponto passar na frente
  ocupado=false}
async function falar(frases){const ps=[],tempos=[];let total=0;
  for(let k=0;k<frases.length;k++){tempos.push(total/TAXA);
    for(const p of pedacos(preparar(frases[k]),MAX)){const x=await dizer(p);ps.push([total,x]);total+=x.length}
    if(k+1<frases.length)total+=PAUSA}
  const som=new Int16Array(total);for(const[i,x]of ps)for(let k=0;k<x.length;k++)som[i+k]=Math.max(-32768,Math.min(32767,Math.round(x[k]*32767)));
  return{som,tempos}}
/** Se a fala sair rápida ou lenta demais para o tamanho do texto, tenta de novo e fica com a mais normal. */
async function dizer(t){const n=(t.match(/[\p{L}\p{N}]/gu)||[]).length;let melhor=new Float32Array(0),menor=1e9;
  for(let v=0;v<3;v++){const x=await cru(t),r=n/Math.max(.05,x.length/TAXA-.15),d=Math.abs(Math.log(r/14));if(d<menor){menor=d;melhor=x}if(n<15?x.length>TAXA/5:r>7&&r<23)break}
  return melhor}
async function cru(t){const ps=[];
  for(const f of fonemas(esp,t)){const l=[1n,0n];for(const c of f){const i=ids.get(c);if(i!==undefined)l.push(i,0n)}l.push(2n);if(l.length<6)continue;
    const e={input:new ort.Tensor('int64',BigInt64Array.from(l),[1,l.length]),input_lengths:new ort.Tensor('int64',BigInt64Array.of(BigInt(l.length)),[1]),scales:new ort.Tensor('float32',Float32Array.of(.5,1,.333),[3])};
    const r=await sessao.run(e),o=r[sessao.outputNames[0]];ps.push(o.data.slice());o.dispose?.()}
  if(ps.length===1)return ps[0];const r=new Float32Array(ps.reduce((a,p)=>a+p.length,0));let k=0;for(const p of ps){r.set(p,k);k+=p.length}return r}
