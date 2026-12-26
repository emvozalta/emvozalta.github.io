// Prepara o texto para a voz: números, unidades e siglas por extenso. Mesmas regras do Fala.java do app.
const p=s=>s.split(' ');
const ATE19=p("zero um dois três quatro cinco seis sete oito nove dez onze doze treze quatorze quinze dezesseis dezessete dezoito dezenove"),DEZ=p("- - vinte trinta quarenta cinquenta sessenta setenta oitenta noventa"),CEM=p("- cento duzentos trezentos quatrocentos quinhentos seiscentos setecentos oitocentos novecentos"),ORD=p("- primeiro segundo terceiro quarto quinto sexto sétimo oitavo nono"),ORD10=p("- décimo vigésimo trigésimo quadragésimo quinquagésimo sexagésimo septuagésimo octogésimo nonagésimo"),MES=p("- janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro");
const LETRA=p("á bê cê dê é efe gê agá i jota cá ele eme ene ó pê quê erre esse tê u vê dáblio xis ípsilon zê"),MASC=new Set(p("dias dia gramas grama quilogramas programas problemas mapas sistemas temas poemas planetas cinemas idiomas atletas colegas artistas policiais guardas recrutas homens")),FEM=new Set(p("vezes vez mulheres mulher noites noite tardes tarde partes parte fases fase classes classe mortes morte bases base chances chance mães mãe flores árvores cores dores nuvens viagens viagem imagens imagem mensagens mensagem ordens ordem aulas mãos mão frases frase equipes equipe unidades metades idades"));
const PALAVRA=[["BUD/S", "bâds"], ["SEALs", "sils"], ["SEAL", "sil"], ["Sr.", "senhor"], ["Sra.", "senhora"], ["Dr.", "doutor"], ["Dra.", "doutora"], ["Srta.", "senhorita"], ["Prof.", "professor"], ["Profa.", "professora"],
            ["etc.", "etcétera."], ["pág.", "página"], ["cap.", "capítulo"], ["vol.", "volume"], ["Vol.", "volume"], ["Pág.", "página"], ["págs.", "páginas"], ["Cap.", "capítulo"], ["Qtd.", "quantidade"], ["qtd.", "quantidade"], ["Fig.", "figura"], ["fig.", "figura"], ["Tab.", "tabela"], ["Art.", "artigo"], ["art.", "artigo"], ["arts.", "artigos"], ["Av.", "avenida"], ["av.", "avenida"], ["p. ex.", "por exemplo"], ["tel.", "telefone"], ["Tel.", "telefone"], ["et al.", "e outros"], ["ed.", "edição"], ["Ed.", "edição"], ["Ltda.", "limitada"], ["S.A.", "ésse á"], ["S/A", "ésse á"], ["a.C.", "antes de cristo"], ["d.C.", "depois de cristo"], ["sr.", "senhor"], ["sra.", "senhora"], ["dr.", "doutor"], ["dra.", "doutora"], ["prof.", "professor"], ["profa.", "professora"], ["D. Pedro", "Dom Pedro"], ["D. João", "Dom João"], ["INSS", "i ene esse esse"], ["OMS", "ó eme esse"], ["IBGE", "i bê gê é"], ["STF", "esse tê efe"], ["PDF", "pê dê efe"], ["COVID", "covid"], ["CO2", "cê ó dois"], ["H2O", "agá dois ó"], ["TV", "tevê"], ["DJ", "dijêi"], ["ONG", "ongue"], ["ONGs", "ongues"]];
const SINAL=[["≥", " maior ou igual a "], ["≤", " menor ou igual a "], ["≠", " diferente de "], ["±", " mais ou menos "], ["×", " vezes "], ["÷", " dividido por "], ["≈", " aproximadamente "], ["→", ", "], ["∞", " infinito "], ["√", " raiz de "], ["²", " ao quadrado"], ["³", " ao cubo"], ["−", " menos "], [" = ", " igual a "], [" < ", " menor que "], [" > ", " maior que "]];
const UNIDADE=[["km/h", "quilômetro por hora", "quilômetros por hora"], ["km", "quilômetro", "quilômetros"], ["kg", "quilo", "quilos"], ["cm", "centímetro", "centímetros"], ["mm", "milímetro", "milímetros"], ["m", "metro", "metros"], ["mg", "miligrama", "miligramas"], ["g", "grama", "gramas"], ["ml", "mililitro", "mililitros"], ["l", "litro", "litros"], ["min", "minuto", "minutos"]];
const par=a=>new Map(a.flatMap((x,i)=>i%2?[]:[[x,a[i+1]]])),FRACAO=par(["½", "meio", "¼", "um quarto", "¾", "três quartos", "⅓", "um terço", "⅔", "dois terços"]),GREGA=par(p("α alfa β beta γ gama δ delta ε épsilon θ teta λ lâmbda μ mi π pi ρ rô σ sigma τ tau φ fi χ qui ψ psi ω ômega"));

