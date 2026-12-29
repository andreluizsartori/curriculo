/* Lê PDF e Word no próprio aparelho e tenta encaixar cada parte. A pessoa confere depois. */
var IMPORTAR=(function(){
"use strict";
function sem(s){return String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function t(s){return String(s||'').trim();}

/* ---------- PDF para texto ---------- */
function linhasDe(its){
  its.sort(function(a,b){return b.y-a.y||a.x-b.x;});
  var ls=[],c=null;
  its.forEach(function(i){
    if(c&&Math.abs(c.y-i.y)<=Math.max(2,Math.min(c.h,i.h)*.45))c.i.push(i);
    else{c={y:i.y,h:i.h,i:[i]};ls.push(c);}
  });
  var ant=null,out=[];
  ls.forEach(function(l){
    l.i.sort(function(a,b){return a.x-b.x;});
    var s='',fim=null;
    l.i.forEach(function(i){
      if(fim!=null){var g=i.x-fim;if(g>i.h*2.2)s+='\t';else if(g>i.h*.16&&!/\s$/.test(s)&&!/^\s/.test(i.s))s+=' ';}
      s+=i.s;fim=i.x+i.w;
    });
    if(ant&&ant.y-l.y>Math.max(l.h,ant.h)*2.1)out.push('');
    out.push(s.replace(/ +/g,' ').trim());ant=l;
  });
  return out;
}
function colunas(its,W){
  // Procura um corredor vazio que divida a página em duas colunas (modelos do Canva)
  var melhor=null,tot=0;its.forEach(function(i){tot+=i.s.length;});
  for(var x=W*.24;x<=W*.7;x+=W*.01){
    var cz=0,e=0,d=0,rot=0,esq=0;
    its.forEach(function(i){var n=i.s.length;if(i.x<x-2&&i.x+i.w>x+2)cz+=n;else if(i.x+i.w<=x+2){e+=n;esq++;if(/:\s*$/.test(i.s))rot++;}else d+=n;});
    if(cz<=tot*.07&&e>tot*.14&&d>tot*.14&&!(esq&&rot/esq>.35)&&(!melhor||cz<melhor.cz))melhor={x:x,cz:cz};
  }
  return melhor;
}
function textoPdf(buf){
  var L=window.pdfjsLib;L.GlobalWorkerOptions.workerSrc='lib/pdf.worker.min.js';
  return L.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise.then(function(d){
    var out=[],n=Math.min(d.numPages,8),seq=Promise.resolve();
    function pag(k){return d.getPage(k).then(function(p){
      var W=p.getViewport({scale:1}).width;
      return p.getTextContent().then(function(c){
        var its=c.items.filter(function(i){return i.str&&i.str.trim();}).map(function(i){
          return {s:i.str,x:i.transform[4],y:i.transform[5],w:i.width,h:Math.abs(i.transform[3])||Math.abs(i.transform[0])||i.height||10};});
        var co=colunas(its,W);
        if(co){
          var a=[],b=[],m=[];its.forEach(function(i){if(i.x<co.x-2&&i.x+i.w>co.x+2)m.push(i);else if(i.x+i.w<=co.x+2)a.push(i);else b.push(i);});
          // o nome costuma estar na maior letra da página: essa coluna vem primeiro
          var g=function(l){return l.reduce(function(q,i){return Math.max(q,i.h);},0);};
          var o=g(b)>g(a)?[m,b,a]:[m,a,b];
          o.forEach(function(l){if(l.length)out=out.concat(linhasDe(l),['']);});
        }else out=out.concat(linhasDe(its),['']);
      });});}
    for(var k=1;k<=n;k++)(function(k){seq=seq.then(function(){return pag(k);});})(k);
    return seq.then(function(){d.destroy();return out.join('\n').trim();});
  });
}

/* ---------- Word (.docx) para texto ---------- */
function textoDocx(buf){
  return window.JSZip.loadAsync(buf).then(function(z){
    var f=z.file('word/document.xml');if(!f)throw new Error('formato');
    var hs=Object.keys(z.files).filter(function(n){return /^word\/header\d*\.xml$/.test(n);});
    return Promise.all(hs.concat(['word/document.xml']).map(function(n){return z.file(n).async('string');}));
  }).then(function(xs){
    var out=[];
    xs.forEach(function(x){
      var d=new DOMParser().parseFromString(x,'application/xml');
      function nome(n){return n.localName||String(n.nodeName).split(':').pop();}
      function par(p){
        var s='',caixas=[],lista=false;
        (function anda(n){
          for(var c=n.firstChild;c;c=c.nextSibling){
            var k=nome(c);
            if(k==='t')s+=c.textContent;else if(k==='tab')s+='\t';else if(k==='br'||k==='cr')s+='\n';
            else if(k==='noBreakHyphen')s+='-';else if(k==='numPr')lista=true;
            else if(k==='txbxContent')caixas.push(c);
            else if(k==='Fallback'||k==='instrText'||k==='del'||k==='tabs')continue;
            else anda(c);
          }})(p);
        caixas.forEach(bloco);
        out.push((lista&&s.trim()?'• ':'')+s.replace(/^\t+|\s+$/g,''));
      }
      function bloco(n){
        for(var c=n.firstChild;c;c=c.nextSibling){
          var k=nome(c);
          if(k==='p')par(c);
          else if(k==='tr'){
            var cels=[];for(var q=c.firstChild;q;q=q.nextSibling)if(nome(q)==='tc'){var a=out;out=[];bloco(q);cels.push(out);out=a;}
            // linha de tabela simples vira uma linha só; célula grande vira bloco
            if(cels.length>1&&cels.every(function(v){return v.filter(Boolean).length<=1;}))out.push(cels.map(function(v){return v.filter(Boolean)[0]||'';}).filter(Boolean).join('\t'));
            else cels.forEach(function(v){out=out.concat(v);});
          }
          else if(c.nodeType===1&&k!=='sectPr')bloco(c);
        }
      }
      if(d.documentElement)bloco(d.documentElement);
    });
    return out.join('\n').replace(/\n{3,}/g,'\n\n').trim();
  });
}

/* ---------- Texto para campos ---------- */
var TIT=[
 ['obj',/^(objetivos?( profissiona(l|is))?|cargo( pretendido| desejado)|area de interesse|pretensao profissional|interesse profissional)$/],
 ['res',/^((resumo|perfil|sintese)( profissional| de qualificacoes| pessoal)?|sobre( mim)?|apresentacao( pessoal)?|quem sou( eu)?)$/],
 ['form',/^(formacao( academica| escolar| educacional)?|escolaridade|educacao|grau de (escolaridade|instrucao)|historico escolar|formacao e cursos)$/],
 ['exp',/^((minhas? )?experiencias?( profissiona(l|is)| de trabalho| anterior(es)?)?|historico profissional|trajetoria profissional|atuacao profissional|empregos anteriores)$/],
 ['cur',/^(cursos?( e certifica(dos|coes)| complementares| extracurriculares| profissionalizantes| de aperfeicoamento| livres| realizados| e qualificacoes)?|qualificac(ao|oes)( profissiona(l|is)| e cursos| complementares)?|certifica(dos|coes)|formacao complementar|aperfeicoamento( profissional)?)$/],
 ['hab',/^((principais )?(habilidades|competencias|aptidoes|conhecimentos)( (e|tecnic|profissiona|comportamenta|em |de |pessoa|adiciona|gera).*)?|informatica|hard skills|soft skills)$/],
 ['idi',/^(idiomas?|linguas( estrangeiras)?)$/],
 ['ati',/^(atividades( complementares| extracurriculares| voluntarias)|trabalhos? voluntarios?|voluntariado|projetos( escolares| sociais)?)$/],
 ['inf',/^(informac(ao|oes) (adiciona(l|is)|complementar(es)?|gerais)|outras informacoes|disponibilidade( de horarios?)?|observac(ao|oes)|dados adicionais)$/],
 ['ref',/^referencias?( profissionais| pessoais)?$/],
 ['pes',/^(dados pessoais|informacoes pessoais|contatos?|dados (de|para) contato|informacoes de contato|dados cadastrais)$/]];
var INL=/^(objetivos?(?: profissional)?|cargo pretendido|cargo desejado|resumo(?: profissional)?|escolaridade|formacao(?: academica)?|idiomas?|habilidades|competencias|disponibilidade(?: de horarios?)?|informatica|cursos)\s*[:–-]\s*(\S.*)$/;
function titulo(l){
  var s=sem(l).replace(/[\t ]+/g,' ').replace(/^[^a-z]+|[^a-z)]+$/g,'').trim();
  // "E X P E R I Ê N C I A" com letras separadas
  if(/^([a-z] ){4,}[a-z]$/.test(s))s=s.replace(/ /g,'');
  if(s.length>48)return null;
  for(var i=0;i<TIT.length;i++)if(TIT[i][1].test(s))return TIT[i][0];
  return null;
}
function separa(txt){
  var sec={topo:[]},at='topo';
  function add(k,l){(sec[k]=sec[k]||[]).push(l);}
  txt.split('\n').forEach(function(l){
    var k=t(l)?titulo(l):null;
    if(k){if(k==='inf'&&at==='inf'&&/^dispon/.test(sem(l).replace(/^[^a-z]+/,'')))add(at,t(l));at=k;add(at,'');return;}
    var m=INL.exec(sem(l).trim());
    if(m){
      var k2=titulo(m[1]),p=l.search(/[:–-]/);
      if(k2&&!(at==='exp')){at=k2;add(k2,k2==='inf'?t(l):l.slice(p+1).trim());return;}
    }
    add(at,l);
  });
  return sec;
}
var BUL=/^\s*(?:[•●▪◦■□►➢➤✓✔*·○\uf0b7\uf0a7\uf0d8]|[-–—](?=\s*\S))\s*/;
function junto(ls){ // cola linhas quebradas no meio da frase
  var r=[];
  ls.forEach(function(l){
    var a=r.length?r[r.length-1]:'';
    if(l&&a&&a.length>55&&!BUL.test(l)&&/^[a-zà-ú(]/.test(t(l))&&!/[.:;]$/.test(a))r[r.length-1]=a+' '+t(l);
    else r.push(l);
  });
  return r;
}
function bonito(s){
  s=t(s).replace(/\s+/g,' ');
  if(s&&(s===s.toUpperCase()||s===s.toLowerCase())&&/[a-zà-ú]{3}/i.test(s))
    s=s.toLowerCase().replace(/(^|[\s\-\/(])([a-zà-ú])/g,function(_,a,b){return a+b.toUpperCase();}).replace(/ (De|Da|Do|Das|Dos|E|Em|Para|Com|A|O|No|Na)(?= )/g,function(m){return m.toLowerCase();});
  return s;
}
var UF='AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO';
var MES='jan(?:eiro)?|fev(?:ereiro)?|mar(?:[çc]o)?|abr(?:il)?|mai(?:o)?|jun(?:ho)?|jul(?:ho)?|ago(?:sto)?|set(?:embro)?|out(?:ubro)?|nov(?:embro)?|dez(?:embro)?';
var DAT='(?:(?:'+MES+')\\.?\\s*(?:de|\\/|-)?\\s*\\d{2,4}|\\d{1,2}\\/\\d{1,2}\\/\\d{2,4}|\\d{1,2}\\s?[\\/.]\\s?\\d{2,4}|(?:19|20)\\d{2})';
var AGORA='atual(?:mente)?|presente(?: data)?|hoje|(?:o|at[eé] o) momento|(?:os )?dias atuais|em aberto|at[eé] agora|agora|trabalhando';
var FAIXA=new RegExp('\\(?\\s*(?:de\\s+|desde\\s+)?('+DAT+')\\s*(?:a|à|at[eé]|-|–|—|\\/|ao)\\s*(?:at[eé]\\s+(?:o\\s+|os\\s+)?)?('+DAT+'|'+AGORA+')\\s*\\)?','i');
var DESDE=new RegExp('\\(?\\s*(?:desde|in[ií]cio:?)\\s+(?:de\\s+)?('+DAT+')\\s*\\)?','i');
function data(s){
  var x=sem(s),m=new RegExp('('+sem(MES).replace('[cc]','c')+')').exec(x),a,me='';
  if(m&&/^[a-z]/.test(x)){me=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'].indexOf(m[1].slice(0,3))+1;a=/(\d{4}|\d{2})\s*$/.exec(x);}
  else if((m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/.exec(x))){me=+m[2];a=[0,m[3]];}
  else if((m=/^(\d{1,2})\s?[\/.]\s?(\d{2,4})$/.exec(x))){me=+m[1];a=[0,m[2]];}
  else a=/(\d{4})/.exec(x);
  a=a?a[1]:'';if(a.length===2)a=(+a>50?'19':'20')+a;
  return {m:me>=1&&me<=12?String(me):'',a:a};
}
function anos(s){return s.match(/\b(19|20)\d{2}\b/g)||[];}

function topo(cv,todas,sec){
  var ini=(sec.topo||[]).concat(sec.pes||[]),tx=ini.join('\n'),tudo=todas.join('\n'),m;
  m=/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/.exec(tudo.replace(/\s*@\s*/g,'@'));if(m)cv.email=m[0].toLowerCase();
  m=/(?:linkedin\.com\/\S+)/i.exec(tudo);if(m)cv.link=m[0].replace(/[),.;]+$/,'');
  var FONE=/(?:\+?55\s?)?\(?\b0?([1-9]{2})\)?[\s.-]*(9?\s?\d{4})[\s.-]?(\d{4})\b(?![\/.\-]\d)/g,fs=[],src=FONE.test(tx)?tx:tudo;FONE.lastIndex=0;
  while((m=FONE.exec(src))&&fs.length<2){var f='('+m[1]+') '+m[2].replace(/\s/g,'')+'-'+m[3];if(fs.indexOf(f)<0)fs.push(f);}
  if(fs[0]){cv.tel=fs[0];cv.whats=/whats|zap/i.test(src);}if(fs[1])cv.tel2=fs[1];
  m=/(?:nasc\w*|data de nasc\w*)\.?(?: em)?\s*[:\-]?\s*(\d{2})[\/.\-](\d{2})[\/.\-](\d{4})/i.exec(tx)||/\b(\d{2})\/(\d{2})\/((?:19|20)\d{2})\b/.exec(tx);
  if(m){cv.nasc=m[1]+'/'+m[2]+'/'+m[3];cv.mostraNasc='idade';}
  else if((m=/\b(\d{2})\s*anos\b/i.exec(tx))){cv.idadeTxt=m[1];}
  m=/\b(solteir[oa]|casad[oa]|divorciad[oa]|vi[uú]v[oa]|uni[aã]o est[aá]vel|separad[oa])\b/i.exec(tx);
  if(m)cv.civil=m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase();
  m=/(?:cnh|habilita[cç][aã]o|carteira de motorista)[^\nA-E]{0,25}?(?:categoria\s*)?["“:\s-]*\b(ACC|A\s?[\/eE]?\s?[BCDE]|[A-E])\b/i.exec(tudo);
  if(m)cv.cnh=m[1].toUpperCase().replace(/[^A-E]|(?=.{3})E(?=.)/g,'')||m[1];
  // endereço
  var e={modo:'nao',cep:'',rua:'',num:'',comp:'',bairro:'',cidade:'',uf:''};
  m=/\b(\d{2})\.?(\d{3})-(\d{3})\b/.exec(tx);if(m)e.cep=m[1]+m[2]+'-'+m[3];
  m=/\b((?:Rua|R\.|Av\.?|Avenida|Travessa|Trav\.|Rodovia|Rod\.|Estrada|Servid[aã]o|Alameda|Pra[cç]a|Beco)\s+[^\n,;|\t–]+?)\s*(?:[,–-]\s*|\s+)(?:n[º°o.]*\s*:?\s*)?(\d{1,5}|s\/n)\b([^\n]*)/i.exec(tx);
  var resto='';
  if(m){e.rua=bonito(m[1]);e.num=m[2];resto=m[3];}
  m=new RegExp('([A-ZÀ-Ú][A-Za-zÀ-ú\' ]{2,40}?)\\s*[-–\\/,(]\\s*('+UF+')\\b').exec(tx);
  if(m){e.cidade=bonito(m[1].replace(/^.*(cidade|munic[ií]pio)\s*:?\s*/i,''));e.uf=m[2];}
  m=/bairro\s*:?\s*([^\n,;|\t–\-]+)/i.exec(tx);
  if(m)e.bairro=bonito(m[1]);
  else{
    var ps=(resto||'').split(/[,;|–\t]|\s-\s/).map(t).filter(function(p){return p&&!/cep|\d{5}/i.test(p)&&p.length<35&&sem(p)!==sem(e.cidade)&&!new RegExp('^('+UF+')$').test(p);});
    ps=ps.filter(function(p){if(/^(ap|apto|casa|bloco|bl|fundos|sala)\b/i.test(p)){e.comp=p;return false;}return true;});
    if(ps[0]&&!(e.cidade&&sem(ps[0]).indexOf(sem(e.cidade))===0))e.bairro=bonito(ps[0]);
    else if(e.cidade&&!e.rua){var b=new RegExp('([^\\n,;|\\t]+)[,;|–]\\s*'+e.cidade,'i').exec(tx);if(b&&!/\d|@|:/.test(b[1]))e.bairro=bonito(b[1]);}
  }
  if(e.rua)e.modo='completo';else if(e.cidade||e.bairro)e.modo='bairro';
  cv.end=e;
  // nome
  var rot=/^\s*nome(?: completo)?\s*:\s*(.+)$/im.exec(tx);
  if(rot)cv.nome=bonito(rot[1].split('\t')[0]);
  else for(var i=0;i<ini.length;i++){
    var l=t(ini[i].split('\t')[0]).replace(/\s+/g,' ');
    if(/^([A-ZÀ-Úa-zà-ú] ){5,}/.test(l))l=ini[i].replace(/(\S) (?=\S( |$))/g,'$1');
    if(/^(curr[ií]culo|curriculum|cv)\b/i.test(l)){l=t(l.replace(/^(curr[ií]culo|curriculum)( vit[aeæ]+)?\s*(de|[-–:])?\s*/i,''));if(!l)continue;}
    if(/^[A-Za-zÀ-ú'´. ]{5,60}$/.test(l)&&l.split(' ').length>=2&&!/\b(rua|avenida|bairro|brasileir|solteir|casad|endere|telefone|contato|anos)\b/i.test(l)){cv.nome=bonito(l);break;}
  }
}
var NIV=[['pos',/pos[- ]?doutorado/],['dout',/\bdoutorado|\bdoutor(a)? em/],['mest',/\bmestrado|\bmestre em/],['esp',/especializacao|pos[- ]?gradua|\bmba\b/],
 ['mediotec',/(medio|2o grau).{0,25}(integrado|tecnico)|tecnico.{0,20}integrado/],['tecnologo',/tecnolog[oa]\b|tecnologia em|superior de tecnologia/],
 ['tec',/\btecnic[oa]\b/],['eja',/\beja\b|supletivo|encceja/],
 ['grad',/graduacao|graduad[oa]|bacharel|licenciatura|ensino superior|superior (completo|incompleto|em)|faculdade de|cursando [a-z]+ (na|no|pela)/],
 ['medio',/ensino medio|\bmedio (completo|incompleto)|2[oº°]? grau|segundo grau/],['fund',/fundamental|1[oº°]? grau|primeiro grau/]];
var INST={test:function(x){return /\b(escola|col[eé]gio|universidade|faculdades?|centro universit|centro de educa|instituto|funda[cç][aã]o|senai|senac|sesi|cedup|ifsc|udesc|ufsc|ufpr|usp|puc|fgv|cat[oó]lica|est[aá]cio|anhanguera|uni(?:ville|sul|vali|cesumar|asselvi|sociesc|opar|p|nter|camp|esp|fesp|versidade))\b/i.test(x)||/(^|[\s(])(E\.?E\.?B|E\.?E\.?M|E\.?M|E\.?E|C\.?E|CEJA|CEI|IF[A-Z]{1,2}|UF[A-Z]{1,3}|UE[A-Z]{1,2}|Uni[A-Z][a-z]+)\b\.?(?=\s|$|,)/.test(x);}};
function nivelDe(s){var x=sem(s);for(var i=0;i<NIV.length;i++)if(NIV[i][1].test(x))return NIV[i][0];return '';}
function formacao(ls){
  var its=[],c=null,pend=[];
  junto(ls).forEach(function(l){
    l=t(l.replace(BUL,''));if(!l)return;
    var n=/^(institui[cç][aã]o|escola|per[ií]odo|conclus[aã]o|situa[cç][aã]o|ano)\s*:/i.test(l)?'':nivelDe(l);
    if(n&&INST.test(l)&&c&&!c.inst&&!/(completo|cursando|\bem\b)/i.test(l)&&/^(faculdade|universidade|escola|col|inst)/i.test(l))n='';
    if(n){c={nivel:n,ls:pend.concat([l])};pend=[];its.push(c);}
    else if(c&&!(INST.test(l)&&c.ls.some(function(q){return INST.test(q);})))c.ls.push(l);
    else pend.push(l);
  });
  if(!its.length&&pend.length)its.push({nivel:'',ls:pend});else if(c)c.ls=c.ls.concat(pend);
  return its.map(function(i){
    var tx=i.ls.join('\n'),x=sem(tx),f={nivel:i.nivel,curso:'',inst:'',cidade:'',sit:'',ini:'',fim:''},a=anos(tx),m;
    if(/incomplet|interromp|nao conclu/.test(x))f.sit='inc';
    else if(/trancad/.test(x))f.sit='tranc';
    else if(/cursando|andamento|previsao|atualmente|em curso|\batual\b|conclusao em \d*\/?20(2[7-9]|3)/.test(x)&&!/concluid/.test(x))f.sit='and';
    else if(a.length||/complet|conclu|formad/.test(x))f.sit='conc';
    if(a.length>1){f.ini=a[0];f.fim=a[a.length-1];}
    else if(a[0]){if(f.sit==='and'&&!/previsao|conclus|termino/.test(x))f.ini=a[0];else f.fim=a[0];}
    if((m=/(\d)[ºª°]?\s*(ano|s[eé]rie|fase|semestre|per[ií]odo)\b/i.exec(tx)))f.serie=m[1]+(m[2].match(/ano|sem|per/i)?'º ':'ª ')+m[2].toLowerCase();
    if(f.sit==='and'&&(m=/\b(matutino|vespertino|noturno|integral)\b/i.exec(tx)))f.turno=m[1].charAt(0).toUpperCase()+m[1].slice(1).toLowerCase();
    if(i.nivel==='eja'&&/fundamental/.test(x))f.etapa='Ensino Fundamental';
    if(/bacharel/.test(x))f.grau='Bacharelado';if(/licenciatura/.test(x))f.grau='Licenciatura';
    var ped=[];i.ls.forEach(function(l){l.split(/\t|\s[–—|-]\s|;/).forEach(function(p){ped.push(t(p));});});
    ped.forEach(function(p){
      if(!f.inst&&INST.test(p)&&!/^(ensino|curso|t[eé]cnic|gradua|bachar|licenc|especial|mestr|doutor|p[oó]s)/i.test(p)){
        var q=p.replace(/^(institui[cç][aã]o( de ensino)?|escola)\s*:\s*/i,'').replace(FAIXA,'').replace(/\(?\b(19|20)\d{2}\b\)?/g,'').replace(/[,\s:.-]+$/,'');
        var pc=q.split(/,\s*/);f.inst=t(pc[0]);if(pc[1]&&!/\d/.test(pc[1]))f.cidade=t(pc[1]);}
    });
    if(['fund','medio','eja'].indexOf(i.nivel)<0){
      m=/\b(?:t[eé]cnic[oa](?: de n[ií]vel m[eé]dio)?|bacharel(?:ado|a)?|licenciatura(?: plena)?|gradua[cç][aã]o|graduad[oa]|especializa[cç][aã]o|p[oó]s-?\s?gradua[cç][aã]o|mestrado|mestre|doutorado|p[oó]s-?doutorado|tecn[oó]log[oa]|tecnologia|superior|mba|curso)(?: profissional)?\s*(?:em|de|:|-|–)\s+([^\n\t,;|(–]+)/i.exec(tx)||/cursando\s+([^\n\t,;|(–]+)/i.exec(tx);
      if(m)f.curso=t(m[1].replace(FAIXA,'').split(/\s[-–]\s|\s(?:na|no|pela|pelo)\s/)[0].replace(/\b(in)?completo\b|\bcursando\b|\bconclu[ií]do\b.*/ig,'').replace(/^(superior|tecnologia) (em|de) /i,''));
      if(!f.curso){var q=ped.filter(function(p){return p&&!INST.test(p)&&!anos(p).length&&!/^(ensino superior|superior|gradua|cursando|conclu|incompleto|completo|em andamento)/i.test(p);})[0];if(q)f.curso=q.replace(/^(curso|t[eé]cnico)\s*:?\s*/i,'');}
    }
    if(!i.nivel&&!f.inst)f.inst=ped[0];
    return f;
  });
}
var CARGO=/\b(auxiliar|assistente|operador|vendedor|atendente|caixa|gerente|supervisor|analista|t[eé]cnic|professor|motorista|recepcionista|estagi|aprendiz|coordenador|repositor|balconista|cozinheir|gar[cç]o|porteir|vigilante|zelador|faxineir|diarista|bab[aá]|cuidador|pedreiro|servente|pintor|eletricista|mec[aâ]nic|soldador|conferente|estoquista|almoxarife|secret[aá]ri|consultor|promotor|entregador|motoboy|costureir|cabeleireir|manicure|enfermeir|farmac|engenheir|desenvolvedor|programador|designer|monitor|encarregad|l[ií]der|montador|ajudante|agente|instrutor|representante|telefonista|marceneir|padeir|confeiteir|a[cç]ougueir|camareir|jardineir|ferramenteir|torneir|inspetor|diretor|psic[oó]log|nutricion|advogad|contador)/i;
function novoE(){return {cargo:'',emp:'',cidade:'',tipo:'',iniM:'',iniA:'',fimM:'',fimA:'',atual:false,ativ:''};}
function poe(e,s){
  var m=FAIXA.exec(s);
  if(m){var a=data(m[1]);e.iniM=a.m;e.iniA=a.a;if(new RegExp('^(?:'+AGORA+')','i').test(m[2]))e.atual=true;else{var b=data(m[2]);e.fimM=b.m;e.fimA=b.a;}return true;}
  if((m=DESDE.exec(s))){var d=data(m[1]);e.iniM=d.m;e.iniA=d.a;e.atual=true;return true;}
  return false;
}
function cabecaE(e,h){
  h=h.map(function(s){return t(s.replace(/^[\s,;|–—-]+|[\s,;|–—(-]+$/g,''));}).filter(Boolean);
  if(h.length===1){var p=h[0].split(/\t|\s[–—|-]\s|\s*\|\s*/).map(t).filter(Boolean);if(p.length===1&&/,/.test(h[0]))p=h[0].split(/,\s*/);h=p;}
  else h=h.map(function(s){return s.replace(/\t/g,' ');});
  if(!h.length)return;
  var i=-1;h.some(function(s,k){if(CARGO.test(s)){i=k;return true;}return false;});
  if(i<0)i=h.length>1?1:0;
  e.cargo=bonito(h[i]);
  var o=h.filter(function(_,k){return k!==i;});
  if(o[0]){
    var tp=/\s[–-]\s(Carteira assinada|Est[aá]gio|Jovem Aprendiz|Tempor[aá]rio|Aut[oô]nomo|Freelancer|Informal)$/i.exec(o[0]);if(tp){e.tipo=tp[1];o[0]=o[0].slice(0,tp.index);}
    var c=/^(.*?)(?:,\s*|\s[-–]\s)([A-ZÀ-Ú][A-Za-zÀ-ú ]+(?:\s*[-\/]\s*(?:[A-Z]{2}))?)$/.exec(o[0]);if(c&&!/ltda|s\.?a\b|eireli/i.test(c[2])){e.emp=t(c[1]);e.cidade=t(c[2]);}else e.emp=t(o[0]);
    if(e.emp===e.emp.toUpperCase()&&e.emp.length>6)e.emp=bonito(e.emp);
  }
  o.slice(1).forEach(function(s){if(!e.cidade&&s.length<40)e.cidade=s;else e.ativ+=s+'\n';});
}
function experiencia(ls){
  ls=junto(ls).map(function(l){return l.replace(/[ ]+/g,' ').trim();}).filter(Boolean);
  var R=/^(?:[•●▪*-]\s*)?(empresa|empregador|local|cargo(?: ocupado)?|fun[cç][aã]o|per[ií]odo|data|admiss[aã]o|sa[ií]da|demiss[aã]o|atividades?(?: (?:desenvolvidas|exercidas|realizadas))?|atribui[cç][oõ]es|responsabilidades|principais atividades|descri[cç][aã]o|cidade)\s*:\s*(.*)$/i;
  var rot=ls.filter(function(l){return /^(?:[•●▪*-]\s*)?(empresa|cargo|fun[cç][aã]o|empregador)[^:]{0,12}:/i.test(l);}).length,its=[],e;
  if(rot>=2||(rot===1&&ls.length<8)){
    var vis={};
    function novo(){e=novoE();its.push(e);vis={};}
    novo();
    // "Empresa: X   Cargo: Y" na mesma linha vira duas
    var q=[];ls.forEach(function(l){l.replace(/(?:\t|\s[-–|]\s|\s{1,})(?=(?:cargo|fun[cç][aã]o|per[ií]odo)\s*:)/ig,'\n').split('\n').forEach(function(p){if(t(p))q.push(t(p));});});
    q.forEach(function(l){
      var m=R.exec(l);
      if(!m){if(!poe(e,l)||FAIXA.exec(l)[0].length<l.length*.5)e.ativ+=l.replace(BUL,'')+'\n';return;}
      var k=sem(m[1]).slice(0,4),v=t(m[2]);
      k=({empr:'emp',loca:'emp',carg:'cargo',func:'cargo',peri:'per',data:'per',admi:'adm',said:'sai',demi:'sai',cida:'cid'})[k]||'ativ';
      if((k==='emp'||k==='cargo')&&(vis[k]||(vis.ativ&&vis.emp)))novo();
      vis[k]=1;
      if(k==='emp'||k==='cargo'){var f=FAIXA.exec(v);if(f){poe(e,v);v=v.replace(f[0],'').replace(/[\s,–(-]+$/,'');}e[k]=bonito(v);}
      else if(k==='per'){if(!poe(e,v)){var d=data(v);if(d.a){e.iniM=d.m;e.iniA=d.a;}}}
      else if(k==='adm'){var a=data(v);e.iniM=a.m;e.iniA=a.a;}
      else if(k==='sai'){if(new RegExp(AGORA,'i').test(v))e.atual=true;else{var s=data(v);e.fimM=s.m;e.fimA=s.a;}}
      else if(k==='cid')e.cidade=v;else if(v)e.ativ+=v.replace(BUL,'')+'\n';
    });
  }else{
    var ix=[];ls.forEach(function(l,i){if((FAIXA.test(l)||DESDE.test(l))&&l.length<130)ix.push(i);});
    if(!ix.length){
      if(!ls.length)return [];
      e=novoE();cabecaE(e,[ls[0].replace(BUL,'')]);e.ativ=ls.slice(1).map(function(l){return l.replace(BUL,'');}).join('\n');
      return [e];
    }
    var k=Math.min(ix[0],2);
    ix.forEach(function(r,n){
      e=novoE();its.push(e);poe(e,ls[r]);
      var fx=(FAIXA.exec(ls[r])||DESDE.exec(ls[r]))[0],resto=t(ls[r].replace(fx,' ').replace(/per[ií]odo\s*:?/i,'').replace(BUL,'').replace(/^[\s,|–()-]+|[\s,|–(-]+$/g,''));
      var h=[],s;for(s=Math.max(r-k,n?ix[n-1]+1:0);s<r;s++)h.push(ls[s].replace(BUL,''));
      if(resto)h.push(resto);
      var fim=n+1<ix.length?ix[n+1]-k:ls.length,d=r+1;
      if(h.length<2&&d<fim&&!BUL.test(ls[d])&&ls[d].length<75&&!/[.;]$/.test(ls[d])&&!/\t|\s[|–—-]\s/.test(h[0]||'')){h.push(ls[d]);d++;}
      cabecaE(e,h);
      e.ativ+=ls.slice(d,fim).map(function(l){return l.replace(BUL,'').replace(/^(principais )?(atividades|atribui[cç][oõ]es|responsabilidades)[^:]{0,20}:\s*/i,'');}).filter(Boolean).join('\n');
    });
  }
  return its.filter(function(e){e.ativ=t(e.ativ);return e.cargo||e.emp||e.ativ;}).map(function(e){if(!e.cargo&&!e.emp){var p=e.ativ.split('\n');e.cargo=p.shift();e.ativ=p.join('\n');}return e;});
}
function cursos(ls){
  return junto(ls).map(function(l){return t(l.replace(BUL,''));}).filter(function(l){return l.length>2;}).map(function(l){
    var c={nome:'',inst:'',ano:'',horas:''},m=/\(?\b(\d{1,4})\s*(?:h\b|hs\b|hrs?\b|horas)(?:\/aula)?\)?/i.exec(l);
    if(m){c.horas=m[1];l=l.replace(m[0],' ');}
    var a=anos(l);if(a.length){c.ano=a[a.length-1];l=l.replace(FAIXA,' ').replace(new RegExp('\\(?(?:\\d{1,2}\\/)?\\b(?:19|20)\\d{2}\\b\\)?','g'),' ');}
    l=l.replace(/\b(carga hor[aá]ria|conclu[ií]do( em)?|conclus[aã]o)\s*:?/ig,' ').replace(/^curso( de)?\s*:?\s+/i,'');
    var p=l.split(/\t|\s[–—|-]\s?|,\s|\s\|\s/).map(function(s){return t(s.replace(/^[\s,–()-]+|[\s,–(-]+$/g,''));}).filter(Boolean);
    c.nome=p.shift()||'';c.inst=p.join(', ');return c;
  }).filter(function(c){return c.nome;});
}
function parse(txt){
  txt=String(txt||'').replace(/\r/g,'').replace(/[\u00a0\u2000-\u200a]/g,' ').replace(/[\u200b\ufeff\u00ad]/g,'').replace(/ﬁ/g,'fi').replace(/ﬂ/g,'fl');
  var cv={tipo:'normal',antigo:txt},todas=txt.split('\n'),s=separa(txt);
  topo(cv,todas,s);
  function corre(k){return junto(s[k]||[]).map(function(l){return t(l.replace(BUL,'').replace(/\t/g,' '));}).filter(Boolean);}
  cv.objetivo=corre('obj').join(' ');cv.resumo=corre('res').join(' ');
  cv.formacao=formacao(s.form||[]);cv.exp=experiencia(s.exp||[]);
  // cursos com nível de ensino que caíram em "cursos" continuam em cursos; o contrário também é aceito
  cv.cursos=cursos(s.cur||[]);
  var hs=[];corre('hab').forEach(function(l){l.replace(/\s*[•●·|]\s*/g,';').split(';').forEach(function(p){(/,/.test(p)&&(p.length>45||p.split(',').length>2)?p.split(/,\s*|\s+e\s+(?=[^,]*$)/):[p]).forEach(function(q){q=t(q).replace(/\.$/,'');if(q&&q.length<80&&hs.indexOf(q)<0)hs.push(q.charAt(0).toUpperCase()+q.slice(1));});});});
  cv.hab=hs;
  cv.idiomas=[];corre('idi').join(';').split(/[;•|]|,\s(?=[A-ZÀ-Ú])/).forEach(function(p){p=t(p);if(!p)return;
    var m=/(b[aá]sico|intermedi[aá]rio|avan[cç]ado|fluente|nativo)/i.exec(p),n=t(p.replace(/\(?\s*(n[ií]vel)?\s*(b[aá]sico|intermedi[aá]rio|avan[cç]ado|fluente|nativo)\s*\)?/i,'').replace(/[\s:–(-]+$/,''));
    if(n&&n.length<30)cv.idiomas.push({l:bonito(n),n:m?({bas:'Básico',int:'Intermediário',ava:'Avançado',flu:'Fluente',nat:'Nativo'})[sem(m[1]).slice(0,3)]:''});});
  cv.ativs=[];(s.ati||[]).map(t).filter(Boolean).forEach(function(l){
    if(BUL.test(l)&&cv.ativs.length&&cv.ativs[cv.ativs.length-1].cab){var u=cv.ativs[cv.ativs.length-1];u.desc+=(u.desc?'\n':'')+l.replace(BUL,'');return;}
    var a=anos(l),b=BUL.test(l),p=l.replace(BUL,'').replace(/\t.*$/,'').replace(/\(?\b(19|20)\d{2}\b\)?/g,'').replace(/[\s,–-]+$/,'');
    var ul=cv.ativs[cv.ativs.length-1];
    if(!b&&ul&&ul.cab&&!ul.onde&&!ul.desc&&!a.length){ul.onde=p;return;}
    cv.ativs.push({tipo:'',oque:p,onde:'',ano:a[0]||'',desc:'',cab:!b});});
  cv.ativs.forEach(function(a){delete a.cab;});
  cv.disp=[];cv.extra=corre('inf').filter(function(l){
    if(cv.cnh&&/^(possui )?(cnh|carteira|habilita)/i.test(l)&&l.length<45)return false;
    var m=/^disponibilidade\s*:\s*(.+)$/i.exec(l);if(!m)return true;
    m[1].split(/,\s*/).forEach(function(q){q=t(q);cv.disp.push(q.charAt(0).toUpperCase()+q.slice(1));});return false;}).join('\n');
  if(!cv.exp.length&&cv.ativs.length)cv.tipo='primeiro';
  return cv;
}
return {parse:parse,textoPdf:textoPdf,textoDocx:textoDocx};
})();
if(typeof module!=='undefined')module.exports=IMPORTAR;
