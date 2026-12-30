/* Telas do aplicativo: início, etapas e final. Escrito para funcionar também em celular antigo. */
(function(){
"use strict";
var $=function(s,r){return (r||document).querySelector(s);},tela=$('#tela'),topo=$('#topo'),pe=$('#pe');
function h(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}
function t(s){return String(s==null?'':s).trim();}
var IC={
 novo:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M12 11.500v6M9 14.500h6"/></svg>',
 prim:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21v-9M12 14c0-4-3-6-7-6 0 4 3 6 7 6zM12 12c0-4 3-7 7.500-7 0 4.500-3 7-7.500 7z"/></svg>',
 mod:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13 7l4 4"/></svg>',
 zap:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/></svg>'};

/* ---------- guardar no celular ---------- */
var mem={},bd=null;
function abre(){
  if(bd)return bd;
  bd=new Promise(function(ok){
    try{var r=indexedDB.open('meu-curriculo',1);
      r.onupgradeneeded=function(){r.result.createObjectStore('cv',{keyPath:'id'});};
      r.onsuccess=function(){ok(r.result);};r.onerror=function(){ok(null);};
    }catch(e){ok(null);}
  });return bd;
}
function op(modo,f){return abre().then(function(d){if(!d)return null;return new Promise(function(ok,no){var x=d.transaction('cv',modo),q=f(x.objectStore('cv'));
  x.oncomplete=function(){ok(q&&q.result);};x.onerror=x.onabort=function(){no(x.error);};});});}
function todos(){return op('readonly',function(s){return s.getAll();}).then(function(l){return l||Object.keys(mem).map(function(k){return mem[k];});});}
function pega(id){if(mem[id])return Promise.resolve(mem[id]);return op('readonly',function(s){return s.get(id);}).then(function(c){if(c)mem[id]=c;return c;});}
var tm=null,erroG=false;
function grava(){
  clearTimeout(tm);tm=null;if(!cv)return Promise.resolve();
  cv.upd=Date.now();var c=cv;
  return op('readwrite',function(s){return s.put(c);}).catch(function(){if(!erroG){erroG=true;avisa('Não consegui salvar neste aparelho. Pode estar sem espaço.');}});
}
function logo(){clearTimeout(tm);tm=setTimeout(grava,500);}
document.addEventListener('visibilitychange',function(){if(document.hidden&&tm)grava();});
window.addEventListener('pagehide',function(){if(tm)grava();});

/* ---------- estado ---------- */
var cv=null,ed=null,pdfPronto=null,at=null;
function vazio(tipo){return {id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),tipo:tipo,upd:Date.now(),nome:'',querFoto:null,foto:null,tel:'',whats:true,tel2:'',tel2nome:'',email:'',link:'',
  end:{modo:'',cep:'',rua:'',num:'',comp:'',bairro:'',cidade:'',uf:''},nasc:'',mostraNasc:'nao',civil:'',cnh:'',cargo:'',objetivo:'',resumo:'',
  formacao:[],exp:[],ativs:[],cursos:[],hab:[],idiomas:[],disp:[],extra:'',modelo:'classico',cor:'preto',antigo:''};}
function ref(c){var p=c.split('.'),o=cv;for(var i=0;i<p.length-1;i++)o=o[p[i]];return [o,p[p.length-1]];}
function le(c){var r=ref(c);return r[0][r[1]];}
function poe(c,v){var r=ref(c);r[0][r[1]]=v;logo();}
function avisa(s){var a=$('#aviso');a.textContent=s;a.hidden=false;clearTimeout(at);at=setTimeout(function(){a.hidden=true;},2800);}
var libs={};
function carrega(u){return libs[u]||(libs[u]=new Promise(function(ok,no){var s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=function(){delete libs[u];s.remove();no(new Error('lib'));};document.head.appendChild(s);}));}

/* ---------- pedaços de tela ---------- */
function campo(rot,c,o){
  o=o||{};var v=le(c),id='f-'+c.replace(/\./g,'-');
  var a=' id="'+id+'" data-c="'+c+'"'+(o.m?' data-m="'+o.m+'"':'')+(o.ph?' placeholder="'+h(o.ph)+'"':'')+(o.im?' inputmode="'+o.im+'"':'')+(o.max?' maxlength="'+o.max+'"':'')+' autocomplete="off"'+(o.cap?' autocapitalize="'+o.cap+'"':'');
  return '<div class="cp"><label class="lb" for="'+id+'">'+rot+(o.opc?' <small>(se quiser)</small>':'')+'</label>'+
   (o.area?'<textarea'+a+' spellcheck="true" rows="'+(o.rows||4)+'">'+h(v)+'</textarea>':'<input type="'+(o.t||'text')+'"'+a+' value="'+h(v)+'">')+(o.nota?'<p class="nota">'+o.nota+'</p>':'')+'</div>';
}
function sel(rot,c,ops,o){
  o=o||{};var v=le(c),id='f-'+c.replace(/\./g,'-'),tem=false;
  var s=ops.map(function(x){var k=Array.isArray(x)?x[0]:x,n=Array.isArray(x)?x[1]:x;if(k===v)tem=true;return '<option value="'+h(k)+'"'+(k===v?' selected':'')+'>'+h(n)+'</option>';}).join('');
  if(v&&!tem)s+='<option selected value="'+h(v)+'">'+h(v)+'</option>';
  return '<div class="cp"><label class="lb" for="'+id+'">'+rot+'</label><select id="'+id+'" data-c="'+c+'"'+(o.re?' data-re="1"':'')+'>'+s+'</select></div>';
}
function escolha(c,ops){return '<div class="ops">'+ops.map(function(x){return '<button type="button" class="op" data-a="esc" data-k="'+c+'" data-v="'+h(JSON.stringify(x[0]))+'" aria-pressed="'+(le(c)===x[0])+'"><span>'+h(x[1])+(x[2]?'<small>'+h(x[2])+'</small>':'')+'</span></button>';}).join('')+'</div>';}
function ficha(n,on,a,v){return '<button type="button" class="fi" data-a="'+a+'" data-v="'+h(v==null?n:v)+'" aria-pressed="'+!!on+'">'+h(n)+'</button>';}
function dica(b,s){return '<div class="dica"><b>'+b+'</b>'+s+'</div>';}
function tit(a,b){return '<h2>'+a+'</h2>'+(b?'<p class="sub">'+b+'</p>':'');}
function antigo(){return cv.antigo?'<details class="ant"><summary>Ver o texto do currículo antigo</summary><pre>'+h(cv.antigo)+'</pre></details>':'';}
function prim(){return cv.tipo==='primeiro';}
var ANOS=(function(){var r=[['','Ano']],a=new Date().getFullYear();for(var i=a;i>=a-65;i--)r.push(String(i));return r;})();
var ANOSF=(function(){var r=[['','Ano']],a=new Date().getFullYear()+7;for(var i=a;i>=a-72;i--)r.push(String(i));return r;})();
var MES=[['','Mês']].concat(SUG.MESES.map(function(m,i){return [String(i+1),m];}));

/* ---------- listas (estudos, trabalhos, cursos, atividades) ---------- */
var LISTA={
 formacao:{novo:function(){return {nivel:'',curso:'',inst:'',cidade:'',sit:'',ini:'',fim:'',serie:'',turno:''};},
  add:'Adicionar escolaridade',mais:'Adicionar outra escolaridade',tit:'Escolaridade',
  res:function(f){return [MOTOR.formTitulo(f)||'Escolaridade',[f.inst,MOTOR.formData(f)].filter(Boolean).join(' · ')];},
  form:function(p,f){
    var n=null;SUG.NIVEIS.forEach(function(x){if(x.id===f.nivel)n=x;});
    var s='<div class="cp"><span class="lb">Qual é o nível?</span><div class="fichas">'+SUG.NIVEIS.map(function(x){return ficha(x.n,x.id===f.nivel,'nivel',x.id);}).join('')+'</div></div>';
    if(!n)return s;
    if(f.nivel==='eja')s+=sel('Qual etapa?',p+'etapa',['Ensino Médio','Ensino Fundamental']);
    if(f.nivel==='grad')s+=sel('Tipo de graduação',p+'grau',[['','Não sei / não informar'],'Bacharelado','Licenciatura']);
    if(n.c)s+=campo('Qual curso?',p+'curso',{ph:f.nivel==='tec'?'Ex.: Administração':(f.nivel==='esp'?'Ex.: Gestão de Pessoas':'Ex.: Pedagogia'),cap:'words'});
    s+=campo('Onde?',p+'inst',{ph:n.c?'Nome da instituição':'Nome da escola',cap:'words'})+campo('Cidade',p+'cidade',{opc:1,cap:'words'});
    s+='<div class="cp"><span class="lb">Como está?</span>'+escolha(p+'sit',[['conc','Já terminei'],['and','Ainda estou estudando'],['inc','Parei antes de terminar'],['tranc','Está trancado']])+'</div>';
    if(f.sit==='conc')s+='<div class="lado">'+(n.c?sel('Começou em',p+'ini',ANOS):'')+sel('Terminou em',p+'fim',ANOS)+'</div>';
    if(f.sit==='and'){
      s+='<div class="lado">'+(n.c?sel('Começou em',p+'ini',ANOS):'')+sel('Deve terminar em',p+'fim',ANOSF)+'</div>';
      s+='<div class="lado">'+campo(n.c?'Semestre ou fase':'Série ou ano',p+'serie',{ph:n.c?'Ex.: 3ª fase':'Ex.: 2º ano',opc:1})+sel('Período',p+'turno',[['','Escolher'],'Matutino','Vespertino','Noturno','Integral','EAD'])+'</div>';}
    if(f.sit==='inc'||f.sit==='tranc')s+=sel(f.sit==='inc'?'Estudou até':'Trancou em',p+'fim',ANOS);
    return s;}},
 exp:{novo:function(){return {cargo:'',emp:'',cidade:'',tipo:'',iniM:'',iniA:'',fimM:'',fimA:'',atual:false,ativ:''};},
  add:'Adicionar trabalho',mais:'Adicionar outro trabalho',tit:'Trabalho',
  res:function(e){return [t(e.cargo)||t(e.emp)||'Trabalho',[t(e.cargo)?e.emp:'',MOTOR.periodo(e)].filter(Boolean).join(' · ')];},
  form:function(p,e){
    return campo('Qual era o cargo?',p+'cargo',{ph:'Ex.: Vendedora',cap:'words'})+campo('Em qual empresa?',p+'emp',{ph:'Nome da empresa ou do patrão',cap:'words'})+
    '<div class="lado">'+campo('Cidade',p+'cidade',{opc:1,cap:'words'})+sel('Tipo',p+'tipo',[['','Não informar'],'Carteira assinada','Estágio','Jovem Aprendiz','Temporário','Autônomo','Freelancer','Informal'])+'</div>'+
    '<div class="lado">'+sel('Entrou em',p+'iniM',MES)+sel('<span aria-label="Ano de entrada">&nbsp;</span>',p+'iniA',ANOS)+'</div>'+
    '<div class="cp"><span class="lb">Ainda trabalha lá?</span>'+escolha(p+'atual',[[true,'Sim, trabalho lá hoje'],[false,'Não, já saí']])+'</div>'+
    (e.atual?'':'<div class="lado">'+sel('Saiu em',p+'fimM',MES)+sel('<span aria-label="Ano de saída">&nbsp;</span>',p+'fimA',ANOS)+'</div>')+
    campo('O que fazia lá?',p+'ativ',{area:1,rows:5,ph:'Uma tarefa por linha',nota:'Toque só no que for verdade, ou escreva com as suas palavras:'})+
    '<div class="fichas" id="sugs">'+sugs(p+'ativ',SUG.ativs(e.cargo))+'</div>'+
    dica('Dica','Comece pela tarefa mais importante e, se puder, coloque um número: “Atendimento de cerca de 40 clientes por dia”.');}},
 cursos:{novo:function(){return {nome:'',inst:'',ano:'',horas:''};},add:'Adicionar curso',mais:'Adicionar outro curso',tit:'Curso',
  res:function(c){return [t(c.nome)||'Curso',[c.inst,c.ano,c.horas?c.horas+' horas':''].filter(Boolean).join(' · ')];},
  form:function(p,c){return campo('Nome do curso',p+'nome',{ph:'Ex.: Informática básica',cap:'sentences'})+(t(c.nome)?'':'<div class="fichas">'+SUG.CURSOS.map(function(x){return ficha(x,false,'curso',x);}).join('')+'</div>')+
    campo('Onde fez?',p+'inst',{ph:'Ex.: SENAI, SENAC, internet',cap:'words'})+'<div class="lado">'+sel('Ano',p+'ano',ANOSF)+campo('Horas',p+'horas',{opc:1,im:'numeric',max:4,m:'num',ph:'Ex.: 40'})+'</div>';}},
 ativs:{novo:function(){return {tipo:'',oque:'',onde:'',ano:'',desc:''};},add:'Adicionar atividade',mais:'Adicionar outra atividade',tit:'Atividade',
  res:function(a){return [t(a.oque)||'Atividade',[a.onde,a.ano].filter(Boolean).join(' · ')];},
  form:function(p,a){
    var k=null;SUG.ATIV.forEach(function(x){if(x.id===a.tipo)k=x;});
    var s='<div class="cp"><span class="lb">O que foi?</span><div class="fichas">'+SUG.ATIV.map(function(x){return ficha(x.n,x.id===a.tipo,'atipo',x.id);}).join('')+'</div></div>';
    if(!k&&!t(a.oque))return s;
    return s+campo('Descreva em poucas palavras',p+'oque',{ph:k?k.ex:'',cap:'sentences'})+campo('Onde?',p+'onde',{opc:1,cap:'words'})+sel('Ano',p+'ano',ANOS)+
     campo('O que você fazia?',p+'desc',{area:1,opc:1,ph:'Uma tarefa por linha'})+(k?'<div class="fichas" id="sugs">'+sugs(p+'desc',k.s)+'</div>':'');}}
};
function sugs(c,l){var a=t(le(c)).split('\n').map(t);return l.map(function(x){return '<button type="button" class="fi" data-a="sug" data-k="'+c+'" data-v="'+h(x)+'" aria-pressed="'+(a.indexOf(x)>=0)+'">'+h(x)+'</button>';}).join('');}
function lista(k){
  var L=LISTA[k];
  return cv[k].map(function(o,i){var r=L.res(o);return '<div class="item"><b>'+h(r[0])+'</b><span>'+h(r[1])+'</span><div class="ac"><button type="button" data-a="edit" data-k="'+k+'" data-i="'+i+'">Alterar</button>'+
    (i&&k!=='exp'?'<button type="button" data-a="sobe" data-k="'+k+'" data-i="'+i+'">Subir</button>':'')+'<button type="button" class="rm" data-a="tira" data-k="'+k+'" data-i="'+i+'">Apagar</button></div></div>';}).join('')+
   '<button type="button" class="btn'+(cv[k].length?'':' pri')+'" data-a="novoi" data-k="'+k+'">'+(cv[k].length?L.mais:L.add)+'</button>';
}

/* ---------- etapas ---------- */
var ET={
 nome:{n:'Nome',v:function(){return tit('Qual é o seu nome completo?','Como está no documento, sem apelido.')+campo('Nome completo','nome',{cap:'words',m:'nome'});},
  ok:function(){return t(cv.nome).split(/\s+/).length>1?'':'Escreva o nome e o sobrenome.';}},
 foto:{n:'Foto',v:function(){
   var s=tit('Quer colocar foto?','A maioria das vagas não pede. Coloque só se a vaga pedir ou se você preferir.')+escolha('querFoto',[[false,'Sem foto','Recomendado, principalmente para vaga pela internet'],[true,'Com foto']]);
   if(cv.querFoto){
     if(corte)s+='<canvas class="corte" id="corte" width="300" height="400" aria-label="Ajuste da foto: arraste para posicionar"></canvas><label class="cp"><span class="lb">Aproximar</span><input type="range" id="zoom" min="1" max="4" step="0.01" value="'+corte.z+'"></label><div class="dupla"><button type="button" class="btn" data-a="gira">Girar</button><button type="button" class="btn pri" data-a="cortou">Usar esta foto</button></div>';
     else s+=(cv.foto?'<img class="ft" alt="Foto escolhida" src="'+h(cv.foto)+'">':'')+'<label class="btn'+(cv.foto?'':' pri')+'">'+(cv.foto?'Trocar a foto':'Tirar ou escolher a foto')+'<input type="file" accept="image/*" data-f="foto" hidden></label>'+(cv.foto?'':dica('Para ficar boa','Fundo claro, rosto de frente, boa luz e roupa simples.'));
   }return s;},
  ok:function(){if(corte)usaFoto();return cv.querFoto&&!cv.foto?'Escolha a foto ou toque em “Sem foto”.':'';}},
 contato:{n:'Contato',v:function(){return tit('Como a empresa fala com você?')+campo('Telefone com DDD','tel',{t:'tel',m:'fone',ph:'(47) 99999-9999'})+
   '<div class="cp"><span class="lb">Esse número tem WhatsApp?</span>'+escolha('whats',[[true,'Sim'],[false,'Não']])+'</div>'+
   campo('E-mail','email',{t:'email',cap:'none',ph:'nome.sobrenome@gmail.com',nota:'Prefira um e-mail com o seu nome, sem apelido.'})+
   campo('Telefone para recado','tel2',{t:'tel',m:'fone',opc:1})+campo('Recado com quem?','tel2nome',{opc:1,cap:'words',ph:'Ex.: Marlene (mãe)'})+campo('LinkedIn ou site','link',{opc:1,cap:'none',ph:'linkedin.com/in/seunome'});},
  ok:function(){var m=t(cv.email);if(m&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m))return 'O e-mail parece incompleto. Confira.';
    var d=t(cv.tel).replace(/\D/g,'');if(d&&d.length<10)return 'O telefone parece incompleto. Coloque o DDD.';
    return !d&&!m?'Coloque pelo menos um telefone ou um e-mail.':'';}},
 endereco:{n:'Endereço',v:function(){
   var e=cv.end,s=tit('Quer colocar o endereço?','Bairro e cidade já bastam: a empresa vê se você mora perto.')+escolha('end.modo',[['bairro','Só bairro e cidade','Recomendado'],['completo','Endereço completo'],['nao','Não colocar']]);
   if(!e.modo||e.modo==='nao')return s;
   s+='<div class="cp"><label class="lb" for="f-end-cep">CEP <small>(se souber, eu preencho o resto)</small></label><div class="lado"><input type="tel" id="f-end-cep" data-c="end.cep" data-m="cep" placeholder="00000-000" autocomplete="off" value="'+h(e.cep)+'"><button type="button" class="btn" style="margin-top:0" data-a="cep">Buscar</button></div><p class="nota" id="cepmsg" role="status"></p></div>';
   if(e.modo==='completo')s+=campo('Rua','end.rua',{cap:'words'})+'<div class="lado">'+campo('Número','end.num',{max:8})+campo('Complemento','end.comp',{opc:1,ph:'Casa 2'})+'</div>';
   s+=campo('Bairro','end.bairro',{cap:'words'})+'<div class="lado">'+campo('Cidade','end.cidade',{cap:'words'})+sel('Estado','end.uf',[['','Escolher']].concat(SUG.UFS))+'</div>';
   if(e.modo==='completo')s+='<button type="button" class="lk" data-a="achacep">Não sei o CEP: procurar pela rua</button><div id="ceps"></div>';
   return s;}},
 pessoais:{n:'Dados pessoais',v:function(){
   var i=MOTOR.idade(cv.nasc);
   return tit('Outros dados, se quiser','Nada aqui é obrigatório.')+campo('Data de nascimento','nasc',{t:'tel',m:'data',ph:'dd/mm/aaaa',opc:1,nota:cv.idadeTxt&&!cv.nasc?'O currículo antigo dizia '+h(cv.idadeTxt)+' anos, mas isso pode ter mudado. Com a data, eu calculo a idade certa.':(i!=null?i+' anos hoje.':'')})+
   '<div class="cp"><span class="lb">O que aparece no currículo?</span>'+escolha('mostraNasc',[['nao','Nada'],['idade','Só a idade',prim()?'Bom para vaga de Jovem Aprendiz':''],['data','A data de nascimento']])+'</div>'+
   sel('Carteira de motorista','cnh',[['','Não tenho / não colocar'],'A','B','AB','C','D','E','AC','AD','AE'])+
   sel('Estado civil','civil',[['','Não colocar (recomendado)'],'Solteira','Solteiro','Casada','Casado','União estável','Divorciada','Divorciado','Viúva','Viúvo'])+
   dica('Não coloque RG nem CPF','A empresa só pede na contratação, e o currículo passa por muitas mãos.');},
  ok:function(){if(t(cv.nasc)&&MOTOR.idade(cv.nasc)==null)return 'Confira a data de nascimento (dia/mês/ano).';return cv.mostraNasc!=='nao'&&!t(cv.nasc)?'Escreva a data de nascimento ou escolha “Nada”.':'';}},
 objetivo:{n:'Objetivo',v:function(){
   return tit('Que vaga você procura?','Diga o cargo. “Qualquer vaga” enfraquece o currículo.')+campo('Cargo ou área','cargo',{cap:'words'})+'<div class="fichas">'+(prim()?SUG.CARGOS1:SUG.CARGOSN).map(function(x){return ficha(x,cv.cargo===x,'cargo');}).join('')+'</div>'+
   campo('Frase do objetivo','objetivo',{area:1,rows:3,nota:'Toque em uma frase para usar e mude o que quiser:'})+'<div id="objs">'+objs()+'</div>'+
   (prim()?'':campo('Resumo de quem você é no trabalho','resumo',{area:1,rows:4,opc:1,ph:'Ex.: 8 anos em lojas de roupas, com experiência em caixa, vitrine e treinamento de novos vendedores.',nota:'De 2 a 4 linhas. Ajuda quem já tem experiência.'}));}},
 formacao:{n:'Escolaridade',v:function(){return tit('Seus estudos','Comece pelo mais alto. Quem fez faculdade não precisa colocar o fundamental.')+lista('formacao');}},
 exp:{n:'Experiência',v:function(){return tit('Onde você já trabalhou?',cv.exp.length?'O mais recente aparece primeiro na folha, eu organizo pelas datas.':'Vale carteira assinada, estágio, temporário e trabalho por conta.')+lista('exp')+
   (cv.exp.length?'':'<button type="button" class="btn" data-a="virap">Nunca trabalhei</button>');}},
 ativs:{n:'Atividades',v:function(){return tit(prim()?'O que você já fez além da escola?':'Alguma outra atividade?',prim()?'Sem emprego anterior, isto mostra responsabilidade. Pense em ajuda na família, igreja, escola, esporte.':'Voluntariado, projetos, esporte. Pule se não tiver.')+lista('ativs');}},
 cursos:{n:'Cursos',v:function(){return tit('Fez algum curso?',prim()?'Vale curso curto, gratuito e pela internet. Aqui eles fazem diferença.':'Coloque os que têm a ver com a vaga.')+lista('cursos');}},
 hab:{n:'Habilidades',v:function(){
   var b=(prim()?SUG.HAB1:SUG.HABN),o=cv.hab.filter(function(x){return b.indexOf(x)<0;});
   return tit('No que você é bom?','Escolha de 4 a 8, só o que você saberia explicar em uma entrevista.')+'<div class="fichas" style="margin-top:16px">'+o.concat(b).map(function(x){return ficha(x,cv.hab.indexOf(x)>=0,'hab');}).join('')+'</div>'+
   '<div class="cp"><label class="lb" for="outra">Outra habilidade</label><div class="lado"><input type="text" id="outra" autocomplete="off" autocapitalize="sentences"><button type="button" class="btn" style="margin-top:0;flex:0 0 116px" data-a="habn">Adicionar</button></div></div>';},
  ok:function(){var i=$('#outra');if(i&&t(i.value)){maisHab(t(i.value));}return '';}},
 idiomas:{n:'Idiomas',v:function(){return tit('Fala outro idioma?','Pule se não falar.')+'<div class="fichas" style="margin-top:16px">'+SUG.IDIOMAS.concat(cv.idiomas.map(function(x){return x.l;}).filter(function(x){return SUG.IDIOMAS.indexOf(x)<0;})).map(function(x){return ficha(x,cv.idiomas.some(function(i){return i.l===x;}),'idi');}).join('')+'</div>'+
   cv.idiomas.map(function(x,i){return sel('Nível de '+h(x.l),'idiomas.'+i+'.n',[['','Escolher']].concat(SUG.NIVEISID));}).join('');}},
 disp:{n:'Disponibilidade',v:function(){return tit('Quando você pode trabalhar?')+'<div class="fichas" style="margin-top:16px">'+SUG.DISP.concat(cv.disp.filter(function(x){return SUG.DISP.indexOf(x)<0;})).map(function(x){return ficha(x,cv.disp.indexOf(x)>=0,'disp');}).join('')+'</div>'+
   campo('Quer acrescentar mais alguma coisa?','extra',{area:1,opc:1,ph:'Ex.: veículo próprio'})+(prim()?dica('Está estudando?','Marque um período diferente do da escola, para a empresa ver que combina.'):'');}}
};
var ORD={normal:['nome','foto','contato','endereco','pessoais','objetivo','exp','formacao','cursos','hab','idiomas','ativs','disp'],
 primeiro:['nome','foto','contato','endereco','pessoais','objetivo','formacao','cursos','ativs','hab','idiomas','disp']};
function ordem(){return ORD[cv.tipo]||ORD.normal;}
function objs(){return SUG.objetivos(cv.tipo,cv.cargo).map(function(f){return '<button type="button" class="frase" data-a="obj" data-v="'+h(f)+'">'+h(f)+'</button>';}).join('');}

/* ---------- caminho (o botão voltar do Android funciona) ---------- */
var corte=null,vez=0;
function vai(u){if(location.hash==='#'+u)rota();else location.hash=u;}
function rota(){
  var p=location.hash.replace(/^#\/?/,'').split('/'),n=++vez;
  if(tm)grava();
  if(!p[0]||p[0]==='inicio'){cv=null;corte=null;return inicio();}
  if(p[0]==='dicas')return dicas();
  pega(p[0]).then(function(c){
    if(n!==vez)return;if(!c){location.replace('#/');return;}
    cv=c;ed=null;if(p[1]!=='foto')corte=null;
    if(p[1]==='final')return final();
    if(p[1]==='lido')return lido();
    if(!ET[p[1]]){location.replace('#/'+cv.id+'/nome');return;}
    if(p[2]!=null){if(!cv[p[1]]||!cv[p[1]][p[2]]){location.replace('#/'+cv.id+'/'+p[1]);return;}ed={k:p[1],i:+p[2]};}
    etapa(p[1]);
  });
}
function mostra(s){tela.innerHTML=s;window.scrollTo(0,0);}
function cabeca(txt,pc,sair){topo.innerHTML='<div class="in"><span class="eta">'+h(txt)+'</span><button type="button" class="sair" data-a="'+(sair||'casa')+'">'+(sair==='rever'?'Ver a folha':'Início')+'</button></div>'+(pc==null?'':'<div class="barra"><div><i style="width:'+pc+'%"></i></div></div>');}
function etapa(k,fica){
  var o=ordem(),i=o.indexOf(k),y=window.pageYOffset;if(i<0){o=o.concat([k]);i=o.length-1;}
  cabeca('Etapa '+(i+1)+' de '+o.length+' · '+ET[k].n,Math.round((i+1)/o.length*100),cv.pronto?'rever':'casa');
  if(ed){
    tela.innerHTML='<h2>'+LISTA[ed.k].tit+'</h2>'+LISTA[ed.k].form(ed.k+'.'+ed.i+'.',cv[ed.k][ed.i])+'<p class="erro" id="erro" role="alert"></p>'+antigo();
    pe.innerHTML='<div class="in"><button type="button" class="btn pri" data-a="pronto">Pronto</button></div>';
  }else{
    tela.innerHTML=ET[k].v()+'<p class="erro" id="erro" role="alert"></p>'+antigo();
    pe.innerHTML='<div class="in">'+(i?'<button type="button" class="btn volta" data-a="volta" data-k="'+k+'">Voltar</button>':'')+'<button type="button" class="btn pri" data-a="segue" data-k="'+k+'">'+(i===o.length-1?'Ver o currículo':(vaziaEt(k)?'Pular':'Continuar'))+'</button></div>';
    if(k==='foto'&&corte)ligaCorte();
  }
  window.scrollTo(0,fica?y:0);
}
function vaziaEt(k){return ({exp:!cv.exp.length,formacao:!cv.formacao.length,cursos:!cv.cursos.length,ativs:!cv.ativs.length,hab:!cv.hab.length,idiomas:!cv.idiomas.length})[k];}
function atual(){return location.hash.split('/')[2];}
function refaz(){etapa(atual(),true);}

/* ---------- início ---------- */
function inicio(){
  pe.innerHTML='';topo.innerHTML='';
  mostra('<h1>Meu Currículo</h1><p class="sub">Responda uma pergunta por vez. No fim, sai a folha pronta para enviar ou imprimir.</p>'+
   '<button type="button" class="porta pri" data-a="novo" data-v="normal">'+IC.novo+'<span><b>Novo currículo</b><span>Para quem já trabalhou</span></span></button>'+
   '<button type="button" class="porta" data-a="novo" data-v="primeiro">'+IC.prim+'<span><b>Primeiro emprego</b><span>Para quem nunca trabalhou ou quer ser Jovem Aprendiz</span></span></button>'+
   '<label class="porta" tabindex="0" id="lbarq">'+IC.mod+'<span><b>Modificar um currículo</b><span>Envie o PDF ou o Word antigo</span></span><input type="file" data-f="antigo" accept=".pdf,.docx,.doc,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/msword" hidden></label>'+
   '<div id="salvos"></div><p class="sec"><a class="lk" href="#/dicas">O que faz um currículo ser bom?</a></p>');
  todos().then(function(l){
    var d=$('#salvos');if(!d)return;l=l.filter(function(c){return t(c.nome)||c.exp.length||c.formacao.length;}).sort(function(a,b){return b.upd-a.upd;});
    if(!l.length)return;
    d.innerHTML='<div class="sec"><h3>Guardados neste aparelho</h3>'+l.map(function(c){return '<div class="salvo"><button type="button" class="ab" data-a="abrir" data-v="'+h(c.id)+'"><b>'+h(c.nome||'Sem nome')+'</b><span>'+(c.pronto?'':'Não terminado · ')+new Date(c.upd).toLocaleDateString('pt-BR')+'</span></button><button type="button" class="mn" data-a="mais" data-v="'+h(c.id)+'" aria-label="Opções de '+h(c.nome)+'">Opções</button></div><div class="menuc" id="m-'+h(c.id)+'" hidden><div class="dupla"><button type="button" class="btn" data-a="copia" data-v="'+h(c.id)+'">Fazer cópia</button><button type="button" class="btn" style="color:var(--danger)" data-a="apaga" data-v="'+h(c.id)+'">Apagar</button></div></div>';}).join('')+
    '<p class="nota">Ficam só neste aparelho. Se for de um cliente, apague depois de entregar.</p></div>';
  }).catch(function(){});
}
function dicas(){
  cabeca('Dicas');pe.innerHTML='<div class="in"><button type="button" class="btn pri" data-a="casa">Voltar ao início</button></div>';
  function ul(l){return '<ul>'+l.map(function(x){return '<li>'+x+'</li>';}).join('')+'</ul>';}
  mostra('<div class="guia"><h2>O que faz um currículo ser bom</h2><h3>Para todo mundo</h3>'+ul(['Uma página; duas só para quem tem muita experiência.','Objetivo com o cargo da vaga. Faça uma cópia e mude o objetivo para cada empresa.','Trabalho mais recente primeiro, com cargo, empresa, mês e ano.','O que você fazia em cada lugar, não só o nome do cargo. Números ajudam.','Uma coluna, letra comum e títulos conhecidos. Sites de vagas leem o arquivo por computador e se perdem com enfeites.','PDF para enviar pelo WhatsApp; Word se o site pedir.'])+
  '<h3>No primeiro emprego</h3>'+ul(['Não escreva “sem experiência”. Mostre estudos, cursos e atividades.','A escolaridade vem logo depois do objetivo, com a série e o período em que estuda.','Conte a ajuda no negócio da família, trabalho voluntário, projetos da escola, esporte.','De 3 a 5 qualidades que você consiga explicar com um exemplo.','Para Jovem Aprendiz, a idade pode ajudar: a vaga é para quem tem de 14 a 23 anos (sem limite para pessoa com deficiência).'])+
  '<h3>Deixe de fora</h3>'+ul(['RG, CPF, nome dos pais e religião.','Salário que quer ganhar, se a vaga não pedir.','E-mail com apelido.','Curso ou qualidade que não é verdade.'])+'</div>');
}

/* ---------- currículo antigo ---------- */
function leAntigo(f){
  var n=String(f.name||'').toLowerCase(),pdf=/\.pdf$/.test(n)||f.type==='application/pdf',dx=/\.docx$/.test(n)||/wordprocessingml/.test(f.type);
  cabeca('Lendo o arquivo');pe.innerHTML='';mostra('<h2>Lendo o currículo…</h2><p class="sub">Em celular mais antigo pode levar alguns segundos.</p>');
  function falha(tt,s){mostra('<h2>'+tt+'</h2><p class="sub">'+s+'</p><button type="button" class="btn pri" data-a="novo" data-v="normal">Montar do zero</button><button type="button" class="btn" data-a="casa">Voltar ao início</button>');}
  if(!pdf&&!dx)return falha('Este arquivo eu não consigo ler',/\.doc$/.test(n)?'É um Word antigo (.doc). Abra no Word, use “Salvar como” e escolha .docx ou PDF. Depois envie de novo.':'Envie um PDF ou um Word (.docx).');
  if(f.size>25e6)return falha('Arquivo grande demais','Envie um arquivo de até 25 MB.');
  Promise.all([new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(r.result);};r.onerror=no;r.readAsArrayBuffer(f);}),carrega('importar.js'),carrega(pdf?'lib/pdf.min.js':'lib/jszip.min.js')])
  .then(function(r){return pdf?IMPORTAR.textoPdf(r[0]):IMPORTAR.textoDocx(r[0]);})
  .then(function(tx){
    if(tx.replace(/\s/g,'').length<40)return falha('Este arquivo é uma foto do currículo','Não há texto dentro dele para eu ler. O melhor é montar do zero, olhando o antigo.');
    var c=vazio('normal'),p=IMPORTAR.parse(tx);Object.keys(p).forEach(function(k){c[k]=p[k];});c.querFoto=false;
    mem[c.id]=c;cv=c;return grava().then(function(){vai('/'+c.id+'/lido');});
  }).catch(function(e){
    if(window.console)console.error(e);
    falha(e&&e.name==='PasswordException'?'O PDF tem senha':'Não consegui abrir o arquivo',e&&e.name==='PasswordException'?'Peça o arquivo sem senha.':(e&&e.message==='lib'?'Faltou baixar uma parte do aplicativo. Ligue a internet e tente de novo.':'Ele pode estar com defeito. Tente enviar em outro formato.'));
  });
}
function lido(){
  cabeca('Currículo antigo');
  var pl=function(n,a,b){return n?n+' '+(n>1?b:a):'';},l=[['nome','Nome',cv.nome],['contato','Contato',[cv.tel,cv.email].filter(Boolean).join(', ')],['endereco','Endereço',[cv.end.bairro,cv.end.cidade].filter(Boolean).join(', ')],['objetivo','Objetivo',cv.objetivo||cv.resumo],
   ['exp','Experiência',pl(cv.exp.length,'trabalho','trabalhos')],['formacao','Escolaridade',pl(cv.formacao.length,'item','itens')],['cursos','Cursos',pl(cv.cursos.length,'curso','cursos')],['hab','Habilidades',pl(cv.hab.length,'item','itens')]].filter(function(x){return cv.tipo!=='primeiro'||x[0]!=='exp';});
  mostra(tit('Li o currículo. Confira comigo.','Posso ter trocado alguma coisa de lugar. Passe por todas as etapas antes de enviar.')+'<ul class="rev">'+l.map(function(x){return '<li><span><b>'+x[1]+':</b> '+(t(x[2])?h(String(x[2]).slice(0,70)):'<span style="color:var(--danger)">não encontrei</span>')+'</span><button type="button" data-a="ir" data-v="'+x[0]+'">Ver</button></li>';}).join('')+'</ul>'+(cv.foto?'':'<p class="nota">A foto não vem do arquivo antigo. Se quiser, coloque na etapa 2.</p>')+antigo());
  pe.innerHTML='<div class="in"><button type="button" class="btn pri" data-a="ir" data-v="nome">Conferir por etapas</button></div>';
}