const feminino=w=>{w=w.toLowerCase();if(MASC.has(w))return false;
  return FEM.has(w)||/(?:a|as|ões|ção|são|dade|dades)$/.test(w)&&!/(?:milhões|bilhões|trilhões|aviões|caminhões|corações|leões|botões|cartões|galões|quarteirões|esquadrões|pelotões|batalhões|campeões)$/.test(w)};
function ate999(n,f){if(n===100)return'cem';const r=[];
  if(n>=100){const c=CEM[n/100|0];r.push(f&&n>=200?c.replace(/os$/,'as'):c);n%=100}
  if(n>=20){r.push(DEZ[n/10|0]);n%=10;if(!n)return r.join(' e ')}
  if(n>0)r.push(f&&n===1?'uma':f&&n===2?'duas':ATE19[n]);return r.join(' e ')}
function cardinal(n,f){n=+n;if(!n)return'zero';const um=['','mil','milhão','bilhão','trilhão'],mais=['','mil','milhões','bilhões','trilhões'],r=[];let ult=0;
  for(let k=4;k>=0;k--){const g=Math.floor(n/1000**k)%1000;if(!g)continue;ult=g;r.push(k===0?ate999(g,f):k===1&&g===1?'mil':ate999(g,f&&k===1)+' '+(g===1?um[k]:mais[k]))}
  if(r.length===1)return r[0];return r.slice(0,-1).join(' ')+(ult<100||ult%100===0?' e ':' ')+r.at(-1)}
function ordinal(n,f){n=+n;if(n>=100)return cardinal(n,f);const r=[];if(n>=10)r.push(ORD10[n/10|0]);if(n%10)r.push(ORD[n%10]);const s=r.join(' ');return f?s.replace(/o\b/g,'a'):s}
function letras(s){return[...s].map(c=>/\d/.test(c)?ATE19[c]:/[A-Z]/i.test(c)?LETRA[c.toUpperCase().charCodeAt()-65]??c:c).join(' ')}
function numero(s,f){const k=s.indexOf(','),i=(k<0?s:s.slice(0,k)).replaceAll('.',''),c=k<0?'':s.slice(k+1);if(i.length>15)return letras(i);
  const r=i.length>1&&i[0]==='0'?letras(i):cardinal(i,f);return k<0?r:r+' vírgula '+(c[0]==='0'||c.length>3?letras(c):cardinal(c,f))}
function romano(s){let r=0,ant=0;for(const c of[...s].reverse()){const v={I:1,V:5,X:10,L:50}[c.toUpperCase()]||0;r+=v<ant?-v:v;ant=Math.max(ant,v)}return r}
const endereco=s=>s.replaceAll('@',' arroba ').replaceAll('_',' sublinhado ').replaceAll('.',' ponto ');
const ditar=s=>s.split(/\D+/).filter(Boolean).map(letras).join(', ');
const NUM='(?<![\\p{L}\\d.,])(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?)',R=(s,m='gu')=>new RegExp(s,m),esc=s=>s.replace(/[.*+?^${}()|[\]\\/]/g,'\\$&');
const REP=PALAVRA.map(([a,b])=>[R('(?<![\\p{L}\\d])'+esc(a)+'(?![\\p{L}\\d])'),b]),REU=UNIDADE.map(([a,b,c])=>[R(NUM+' ?'+esc(a)+'(?![\\p{L}\\d\\/])'),b,c]);
const PCT=R(NUM+' ?%'),GRAU=R(NUM+' ?[ºo°] ?C\\b'),RESTO=R(NUM+'(?=(?: (?:mil\\b ?)?(\\p{L}{3,}))?)');

