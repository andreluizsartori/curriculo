/* Do currículo (dados) para seções, folha A4 (PDF e prévia) e Word. */
var MOTOR=(function(){
"use strict";
var S=(typeof SUG!=='undefined')?SUG:require('./sugestoes.js');
var M3=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
function t(s){return String(s==null?'':s).trim();}
// Só caracteres que a fonte padrão do PDF conhece (tira emoji, troca aspas etc.)
function limpo(s){
  return t(s).normalize('NFC').replace(/[\u2010-\u2012\u2212]/g,'-').replace(/[\u00a0\u2000-\u200a\u202f\t]/g,' ')
   .replace(/[\u25cf\u25aa\u25e6\uf0b7\u2219]/g,'•').replace(/[^\x20-\x7e\u00a1-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2022\u2026\u20ac\n]/g,'').replace(/ {2,}/g,' ');
}
function junta(a,sep){return a.map(t).filter(Boolean).join(sep);}
function idade(n,hoje){
  var m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t(n));if(!m)return null;
  var h=hoje||new Date(),d=+m[1],me=+m[2],a=+m[3],x=new Date(a,me-1,d);
  if(x.getDate()!==d||x.getMonth()!==me-1)return null;
  var i=h.getFullYear()-a;if(h.getMonth()+1<me||(h.getMonth()+1===me&&h.getDate()<d))i--;
  return i>=0&&i<110?i:null;
}
function mesAno(m,a){return t(a)?(t(m)?M3[+m-1]+'/'+t(a):t(a)):'';}
function periodo(e){
  var i=mesAno(e.iniM,e.iniA),f=e.atual?'atual':mesAno(e.fimM,e.fimA);
  if(i&&f)return i===f?i:i+(e.atual?' - atual':' a '+f);
  if(i)return i; if(e.atual)return 'Atual'; return f;
}
function nivel(id){for(var k=0;k<S.NIVEIS.length;k++)if(S.NIVEIS[k].id===id)return S.NIVEIS[k];return {n:'',r:''};}
function formTitulo(f){
  var n=nivel(f.nivel),nome=n.r||n.n,c=t(f.curso);
  if(f.nivel==='eja')nome='EJA – '+(f.etapa||'Ensino Médio');
  if(!n.c||!c)return nome||c;
  if(f.nivel==='grad'&&f.grau)return f.grau+' em '+c;
  if(f.nivel==='esp'&&/^mba\b/i.test(c))return c;
  if(f.nivel==='tec')return /^t[ée]cnic/i.test(c)?c:'Técnico em '+c;
  return nome+' em '+c;
}
function formData(f){
  var i=t(f.ini),x=t(f.fim);
  if(f.sit==='and'){return x?'Em andamento, conclusão em '+x:(i?'Em andamento, desde '+i:'Em andamento');}
  if(f.sit==='inc')return x?'Incompleto ('+x+')':(i?'Incompleto ('+i+')':'Incompleto');
  if(f.sit==='tranc')return 'Trancado'+(x?' em '+x:'');
  if(x)return i&&i!==x?i+' a '+x:'Concluído em '+x;
  return f.sit==='conc'?'Concluído':'';
}
function linhas(s){return limpo(s).split('\n').map(function(x){return x.replace(/^\s*(?:[•*>]|-(?=\s))\s*/,'').trim();}).filter(Boolean);}
function endereco(e){
  if(!e||e.modo==='nao')return '';
  var cid=junta([e.cidade,e.uf],' - ');
  if(e.modo!=='completo')return junta([e.bairro,cid],', ');
  var r=junta([e.rua,e.num],', ');if(t(e.comp))r=junta([r,e.comp],', ');
  return junta([r,e.bairro,cid,t(e.cep)?'CEP '+e.cep:''],', ');
}
function curto(u){return t(u).replace(/^https?:\/\//i,'').replace(/^www\./i,'').replace(/\/$/,'');}
function cabecalho(cv){
  var l=[],fones=[];
  if(t(cv.tel))fones.push(t(cv.tel)+(cv.whats?' (WhatsApp)':''));
  if(t(cv.tel2))fones.push(t(cv.tel2)+(t(cv.tel2nome)?' (recado: '+t(cv.tel2nome)+')':''));
  l.push(junta(fones.concat([cv.email]),'  |  '));
  if(t(cv.link))l.push(curto(cv.link));
  l.push(endereco(cv.end));
  var p=[],i=idade(cv.nasc);
  if(cv.mostraNasc==='idade'&&i!=null)p.push(i+' anos');
  if(cv.mostraNasc==='data'&&t(cv.nasc))p.push('Nascimento: '+cv.nasc);
  if(t(cv.civil))p.push(cv.civil);
  if(t(cv.cnh))p.push('CNH '+cv.cnh);
  l.push(p.join('  |  '));
  return {nome:limpo(cv.nome)||'Seu nome',linhas:l.map(limpo).filter(Boolean)};
}
function chaveData(e){return e.atual?999999:(+t(e.fimA)||+t(e.iniA)||0)*100+(+e.fimM||0);}
function secoes(cv){
  var r=[],prim=cv.tipo==='primeiro';
  var obj=linhas(cv.objetivo);if(!obj.length&&t(cv.cargo))obj=[limpo(cv.cargo)];
  var sObj=obj.length?{t:'Objetivo',i:obj.map(function(x){return {k:'p',x:x};})}:null;
  var sRes=t(cv.resumo)?{t:'Resumo Profissional',i:linhas(cv.resumo).map(function(x){return {k:'p',x:x};})}:null;
  var forms=(cv.formacao||[]).filter(function(f){return f.nivel||t(f.curso)||t(f.inst);});
  var sForm=forms.length?{t:'Formação Acadêmica',i:forms.map(function(f){
    var sub=[junta([f.inst,f.cidade],', ')];
    if(f.sit==='and'){if(t(f.serie))sub.push(f.serie);if(t(f.turno))sub.push('período '+f.turno.toLowerCase());}
    return {k:'e',a:limpo(formTitulo(f)),d:limpo(formData(f)),s:limpo(junta(sub,' – ')),b:[]};})}:null;
  var exps=(cv.exp||[]).filter(function(e){return t(e.cargo)||t(e.emp);}).map(function(e,i){return {e:e,i:i};})
    .sort(function(a,b){return chaveData(b.e)-chaveData(a.e)||a.i-b.i;}).map(function(x){return x.e;});
  var sExp=exps.length?{t:'Experiência Profissional',i:exps.map(function(e){
    var tit=t(e.cargo)||t(e.emp),sub=t(e.cargo)?junta([e.emp,e.cidade],', '):t(e.cidade);
    if(t(e.tipo))sub=junta([sub,e.tipo],' – ');
    return {k:'e',a:limpo(tit),d:periodo(e),s:limpo(sub),b:linhas(e.ativ)};})}:null;
  var at=(cv.ativs||[]).filter(function(a){return t(a.oque);});
  var sAt=at.length?{t:'Atividades Complementares',i:at.map(function(a){return {k:'e',a:limpo(a.oque),d:limpo(a.ano),s:limpo(a.onde),b:linhas(a.desc)};})}:null;
  var cs=(cv.cursos||[]).filter(function(c){return t(c.nome);});
  var sCur=cs.length?{t:'Cursos e Certificados',i:cs.map(function(c){
    var x=junta([c.inst,c.ano],', ');if(t(c.horas))x=junta([x,'('+t(c.horas).replace(/\D/g,'')+' horas)'],' ');
    return {k:'l',a:limpo(c.nome),x:limpo(x)};})}:null;
  var hs=(cv.hab||[]).map(limpo).filter(Boolean),sHab=hs.length?{t:'Habilidades',i:[{k:'p',x:hs.join('  •  ')}],lista:hs}:null;
  var ids=(cv.idiomas||[]).filter(function(x){return t(x.l);});
  var sId=ids.length?{t:'Idiomas',i:ids.map(function(x){return {k:'l',a:limpo(x.l),x:limpo(x.n)};})}:null;
  var inf=[];if((cv.disp||[]).length)inf.push({k:'l',a:'Disponibilidade',sep:': ',x:cv.disp.map(function(x,i){return i?x.toLowerCase():x;}).join(', ')});
  linhas(cv.extra).forEach(function(x){inf.push({k:'p',x:x});});
  var sInf=inf.length?{t:'Informações Adicionais',i:inf}:null;
  (prim?[sObj,sForm,sExp,sCur,sAt,sHab,sId,sInf]:[sObj,sRes,sExp,sForm,sCur,sHab,sId,sAt,sInf]).forEach(function(x){if(x)r.push(x);});
  return r;
}

/* ---------- Folha ---------- */
var PT=0.352778,W=210,H=297;
var CORES={preto:'#1c1c1c',azul:'#1f4e8c',verde:'#1d6a4c',vinho:'#8a2437',cinza:'#4a5560'};
function monta(cv,doc,tam){
  var pgs=[[]],mx=18,larg=W-2*mx,y=16,cor=CORES[cv.cor]||CORES.preto,mod=cv.modelo||'classico',lh=1.32;
  function ops(){return pgs[pgs.length-1];}
  function fonte(sz,b){doc.setFont('helvetica',b?'bold':'normal');doc.setFontSize(sz);}
  function larg_(s,sz,b){fonte(sz,b);return doc.getTextWidth(s);}
  function quebra(s,sz,b,w){
    var ps=s.split(/\s+/),r=[],c='';
    ps.forEach(function(p){
      while(larg_(p,sz,b)>w){var n=p.length-1;while(n>1&&larg_(p.slice(0,n),sz,b)>w)n--;if(c){r.push(c);c='';}r.push(p.slice(0,n));p=p.slice(n);}
      var x=c?c+' '+p:p;if(larg_(x,sz,b)>w){r.push(c);c=p;}else c=x;});
    if(c)r.push(c);return r.length?r:[''];
  }
  function txt(s,x,sz,b,c){ops().push({o:'t',s:s,x:x,y:y+sz*PT*0.8,z:sz,b:!!b,c:c||'#1c1c1c',w:larg_(s,sz,b)});}
  function cabe(h){if(y+h>H-15){pgs.push([]);y=16;}}
  var cab=cabecalho(cv),foto=cv.querFoto&&cv.foto,fw=27,fh=36,faixa=mod==='faixa';
  var wCab=larg-(foto?fw+7:0),zN=faixa||mod==='moderno'?24:21,centro=mod==='classico'&&!foto;
  var nl=quebra(cab.nome,zN,true,wCab);if(nl.length>1){zN-=4;nl=quebra(cab.nome,zN,true,wCab);}
  var y0=y,cl=[];cab.linhas.forEach(function(l){quebra(l,tam-.5,false,wCab).forEach(function(q){cl.push(q);});});
  if(faixa){
    var hf=14+nl.length*zN*PT*1.15+2+cl.length*tam*PT*lh+7;if(foto)hf=Math.max(hf,fh+18);
    ops().push({o:'r',x:0,y:0,w:W,h:hf,c:cor});y=foto?Math.max(11,(hf-(nl.length*zN*PT*1.15+2+cl.length*tam*PT*lh))/2):12;
    if(foto)ops().push({o:'i',x:W-mx-fw,y:(hf-fh)/2,w:fw,h:fh,s:cv.foto});
  }else if(foto)ops().push({o:'i',x:W-mx-fw,y:y,w:fw,h:fh,s:cv.foto});
  nl.forEach(function(l){txt(l,centro?W/2-larg_(l,zN,true)/2:mx,zN,true,faixa?'#ffffff':(mod==='moderno'?cor:'#111111'));y+=zN*PT*1.15;});
  y+=2;
  cl.forEach(function(l){txt(l,centro?W/2-larg_(l,tam-.5)/2:mx,tam-.5,false,faixa?'#ffffff':'#333333');y+=tam*PT*lh;});
  if(faixa)y=hf+5; else {if(foto)y=Math.max(y,y0+fh);y+=3;}
  var alt=tam*PT*lh,bul=4;
  secoes(cv).forEach(function(s){
    var h1=tam*1.12,altT=h1*PT*1.3+3.2,pr=s.i[0],min;
    min=pr.k==='e'?(1+(pr.s?1:0)+(pr.b.length?1:0))*alt:Math.min(2,pr.k==='p'?quebra(pr.x,tam,false,larg).length:1)*alt;
    y+=tam*.24;cabe(altT+min);
    if(mod==='classico'){txt(s.t.toUpperCase(),mx,h1,true,cor);y+=h1*PT*1.3;ops().push({o:'l',x:mx,y:y,w:larg,c:cor==='#1c1c1c'?'#777777':cor,e:.25});}
    else {txt(s.t,mx,h1+1,true,cor);y+=h1*PT*1.42;ops().push({o:'l',x:mx,y:y,w:mod==='moderno'?larg:16,c:cor,e:mod==='moderno'?.5:.9});}
    y+=2.2;
    s.i.forEach(function(it,n){
      if(it.k==='p'){quebra(it.x,tam,false,larg).forEach(function(q){cabe(alt);txt(q,mx,tam);y+=alt;});return;}
      if(it.k==='l'){
        var a=it.a+(it.x?(it.sep||' – '):''),wa=larg_(a,tam,true);
        if(!it.x){quebra(a,tam,true,larg).forEach(function(q){cabe(alt);txt(q,mx,tam,true);y+=alt;});return;}
        if(wa<larg*.75){
          var ps=it.x.split(' '),c='';while(ps.length&&larg_(c?c+' '+ps[0]:ps[0],tam)<=larg-wa){c=c?c+' '+ps[0]:ps[0];ps.shift();}
          cabe(alt);txt(a,mx,tam,true);if(c)txt(c,mx+wa,tam);y+=alt;
          if(ps.length)quebra(ps.join(' '),tam,false,larg).forEach(function(q){cabe(alt);txt(q,mx,tam);y+=alt;});
        }else quebra(a+it.x,tam,false,larg).forEach(function(q){cabe(alt);txt(q,mx,tam);y+=alt;});
        return;
      }
      if(n)y+=tam*.13;
      var wd=it.d?larg_(it.d,tam-.5):0,ta=quebra(it.a,tam,true,larg-(wd?wd+5:0));
      cabe((ta.length+(it.s?1:0)+(it.b.length?1:0))*alt);
      ta.forEach(function(q,j){txt(q,mx,tam,true);if(!j&&it.d)txt(it.d,W-mx-wd,tam-.5,false,'#444444');y+=alt;});
      if(it.s)quebra(it.s,tam,false,larg).forEach(function(q){cabe(alt);txt(q,mx,tam,false,'#333333');y+=alt;});
      it.b.forEach(function(b){quebra(b,tam,false,larg-bul).forEach(function(q,j){cabe(alt);if(!j)txt('•',mx+.6,tam);txt(q,mx+bul,tam);y+=alt;});});
    });
  });
  return pgs;
}
function novoDoc(){return new window.jspdf.jsPDF({unit:'mm',format:'a4',compress:true});}
function folha(cv){
  var doc=novoDoc(),mel=null,tams=[11.5,11,10.5,10];
  tams.forEach(function(z){var p=monta(cv,doc,z);if(!mel||p.length<mel.length)mel=p;});
  return mel;
}
function pdf(cv,pgs){
  var d=novoDoc();pgs=pgs||folha(cv);
  d.setProperties({title:'Currículo - '+limpo(cv.nome),author:limpo(cv.nome)});
  pgs.forEach(function(p,n){
    if(n)d.addPage();
    p.forEach(function(o){
      if(o.o==='t'){d.setFont('helvetica',o.b?'bold':'normal');d.setFontSize(o.z);d.setTextColor(o.c);d.text(o.s,o.x,o.y);}
      else if(o.o==='r'){d.setFillColor(o.c);d.rect(o.x,o.y,o.w,o.h,'F');}
      else if(o.o==='l'){d.setDrawColor(o.c);d.setLineWidth(o.e);d.line(o.x,o.y,o.x+o.w,o.y);}
      else if(o.o==='i')d.addImage(o.s,'JPEG',o.x,o.y,o.w,o.h);
    });
  });
  return d.output('blob');
}
function pinta(cv,p,cnv,px,img){
  var e=px/W,g=cnv.getContext('2d');cnv.width=px;cnv.height=Math.round(px*H/W);
  g.fillStyle='#fff';g.fillRect(0,0,cnv.width,cnv.height);g.textBaseline='alphabetic';
  p.forEach(function(o){
    if(o.o==='t'){g.fillStyle=o.c;g.font=(o.b?'bold ':'')+(o.z*PT*e)+'px Helvetica,Arial,"Liberation Sans",Roboto,sans-serif';
      var w=g.measureText(o.s).width||1;g.save();g.translate(o.x*e,o.y*e);g.scale(o.w*e/w,1);g.fillText(o.s,0,0);g.restore();}
    else if(o.o==='r'){g.fillStyle=o.c;g.fillRect(o.x*e,o.y*e,o.w*e,o.h*e);}
    else if(o.o==='l'){g.fillStyle=o.c;g.fillRect(o.x*e,o.y*e,o.w*e,Math.max(1,o.e*e));}
    else if(o.o==='i'&&img)g.drawImage(img,o.x*e,o.y*e,o.w*e,o.h*e);
  });
}

/* ---------- Word ---------- */
function x(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function word(cv){
  var z=new window.JSZip(),c=(CORES[cv.cor]||CORES.preto).slice(1),mod=cv.modelo||'classico',foto=cv.querFoto&&cv.foto,b=[];
  function r(s,o){o=o||{};return '<w:r><w:rPr>'+(o.b?'<w:b/>':'')+(o.c?'<w:color w:val="'+o.c+'"/>':'')+(o.z?'<w:sz w:val="'+o.z+'"/>':'')+'</w:rPr><w:t xml:space="preserve">'+x(s)+'</w:t></w:r>';}
  function p(rs,pp){b.push('<w:p><w:pPr>'+(pp||'')+'</w:pPr>'+rs+'</w:p>');}
  var jc=mod==='classico'&&!foto?'<w:jc w:val="center"/>':'',cab=cabecalho(cv),im='';
  if(foto){
    z.file('word/media/foto.jpg',cv.foto.split(',')[1],{base64:true});
    im='<w:r><w:drawing><wp:anchor distT="0" distB="0" distL="114300" distR="0" simplePos="0" relativeHeight="2" behindDoc="0" locked="0" layoutInCell="1" allowOverlap="0"><wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="margin"><wp:align>right</wp:align></wp:positionH><wp:positionV relativeFrom="margin"><wp:align>top</wp:align></wp:positionV><wp:extent cx="972000" cy="1296000"/><wp:wrapSquare wrapText="bothSides"/><wp:docPr id="1" name="Foto" descr="Foto"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="1" name="foto.jpg"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="972000" cy="1296000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>';
  }
  p(im+r(cab.nome,{b:1,z:44,c:mod==='classico'?'111111':c}),'<w:spacing w:after="60"/>'+jc);
  cab.linhas.forEach(function(l){p(r(l,{c:'333333'}),'<w:spacing w:after="0"/>'+jc);});
  if(foto)for(var k=cab.linhas.length;k<5;k++)p('','<w:spacing w:after="0"/>');
  secoes(cv).forEach(function(s){
    p(r(mod==='classico'?s.t.toUpperCase():s.t,{b:1,z:25,c:c}),'<w:pStyle w:val="Heading1"/>');
    s.i.forEach(function(it){
      if(it.k==='p')p(r(it.x));
      else if(it.k==='l')p(r(it.a,{b:1})+(it.x?r((it.sep||' – ')+it.x):''));
      else{
        p(r(it.a,{b:1})+(it.d?'<w:r><w:tab/></w:r>'+r(it.d,{c:'444444'}):''),'<w:keepNext/><w:tabs><w:tab w:val="right" w:pos="9866"/></w:tabs><w:spacing w:before="60" w:after="0"/>');
        if(it.s)p(r(it.s,{c:'333333'}));
        it.b.forEach(function(q){p(r(q),'<w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr>');});
      }
    });
  });
  var ns='xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"',h='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  var ct='application/vnd.openxmlformats-officedocument.wordprocessingml.',rt='http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
  z.file('[Content_Types].xml',h+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpg" ContentType="image/jpeg"/><Override PartName="/word/document.xml" ContentType="'+ct+'document.main+xml"/><Override PartName="/word/styles.xml" ContentType="'+ct+'styles+xml"/><Override PartName="/word/numbering.xml" ContentType="'+ct+'numbering+xml"/></Types>');
  z.file('_rels/.rels',h+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rt+'officeDocument" Target="word/document.xml"/></Relationships>');
  z.file('word/_rels/document.xml.rels',h+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rt+'styles" Target="styles.xml"/><Relationship Id="rId3" Type="'+rt+'numbering" Target="numbering.xml"/>'+(foto?'<Relationship Id="rId2" Type="'+rt+'image" Target="media/foto.jpg"/>':'')+'</Relationships>');
  z.file('word/styles.xml',h+'<w:styles '+ns+'><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:lang w:val="pt-BR"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="40" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="single" w:sz="6" w:space="2" w:color="'+c+'"/></w:pBdr><w:spacing w:before="200" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr></w:style></w:styles>');
  z.file('word/numbering.xml',h+'<w:numbering '+ns+'><w:abstractNum w:abstractNumId="0"><w:multiLevelType w:val="hybridMultilevel"/><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="284" w:hanging="227"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>');
  z.file('word/document.xml',h+'<w:document '+ns+' xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><w:body>'+b.join('')+'<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1020" w:right="1020" w:bottom="1020" w:left="1020" w:header="500" w:footer="500" w:gutter="0"/></w:sectPr></w:body></w:document>');
  return z.generateAsync({type:'blob',mimeType:ct+'document',compression:'DEFLATE'});
}
function arquivo(cv,ext){
  var n=limpo(cv.nome).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^A-Za-z0-9 ]/g,'').trim().split(/\s+/).filter(Boolean);
  return (n.length?n.join('-'):'Meu')+'-Curriculo.'+ext;
}
return {secoes:secoes,cabecalho:cabecalho,folha:folha,pdf:pdf,pinta:pinta,word:word,arquivo:arquivo,idade:idade,periodo:periodo,formTitulo:formTitulo,formData:formData,CORES:CORES,limpo:limpo};
})();
if(typeof module!=='undefined')module.exports=MOTOR;
