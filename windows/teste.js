(async()=>{
 const p=t=>new Promise(r=>setTimeout(r,t)),R=[],q=s=>document.querySelector(s);
 const ate=async(f,n)=>{for(let i=0;i<150;i++){if(f())return;await p(100);}throw new Error('demorou: '+n);};
 try{
  await ate(()=>q('[data-f=antigo]'),'inicio');
  await new Promise((ok,no)=>{const s=document.createElement('script');s.src='lib/jspdf.umd.min.js';s.onload=ok;s.onerror=no;document.head.appendChild(s);});
  const cv={tipo:'normal',nome:'Ana Paula dos Santos',tel:'(47) 99999-1234',whats:true,email:'ana@exemplo.com',end:{modo:'bairro',bairro:'Centro',cidade:'Joinville',uf:'SC'},objetivo:'Vaga de Vendedora.',formacao:[{nivel:'medio',inst:'EEB Exemplo',sit:'conc',fim:'2008'}],exp:[{cargo:'Vendedora',emp:'Loja Exemplo',iniM:'3',iniA:'2021',atual:true,ativ:'Atendimento'}],hab:['Vendas','Excel']};
  const dt=new DataTransfer();dt.items.add(new File([MOTOR.pdf(cv)],'antigo.pdf',{type:'application/pdf'}));
  const i=q('[data-f=antigo]');i.files=dt.files;i.dispatchEvent(new Event('change',{bubbles:true}));
  await ate(()=>q('.rev'),'leitura do PDF');R.push('leu PDF: '+q('.rev').innerText.replace(/\s+/g,' '));
  location.hash=location.hash.replace('lido','final');
  await ate(()=>q('.mesa canvas'),'folha');await p(500);
  q('[data-a=zap]').click();await ate(()=>q('#alt').innerText,'whatsapp');R.push('zap: '+q('#alt').innerText.replace(/\s+/g,' '));
  q('[data-a=imprime]').click();await p(700);q('[data-a=baixa]').click();await p(700);q('[data-a=word]').click();await p(2500);
  try{const j=await(await fetch('https://viacep.com.br/ws/01001000/json/')).json();R.push('cep: '+j.localidade);}catch(e){R.push('cep falhou: '+e.message);}
  R.push('TUDO CERTO');
 }catch(e){R.push('ERRO '+e.message);}
 scrollTo(0,0);chrome.webview.postMessage({acao:'teste',texto:R.join('\n')});
})();