export function preparar(t){
  t=t.normalize('NFC').replace(/[\s\p{Z}]+/gu,' ').replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}\p{Cs}]/gu,'').trim();
  for(const[a,b]of[['ﬁ','fi'],['ﬂ','fl'],['ﬀ','ff'],['ﬃ','ffi'],['ﬄ','ffl']])t=t.replaceAll(a,b);
  t=t.replace(/(?:https?:\/\/|www\.)[^\s<>]*[^\s<>.,;:!?)\]]/giu,m=>endereco(m.replace(/^https?:\/\//i,'').replace(/^www\./i,'').replace(/[/?#].*/,'')));
  t=t.replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gu,m=>endereco(m));
  t=t.replace(/ ?\[\d{1,3}(?:[,;–-] ?\d{1,3})*\](?= ?\S)/gu,'').replace(/(?:\. ?){4,}|[_·…]{2,}/gu,', ');
  const l=(t.match(/\p{L}/gu)||[]).length,M=(t.match(/\p{Lu}/gu)||[]).length;
  if(l>3&&M===l&&t.includes(' ')||l>=12&&M>=l*.6||/^\p{Lu}{6,}$/u.test(t))t=t.toLowerCase().replace(/^[^\p{L}]*\p{L}/u,m=>m.toUpperCase());
  t=t.replace(/(?<!\p{L})\p{Lu}{6,}(?!\p{L})/gu,m=>m[0]+m.slice(1).toLowerCase());
  for(const[r,b]of REP)t=t.replace(r,b);
  t=t.replace(/(?<![\d/])(0?[1-9]|[12]\d|3[01])\/(0?[1-9]|1[0-2])\/(\d{4}|\d{2})(?![\d/])/gu,(m,d,e,a)=>(+d===1?'primeiro':cardinal(d))+' de '+MES[+e]+' de '+cardinal(a));
  t=t.replace(/(?<!\d)(?:\d{3}\.\d{3}\.\d{3}-\d{2}|\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}|\d{5}-\d{3}|(?:\(\d{2}\) ?)?\d{4,5}-\d{4}|0800[ -]?\d{3}[ -]?\d{4})(?!\d)/gu,m=>/^[12]\d{3}-[12]\d{3}$/.test(m)?m:ditar(m));
  t=t.replace(/(\d)? ?([½¼¾⅓⅔])/gu,(m,a,b)=>(a?a+' e ':' ')+FRACAO.get(b)+' ');
  t=t.replace(/(?<![\d/.,])([1-3])\/([2-4])(?![\d/])/gu,(m,a,b)=>+a>=+b?m:ATE19[a]+' '+(b==='2'?'meio':b==='3'?'terço':'quarto')+(a>1?'s':''));
  t=t.replace(/(?<![\d.,/])\d{1,3}(?:\.\d{1,2}){1,4}(?![\d,/]|\.\d)/gu,m=>m.split('.').map(x=>numero(x)).join(' ponto '));
  t=t.replace(/§§ ?/g,'parágrafos ').replace(/§ ?/g,'parágrafo ').replace(/(?<=\d)\.(?=[ºª])/g,'');
  t=t.replace(/([€£]) ?(\d[\d.]*)(?:,(\d{2}))?/gu,(m,a,v,c)=>v+(a==='€'?v==='1'?' euro':' euros':v==='1'?' libra':' libras')+(!c||c==='00'?'':' e '+c+' centavos'));
  t=t.replace(/(?<![\p{L}\d])[-−](?=\d)/gu,'menos ');
  t=t.replace(/(?<=\d) ?([kcm]?m)([²³])/gu,(m,a,b)=>' '+({km:'quilômetros',cm:'centímetros',mm:'milímetros'}[a]||'metros')+(b==='²'?' quadrados':' cúbicos'));
  t=t.replace(/(?<=\d) ?mg\/d[lL]/gu,' miligramas por decilitro');
  t=t.replace(/(?<![\p{L}\d.,])(\d+) ?[x×](?![\p{L}\d])(?! ?\d)/gu,(m,a)=>numero(a,true)+(a==='1'?' vez':' vezes'));
  for(const[a,b]of SINAL)t=t.replaceAll(a,b);
  t=t.replace(/\bn\.?[oº°]\.? ?(?=\d)/giu,'número ');
  t=t.replace(/(?<![\d:])([01]?\d|2[0-3])(?::|h)([0-5]\d)(?:min)?(?![\d:])/gu,(m,h,i)=>cardinal(h,true)+(+h===1?' hora':' horas')+(+i?' e '+cardinal(i):''));
  t=t.replace(/(?<![\p{L}\d.,])(\d{1,2})h(?!\p{L})/gu,(m,h)=>cardinal(h,true)+(h==='1'?' hora':' horas'));
  t=t.replace(/(R|US|U)?\$ ?(\d+,\d+) (mil(?!\p{L})|milh[ãõ]\p{L}+|bilh[ãõ]\p{L}+|trilh[ãõ]\p{L}+)/gu,(m,q,v,u)=>numero(v)+' '+u+(u==='mil'?' ':' de ')+(q==='R'?'reais':'dólares'));
  t=t.replace(/(R|US|U)?\$ ?(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{2}))?(?: (milh[ãõ]\p{L}+|bilh[ãõ]\p{L}+|mil(?!\p{L})))?/gu,(m,q,v,c,mil)=>{const real=q==='R',moeda=v==='1'&&!mil?real?'real':'dólar':real?'reais':'dólares';
    return numero(v)+(mil?' '+mil+(mil==='mil'?'':' de'):'')+(!mil&&/[1-9]\d{0,2}(?:\.000){2,}$/.test(v)?' de':'')+' '+moeda+(!c||c==='00'?'':' e '+numero(c.replace(/^0/,''))+(c==='01'?' centavo':' centavos'))});
  t=t.replace(PCT,(m,a)=>numero(a)+' por cento').replace(GRAU,(m,a)=>numero(a)+(a==='1'?' grau':' graus'));
  for(const[r,b,c]of REU)t=t.replace(r,(m,a)=>numero(a)+' '+(a==='1'?b:c));
  t=t.replace(/(?<![\p{L}\d.,])(\d{1,3})([ºª°oa])(?![\p{L}\d])/gu,(m,a,b)=>ordinal(a,'ªa'.includes(b)));
  t=t.replace(/(cap[íi]tulo|s[ée]culo|parte|volume|livro|guerra mundial|Lu[íi]s|Pedro|João Paulo|João|Bento|Henrique|Carlos|Pio|Jorge|artigo|t[íi]tulo|se[çc][ãa]o|anexo) ([IVXL]+)(?![\p{L}\d])/giu,(m,a,b)=>{const r=romano(b);
    return a+' '+(r<1?b:r<11&&/^(?:s[ée]culo|lu[íi]s|pedro|jo[ãa]o(?: paulo)?|bento|henrique|carlos|pio|jorge)$/.test(a.toLowerCase())?ordinal(r):cardinal(r))});
  t=t.replace(/(?<=\d)[-–](?=\d)/gu,' a ').replace(RESTO,(m,a,b)=>numero(a,!!b&&feminino(b))).replace(/\d+/gu,m=>' '+numero(m)+' ');
  t=t.replace(/[#*_|<>[\]{}\\^~=]+/g,' ').replaceAll('&',' e ').replace(/(?<=\p{L})\/(?=\p{L})/gu,', ').replaceAll('@',' arroba ').replaceAll('+',' mais ');
  t=t.replace(/(?<!\p{L})\p{Lu}{2,5}(?!\p{L})/gu,m=>/^[^AEIOUÀ-Ý]+$/.test(m)&&!/^[IVXL]+$/.test(m)?letras(m):m);
  t=t.replace(/[\u0370-\u03ff]/g,m=>GREGA.has(m.toLowerCase())?' '+GREGA.get(m.toLowerCase())+' ':'');
  t=t.replace(/(?:(?![\p{Script=Latin}ªº])\p{L})+|[\p{So}\p{Sk}\p{Sm}\p{Mn}\p{Me}\p{No}•‣◦§°]+/gu,' ').replace(/\( *\)|\[ *\]/g,' ').replace(/(?:, ?){2,}/g,', ').replace(/^[ ,;:.)]+/,'');
  return t.replace(/\.{4,}/g,'...').replace(/ +([,.;:!?])/g,'$1').replace(/ +/g,' ').trim()}

/** Corta a frase longa em pedaços de até max letras: na pontuação, se houver, ou num espaço. */
export function pedacos(t,max){const r=[];t=t.trim();
  while(t.length>max){let c=-1;for(let k=max-1;k>=max/3&&c<0;k--)if(',;:.!?)—–'.includes(t[k])&&t[k+1]===' ')c=k+1;
    if(c<0)c=t.lastIndexOf(' ',max);if(c<=0)c=max;
    if(t.length-c<25&&t.lastIndexOf(' ',t.length>>1)>0)c=t.lastIndexOf(' ',t.length>>1);
    r.push(t.slice(0,c).trim());t=t.slice(c).trim()}
  r.push(t);return r.filter(x=>/[\p{L}\d]/u.test(x))}