/* ---------- foto ---------- */
function leFoto(f){
  var u=URL.createObjectURL(f),im=new Image();
  im.onload=function(){
    var e=Math.min(1,1400/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*e);c.height=Math.round(im.height*e);
    c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);corte={c:c,z:1,x:0,y:0};refaz();};
  im.onerror=function(){URL.revokeObjectURL(u);avisa('Não consegui abrir essa foto. Tente outra.');};im.src=u;
}
function pintaCorte(cn){
  var g=cn.getContext('2d'),W=cn.width,H=cn.height,b=Math.max(W/corte.c.width,H/corte.c.height)*corte.z,w=corte.c.width*b,l=corte.c.height*b,q=W/300;
  var mx=(w-W)/2/q,my=(l-H)/2/q;corte.x=Math.max(-mx,Math.min(mx,corte.x));corte.y=Math.max(-my,Math.min(my,corte.y));
  g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(corte.c,(W-w)/2+corte.x*q,(H-l)/2+corte.y*q,w,l);
}
function ligaCorte(){
  var c=$('#corte'),p=null;pintaCorte(c);
  function pos(e){var k=e.touches?e.touches[0]:e,r=c.getBoundingClientRect();return [k.clientX*300/r.width,k.clientY*300/r.width];}
  function ini(e){p=pos(e);e.preventDefault();}function mov(e){if(!p)return;var q=pos(e);corte.x+=q[0]-p[0];corte.y+=q[1]-p[1];p=q;pintaCorte(c);e.preventDefault();}function fim(){p=null;}
  if(window.PointerEvent){c.addEventListener('pointerdown',function(e){ini(e);if(c.setPointerCapture)c.setPointerCapture(e.pointerId);});c.addEventListener('pointermove',mov);c.addEventListener('pointerup',fim);c.addEventListener('pointercancel',fim);}
  else{c.addEventListener('touchstart',ini,{passive:false});c.addEventListener('touchmove',mov,{passive:false});c.addEventListener('touchend',fim);}
  $('#zoom').addEventListener('input',function(){corte.z=+this.value;pintaCorte(c);});
}
function usaFoto(){var c=document.createElement('canvas');c.width=450;c.height=600;pintaCorte(c);cv.foto=c.toDataURL('image/jpeg',.88);corte=null;logo();}

