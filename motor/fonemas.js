// Texto já preparado -> frases de fonemas, com a pontuação que a voz aprendeu a respeitar.
export function fonemas(m,t){
  const r=[];let at='';t=t.replace(/[“”"«»()\[\]]/g,' ').replace(/\s+/g,' ').trim();
  const partes=t.match(/[^,.;:!?…–—]*(?:(?:\.{3}|…|[,.;:!?–—])(?=[,.;:!?…–—\s'’]|$)[,.;:!?…–—'’]*|[,.;:!?…–—]|$)/g)||[];let texto='';
  for(const p of partes){if(!p)continue;texto+=p;const q=p.match(/[,.;:!?…–—'’]+$/)?.[0]||'';if(!q||!/[,.;:!?…–—]/.test(q))continue;
    const resto=t.slice(t.indexOf(p)+p.length);if(!/^\s|^$/.test(resto)&&!/[–—]/.test(q))continue;solta(q)}
  if(/[\p{L}\d]/u.test(texto))solta('');
  if(at.trim())r.push(at);return r;
  function solta(q){const c=texto;texto='';if(!/[\p{L}\d]/u.test(c))return;
    const ipa=m.synthesize_ipa(c).ipa.replace(/\([^)]*\)/g,'').split('\n').map(x=>x.trim()).filter(Boolean).join(' ').replace(/[_]/g,'');
    const s=q.match(/[?!]/)?.[0]||(/\.|…/.test(q)?'.':q.match(/[;:]/)?.[0]||(/[–—]/.test(q)?';':q?',':''));at+=igualar(ipa)+s;
    if(/[.?!]/.test(s)){r.push(at.normalize('NFD'));at=''}else if(s)at+=' '}}
// Pequenas diferenças entre esta versão do espeak e a que treinou a voz.
const V='[aeiouɐɔɛɪʊ]';
const G1=new RegExp('i(?=[ˈˌ]?[aeiouɐɔɛɪ])|ɪ(?=[ˈˌ]?'+V+')','g'),G2=new RegExp('i(?=\\s[ˈˌ]?[aeouɐɔɛɪʊ])|ɪ(?=\\s[ˈˌ]?[aeouɐɔɛɪʊ])','g'),G3=new RegExp('([uo]\u0303)w(?=\\s[ˈˌ]?'+V+')','g');
const igualar=x=>x.normalize('NFD').replace(G1,'$&ʲ').replace(G2,'$&ʲ').replace(G3,'$1ŋ').replace(/ŋ$/,'m');