/* ---------- CEP ---------- */
function json(u){
  var a=window.AbortController?new AbortController():null,k=setTimeout(function(){if(a)a.abort();},9000);
  return fetch(u,a?{signal:a.signal}:{}).then(function(r){clearTimeout(k);if(!r.ok)throw new Error(r.status);return r.json();},function(e){clearTimeout(k);throw e;});
}
function buscaCep(){
  var d=t(cv.end.cep).replace(/\D/g,''),id=cv.id,m=function(s){var x=$('#cepmsg');if(x)x.textContent=s;};
  if(d.length!==8)return m('O CEP tem 8 números.');
  m('Procurando…');
  json('https://viacep.com.br/ws/'+d+'/json/').then(function(r){if(r.erro)return null;return {rua:r.logradouro,bairro:r.bairro,cidade:r.localidade,uf:r.uf};})
  .catch(function(){return json('https://brasilapi.com.br/api/cep/v1/'+d).then(function(r){return {rua:r.street,bairro:r.neighborhood,cidade:r.city,uf:r.state};});})
  .then(function(r){
    if(!cv||cv.id!==id||atual()!=='endereco')return;
    if(!r)return m('Não achei esse CEP. Confira os números ou preencha embaixo.');
    ['rua','bairro','cidade','uf'].forEach(function(k){if(r[k])cv.end[k]=r[k];});logo();refaz();m('Pronto. '+(cv.end.modo==='completo'?'Falta só o número.':'Confira embaixo.'));
  }).catch(function(e){m(/^40/.test(e&&e.message)?'Não achei esse CEP. Confira os números ou preencha embaixo.':'Não consegui buscar agora. Confira a internet ou preencha embaixo.');});
}
function achaCep(){
  var e=cv.end,d=$('#ceps');
  if(!e.uf||t(e.cidade).length<3||t(e.rua).length<3){d.innerHTML='<p class="nota">Preencha a rua, a cidade e o estado para eu procurar.</p>';return;}
  d.innerHTML='<p class="nota">Procurando…</p>';
  json('https://viacep.com.br/ws/'+[e.uf,t(e.cidade),t(e.rua).replace(/^(rua|r\.|avenida|av\.?)\s+/i,'').replace(/[\/?#%]/g,' ')].map(encodeURIComponent).join('/')+'/json/').then(function(l){
    d=$('#ceps');if(!d)return;
    d.innerHTML=l&&l.length?'<div class="ops">'+l.slice(0,8).map(function(x){return '<button type="button" class="op" data-a="usacep" data-v="'+h(JSON.stringify([x.cep,x.logradouro,x.bairro,x.localidade,x.uf]))+'"><span>'+h(x.logradouro)+', '+h(x.bairro)+'<small>'+h(x.cep)+(x.complemento?' · '+h(x.complemento):'')+'</small></span></button>';}).join('')+'</div>':'<p class="nota">Não achei essa rua. O CEP não é obrigatório, pode seguir sem ele.</p>';
  }).catch(function(){d=$('#ceps');if(d)d.innerHTML='<p class="nota">Não consegui procurar agora. O CEP não é obrigatório.</p>';});
}

/* ---------- programa do Windows ---------- */
var WIN=!!(window.chrome&&window.chrome.webview&&location.hostname==='meucurriculo.example');
function noWindows(b,n,acao){
  var r=new FileReader();
  r.onload=function(){var s=String(r.result);window.chrome.webview.postMessage({acao:acao,nome:n,dados:s.slice(s.indexOf(',')+1)});};
  r.onerror=function(){avisa('Não consegui preparar o arquivo. Tente de novo.');};
  r.readAsDataURL(b);
}
if(WIN)window.chrome.webview.addEventListener('message',function(e){
  var m=e.data||{},a=$('#alt');
  if(m.tipo==='aviso')avisa(m.texto);
  if(m.tipo==='zap'&&a)a.innerHTML='<div class="dica"><b>O PDF já está copiado</b>No WhatsApp, abra a conversa da pessoa e aperte Ctrl + V. Depois é só enviar.<br>Também ficou salvo em Documentos, na pasta Currículos.</div>';
});

/* ---------- final ---------- */
function confere(n){
  var r=[],q=function(k,s){r.push([k,s]);};
  if(!t(cv.tel)&&!t(cv.email))q('contato','Falta telefone ou e-mail.');
  if(!t(cv.objetivo)&&!t(cv.cargo))q('objetivo','Falta dizer que vaga você procura.');
  if(!cv.formacao.length)q('formacao','Falta a escolaridade.');
  cv.exp.forEach(function(e){if(!t(e.iniA))q('exp','Falta a data em “'+(e.cargo||e.emp)+'”.');else if(!e.atual&&!t(e.fimA))q('exp','Falta a data de saída de “'+(e.cargo||e.emp)+'”.');
    else if(!e.atual&&(+e.fimA<+e.iniA||(e.fimA===e.iniA&&+e.fimM&&+e.iniM&&+e.fimM<+e.iniM)))q('exp','A saída está antes da entrada em “'+(e.cargo||e.emp)+'”.');
    if(!t(e.ativ))q('exp','Diga o que fazia em “'+(e.cargo||e.emp)+'”.');});
  if(prim()&&!cv.ativs.length&&!cv.cursos.length)q('ativs','Um curso ou uma atividade deixa o currículo mais forte.');
  if(cv.hab.length>10)q('hab','São '+cv.hab.length+' habilidades. Fique com as 8 melhores.');
  if(n>2||(prim()&&n>1))q(prim()?'ativs':'exp','Ficou com '+n+' páginas. Vale encurtar.');
  return r;
}
function final(){
  cabeca('Currículo pronto');pe.innerHTML='';pdfPronto=null;
  if(!cv.pronto){cv.pronto=true;logo();}
  mostra(tit('Pronto! Confira a folha')+'<p class="sub" id="esp">Montando a folha…</p><div id="corpo" hidden></div>');
  var c=cv;
  carrega('lib/jspdf.umd.min.js').then(function(){
    if(cv!==c||atual()!=='final')return;
    $('#esp').remove();
    var b=$('#corpo');b.hidden=false;
    b.innerHTML='<div class="mesa" id="folhas"></div><button type="button" class="btn zap" data-a="zap">'+IC.zap+'Enviar pelo WhatsApp</button><p class="nota" id="ajzap">'+(WIN?'Eu copio o PDF e abro o WhatsApp. Na conversa, aperte Ctrl + V.':'Escolha o WhatsApp na lista e depois a pessoa. O currículo vai em PDF.')+'</p><div id="alt"></div>'+
    '<div class="dupla"><button type="button" class="btn" data-a="imprime">Imprimir</button><button type="button" class="btn" data-a="baixa">Baixar PDF</button></div><button type="button" class="btn" data-a="word">Baixar em Word</button>'+
    '<div id="conf"></div><div class="sec"><h3>Aparência</h3><div class="fichas">'+[['classico','Clássico'],['moderno','Moderno'],['faixa','Com faixa']].map(function(m){return ficha(m[1],cv.modelo===m[0],'mod',m[0]);}).join('')+'</div><div class="cores">'+[['preto','Preto'],['azul','Azul'],['verde','Verde'],['vinho','Vinho'],['cinza','Cinza']].map(function(k){return '<button type="button" data-a="cor" data-v="'+k[0]+'" aria-label="'+k[1]+'" aria-pressed="'+(cv.cor===k[0])+'" style="background:'+MOTOR.CORES[k[0]]+'"></button>';}).join('')+'</div></div>'+
    '<div class="sec"><h3>Mudar alguma parte</h3><div class="fichas">'+ordem().map(function(k){return ficha(ET[k].n,false,'ir',k);}).join('')+'</div></div><button type="button" class="btn sec" data-a="casa">Voltar ao início</button>';
    desenha();
  }).catch(function(e){if(window.console)console.error(e);var x=$('#esp');if(x)x.textContent='Faltou baixar uma parte do aplicativo. Ligue a internet e abra de novo.';});
}
function desenha(){
  var c=cv,g=MOTOR.folha(c),f=$('#folhas');
  // o PDF fica pronto antes do toque, para o WhatsApp abrir na hora
  pdfPronto={b:MOTOR.pdf(c,g),n:MOTOR.arquivo(c,'pdf')};
  function pinta(im){f.innerHTML='';var px=Math.min(1100,Math.round((f.clientWidth-32)*Math.min(2,window.devicePixelRatio||1)));
    g.forEach(function(p,i){var k=document.createElement('canvas');k.setAttribute('role','img');k.setAttribute('aria-label','Página '+(i+1)+' do currículo');MOTOR.pinta(c,p,k,px,im);f.appendChild(k);});}
  if(c.querFoto&&c.foto){var im=new Image();im.onload=function(){pinta(im);};im.src=c.foto;}else pinta();
  var r=confere(g.length);
  $('#conf').innerHTML=r.length?'<div class="sec"><h3>Antes de enviar</h3><ul class="rev">'+r.map(function(x){return '<li><span>'+h(x[1])+'</span><button type="button" data-a="ir" data-v="'+x[0]+'">Arrumar</button></li>';}).join('')+'</ul></div>':'';
}
function baixa(b,n){var a=document.createElement('a'),u=URL.createObjectURL(b);a.href=u;a.download=n;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},60000);}
function envia(imp){
  if(!pdfPronto)return;var p=pdfPronto,ap=window.PapelariaApp;
  if(WIN){noWindows(p.b,p.n,imp?'imprimir':'whatsapp');return;}
  if(ap&&ap.ativo){ap.enviar(p.b,p.n,imp?'imprimir':'compartilhar',avisa);return;}
  var f=null;try{f=new File([p.b],p.n,{type:'application/pdf'});}catch(e){}
  if(f&&navigator.share&&navigator.canShare&&navigator.canShare({files:[f]})){
    navigator.share({files:[f]}).catch(function(e){if(e&&e.name==='AbortError')return;manual(p,imp);});
  }else manual(p,imp);
}
function manual(p,imp){
  baixa(p.b,p.n);
  if(imp){avisa('PDF baixado. Abra o arquivo e toque em imprimir.');return;}
  $('#alt').innerHTML='<div class="dica"><b>Este navegador não anexa sozinho</b>Baixei o PDF ('+h(p.n)+'). Abra o WhatsApp, toque no clipe, em Documento, e escolha o arquivo. No Chrome o envio é direto.</div><a class="btn" href="https://wa.me/?text='+encodeURIComponent('Segue o currículo de '+t(cv.nome)+'.')+'" target="_blank" rel="noopener">Abrir o WhatsApp</a>';
}

/* ---------- toques ---------- */
function alterna(l,v){var i=l.indexOf(v);if(i<0)l.push(v);else l.splice(i,1);logo();}
function maisHab(v){v.split(/[,;]/).map(t).filter(Boolean).forEach(function(x){x=x.charAt(0).toUpperCase()+x.slice(1);if(cv.hab.indexOf(x)<0)cv.hab.push(x);});logo();}
function mudaObj(novo){
  // troca a frase pronta quando o cargo muda, sem mexer no que a pessoa escreveu
  var i=SUG.objetivos(cv.tipo,cv.cargo).indexOf(cv.objetivo);cv.cargo=novo;if(i>=0)cv.objetivo=SUG.objetivos(cv.tipo,novo)[i];
}
var armado=null;
function certeza(b){if(armado===b)return true;armado=b;var a=b.textContent;b.textContent='Apagar mesmo?';setTimeout(function(){if(armado===b){armado=null;b.textContent=a;}},3500);return false;}
var A={
 casa:function(){vai('/');},rever:function(){vai('/'+cv.id+'/final');},
 novo:function(b){var c=vazio(b.dataset.v);mem[c.id]=c;cv=c;grava().then(function(){vai('/'+c.id+'/nome');});if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(function(){});},
 abrir:function(b){pega(b.dataset.v).then(function(c){vai('/'+c.id+'/'+(c.pronto?'final':(c.passo||'nome')));});},
 mais:function(b){var m=document.getElementById('m-'+b.dataset.v);m.hidden=!m.hidden;},
 copia:function(b){pega(b.dataset.v).then(function(c){var n=JSON.parse(JSON.stringify(c));n.id=vazio('normal').id;mem[n.id]=n;cv=n;return grava().then(function(){vai('/'+n.id+'/objetivo');avisa('Cópia criada. Mude o objetivo para a nova vaga.');});});},
 apaga:function(b){if(!certeza(b))return;var id=b.dataset.v;delete mem[id];op('readwrite',function(s){return s.delete(id);}).then(inicio);},
 ir:function(b){vai('/'+cv.id+'/'+b.dataset.v);},
 segue:function(b){
   var k=b.dataset.k,e=ET[k].ok?ET[k].ok():'';if(e){var x=$('#erro');x.textContent=e;x.scrollIntoView({block:'center'});return;}
   var o=ordem(),n=o[o.indexOf(k)+1];cv.passo=n||k;logo();vai('/'+cv.id+'/'+(n||'final'));},
 volta:function(b){var o=ordem();vai('/'+cv.id+'/'+o[Math.max(0,o.indexOf(b.dataset.k)-1)]);},
 esc:function(b){poe(b.dataset.k,JSON.parse(b.dataset.v));if(b.dataset.k==='querFoto'&&!cv.querFoto)corte=null;refaz();},
 novoi:function(b){var k=b.dataset.k;cv[k].push(LISTA[k].novo());logo();vai('/'+cv.id+'/'+k+'/'+(cv[k].length-1));},
 edit:function(b){vai('/'+cv.id+'/'+b.dataset.k+'/'+b.dataset.i);},
 sobe:function(b){var l=cv[b.dataset.k],i=+b.dataset.i,x=l[i];l[i]=l[i-1];l[i-1]=x;logo();refaz();},
 tira:function(b){if(!certeza(b))return;cv[b.dataset.k].splice(+b.dataset.i,1);logo();refaz();},
 pronto:function(){
   var o=cv[ed.k][ed.i],k=ed.k,e='';
   if(k==='formacao'&&!o.nivel)e='Escolha o nível de escolaridade.';
   if(k==='exp'&&!t(o.cargo)&&!t(o.emp))e='Escreva o cargo ou a empresa.';
   if(k==='cursos'&&!t(o.nome))e='Escreva o nome do curso.';
   if(k==='ativs'&&!t(o.oque))e='Descreva a atividade em poucas palavras.';
   if(e){var x=$('#erro');x.innerHTML=h(e)+' <button type="button" class="lk" data-a="desiste">Não quero mais adicionar</button>';x.scrollIntoView({block:'center'});return;}
   vai('/'+cv.id+'/'+k);},
 desiste:function(){var k=ed.k;cv[k].splice(ed.i,1);logo();vai('/'+cv.id+'/'+k);},
 nivel:function(b){cv.formacao[ed.i].nivel=b.dataset.v;logo();refaz();},
 atipo:function(b){cv.ativs[ed.i].tipo=b.dataset.v;logo();refaz();},
 curso:function(b){cv.cursos[ed.i].nome=b.dataset.v;logo();refaz();},
 sug:function(b){var c=b.dataset.k,l=t(le(c)).split('\n').map(t).filter(Boolean);alterna(l,b.dataset.v);poe(c,l.join('\n'));$('[data-c="'+c+'"]').value=l.join('\n');b.setAttribute('aria-pressed',l.indexOf(b.dataset.v)>=0);},
 cargo:function(b){mudaObj(b.dataset.v);logo();refaz();},
 obj:function(b){cv.objetivo=b.dataset.v;logo();$('[data-c=objetivo]').value=cv.objetivo;avisa('Frase colocada no objetivo.');},
 hab:function(b){alterna(cv.hab,b.dataset.v);b.setAttribute('aria-pressed',cv.hab.indexOf(b.dataset.v)>=0);rot();},
 habn:function(){var i=$('#outra');if(t(i.value)){maisHab(t(i.value));refaz();}},
 idi:function(b){var v=b.dataset.v,i=-1;cv.idiomas.forEach(function(x,k){if(x.l===v)i=k;});if(i<0)cv.idiomas.push({l:v,n:''});else cv.idiomas.splice(i,1);logo();refaz();},
 disp:function(b){alterna(cv.disp,b.dataset.v);b.setAttribute('aria-pressed',cv.disp.indexOf(b.dataset.v)>=0);},
 virap:function(){cv.tipo='primeiro';logo();avisa('Sem problema: mudei para o modelo de primeiro emprego.');vai('/'+cv.id+'/formacao');},
 cep:buscaCep,achacep:achaCep,
 usacep:function(b){var v=JSON.parse(b.dataset.v);cv.end.cep=v[0];cv.end.rua=v[1];cv.end.bairro=v[2];cv.end.cidade=v[3];cv.end.uf=v[4];logo();refaz();avisa('CEP '+v[0]+' colocado.');},
 gira:function(){var o=corte.c,c=document.createElement('canvas');c.width=o.height;c.height=o.width;var g=c.getContext('2d');g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(o,0,0);corte={c:c,z:1,x:0,y:0};refaz();},
 cortou:function(){usaFoto();refaz();},
 mod:function(b){cv.modelo=b.dataset.v;marca(b);desenha();},cor:function(b){cv.cor=b.dataset.v;marca(b);desenha();},
 zap:function(){envia(false);},imprime:function(){envia(true);},
 baixa:function(){if(!pdfPronto)return;if(WIN)return noWindows(pdfPronto.b,pdfPronto.n,'salvar');var ap=window.PapelariaApp;if(ap&&ap.ativo)envia(false);else{baixa(pdfPronto.b,pdfPronto.n);avisa('PDF baixado.');}},
 word:function(b){b.disabled=true;var c=cv;carrega('lib/jszip.min.js').then(function(){return MOTOR.word(c);}).then(function(x){
   var n=MOTOR.arquivo(c,'docx'),ap=window.PapelariaApp;b.disabled=false;if(WIN)noWindows(x,n,'salvar');else if(ap&&ap.ativo)ap.enviar(x,n,'compartilhar',avisa);else{baixa(x,n);avisa('Word baixado.');}}).catch(function(){b.disabled=false;avisa('Não consegui montar o Word. Tente de novo.');});}
};
function marca(b){[].forEach.call(b.parentNode.children,function(x){x.setAttribute('aria-pressed',x===b);});logo();}
function rot(){var b=$('#pe [data-a=segue]');if(b&&/Pular|Continuar/.test(b.textContent))b.textContent=vaziaEt(b.dataset.k)?'Pular':'Continuar';}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-a]');if(b&&A[b.dataset.a])A[b.dataset.a](b);});
document.addEventListener('keydown',function(e){
  if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();if(e.target.id==='outra')A.habn();else if(e.target.id==='f-end-cep')buscaCep();else e.target.blur();}
  if((e.key==='Enter'||e.key===' ')&&e.target.id==='lbarq'){e.preventDefault();$('input',e.target).click();}});

/* ---------- digitação ---------- */
function mascara(m,v){
  var d=v.replace(/\D/g,'');
  if(m==='fone'){if(d.length>11&&d.slice(0,2)==='55')d=d.slice(2);d=d.slice(0,11);if(d.length<3)return d;var k=d.length>10?7:6;return '('+d.slice(0,2)+') '+d.slice(2,k)+(d.length>k?'-'+d.slice(k):'');}
  if(m==='cep'){d=d.slice(0,8);return d.length>5?d.slice(0,5)+'-'+d.slice(5):d;}
  if(m==='data'){d=d.slice(0,8);return d.slice(0,2)+(d.length>2?'/'+d.slice(2,4):'')+(d.length>4?'/'+d.slice(4):'');}
  return m==='num'?d:v;
}
document.addEventListener('input',function(e){
  var i=e.target,c=i.dataset&&i.dataset.c;if(!c||!cv)return;
  if(i.dataset.m&&i.dataset.m!=='nome'){var fim=i.selectionStart===i.value.length,n=mascara(i.dataset.m,i.value);if(n!==i.value&&(fim||n.length<i.value.length))i.value=n;}
  if(c==='cargo'){mudaObj(i.value);$('#objs').innerHTML=objs();$('[data-c=objetivo]').value=cv.objetivo;}
  poe(c,i.value);
  if(c==='end.cep'&&i.value.length===9&&navigator.onLine!==false)buscaCep();
  if(/^exp\.\d+\.cargo$/.test(c)){var s=$('#sugs');if(s)s.innerHTML=sugs(c.replace('cargo','ativ'),SUG.ativs(i.value));}
  if(c==='nasc'&&i.value.length===10&&MOTOR.idade(i.value)!=null&&cv.mostraNasc==='nao'&&prim()){cv.mostraNasc='idade';refaz();}
  var er=$('#erro');if(er)er.textContent='';
});
document.addEventListener('change',function(e){
  var i=e.target;
  if(i.dataset&&i.dataset.f&&i.files&&i.files[0]){var f=i.files[0];i.dataset.f==='foto'?leFoto(f):leAntigo(f);return;}
  if(i.dataset&&i.dataset.c&&cv){
    if(i.dataset.m==='nome'||/^(exp|formacao)\.\d+\.(cargo|curso)$/.test(i.dataset.c)){var v=t(i.value).replace(/\s+/g,' ');
      if(v&&v===v.toLowerCase())v=v.replace(/(^|[\s\-])([a-zà-ú])/g,function(_,a,b){return a+b.toUpperCase();}).replace(/ (De|Da|Do|Das|Dos|E|Em)(?= )/g,function(m){return m.toLowerCase();});i.value=v;}
    poe(i.dataset.c,i.value);}
});
window.addEventListener('hashchange',rota);
if(!WIN&&'serviceWorker' in navigator&&/^https?:/.test(location.protocol))window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});
rota();
})();
