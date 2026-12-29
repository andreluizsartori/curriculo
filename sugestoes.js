/* Frases e opções prontas. A pessoa só toca no que for verdade. */
var SUG=(function(){
"use strict";
var NIVEIS=[
 {id:'fund',n:'Ensino Fundamental'},{id:'medio',n:'Ensino Médio'},{id:'eja',n:'EJA (supletivo)'},
 {id:'mediotec',n:'Ensino Médio Integrado ao Técnico',c:1},{id:'tec',n:'Curso Técnico',c:1},
 {id:'tecnologo',n:'Tecnólogo',c:1},{id:'grad',n:'Graduação (faculdade)',r:'Graduação',c:1},
 {id:'esp',n:'Especialização ou MBA',r:'Especialização',c:1},{id:'mest',n:'Mestrado',c:1},
 {id:'dout',n:'Doutorado',c:1},{id:'pos',n:'Pós-doutorado',c:1}];
var CARGOS=[
 ['vendedor|vendas|balconista|loja',['Atendimento e orientação de clientes na loja','Organização da vitrine e reposição de produtos','Recebimento de pagamentos e fechamento de vendas','Acompanhamento de metas de vendas','Controle de estoque e conferência de mercadorias']],
 ['caixa',['Operação de caixa e recebimento em dinheiro, cartão e Pix','Abertura, conferência e fechamento de caixa','Atendimento ao cliente','Emissão de notas e cupons fiscais']],
 ['atendente|recep|telefon|call|sac',['Atendimento ao público presencial, por telefone e WhatsApp','Agendamento de horários e organização da agenda','Cadastro e atualização de dados de clientes','Encaminhamento de solicitações aos setores responsáveis']],
 ['admin|escrit|secret|financ|contab|fatur|rh|recursos',['Organização e arquivamento de documentos','Lançamento de dados em planilhas e sistemas','Emissão e conferência de notas fiscais','Atendimento a clientes e fornecedores','Apoio em contas a pagar e a receber']],
 ['produ|operador|fabrica|industr|maquina|montad|injet',['Operação e abastecimento de máquinas','Inspeção visual e controle de qualidade das peças','Embalagem e identificação de produtos','Cumprimento das normas de segurança e uso de EPIs','Organização e limpeza do posto de trabalho']],
 ['estoq|almox|logist|expedi|conferent|repos',['Recebimento e conferência de mercadorias','Separação de pedidos e preparação para entrega','Controle de entradas e saídas do estoque','Realização de inventários','Reposição e organização de produtos']],
 ['limpeza|zelador|servicos gerais|faxin|domestic|diarista|camareir',['Limpeza e conservação de ambientes','Controle e reposição de materiais de limpeza','Coleta e separação de resíduos','Organização de salas e áreas comuns']],
 ['cozinh|chapeir|pizza|padeir|confeit|lanch|merend',['Preparo de alimentos e montagem de pratos','Cumprimento das normas de higiene na cozinha','Controle de validade e armazenamento de alimentos','Organização e limpeza da cozinha']],
 ['garco|garcon|restaur|barman|barista|copeir',['Atendimento às mesas e anotação de pedidos','Organização do salão','Preparo de bebidas','Fechamento de contas']],
 ['motorist|entreg|motoboy|frete',['Entrega de mercadorias e coleta de assinaturas','Planejamento de rotas','Conferência da carga','Cuidados básicos com a manutenção do veículo']],
 ['pedreir|servente|obra|pintor|constru|carpint|gesso',['Preparo de massa e materiais','Execução de alvenaria, reboco ou acabamento','Leitura de medidas e apoio na execução da obra','Organização e limpeza do canteiro de obras']],
 ['eletric|mecan|solda|manuten|usinag|encanad',['Manutenção preventiva e corretiva','Identificação de falhas e troca de peças','Uso de instrumentos de medição','Cumprimento das normas de segurança']],
 ['baba|cuidad|idos',['Cuidados com higiene, alimentação e rotina','Acompanhamento em consultas e passeios','Administração de medicamentos conforme receita','Companhia e estímulo a atividades']],
 ['profess|monitor|educa|escola',['Planejamento e condução de aulas ou atividades','Acompanhamento do aprendizado dos estudantes','Elaboração e correção de avaliações','Comunicação com famílias e equipe escolar']],
 ['enferm|saude|farmac|clinic',['Atendimento e acolhimento de pacientes','Registro de informações em prontuário ou sistema','Organização de materiais e medicamentos','Cumprimento de protocolos de higiene e segurança']],
 ['cabel|manicur|estetic|barbeir|maquia',['Atendimento e agendamento de clientes','Corte, escova, coloração ou cuidados de beleza','Higienização e esterilização de instrumentos','Venda de produtos']],
 ['costur|modist|textil',['Operação de máquinas de costura','Corte e montagem de peças','Ajustes e acabamento','Revisão de qualidade das peças']],
 ['porteir|vigi|segur',['Controle de entrada e saída de pessoas e veículos','Rondas de segurança','Registro de ocorrências','Recebimento de correspondências e encomendas']],
 ['informat|program|suporte|ti|desenvolv',['Suporte a usuários e solução de problemas','Instalação e configuração de computadores e programas','Desenvolvimento e manutenção de sistemas','Documentação de procedimentos']]];
function norm(s){return String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');}
function ativs(cargo){
  var c=norm(cargo),r=[];
  if(c)CARGOS.some(function(x){if(!new RegExp('(^|[^a-z])('+x[0]+')').test(c))return false;r=x[1].slice();return true;});
  return (r.length?r:['Atendimento ao público','Organização do ambiente de trabalho','Trabalho em equipe para cumprir prazos','Controle e conferência de materiais']).slice(0,9);
}
function objetivos(tipo,cargo){
  var c=(cargo||'').trim();
  if(tipo==='primeiro'){
    var v=c||'jovem aprendiz';
    return ['Busco minha primeira oportunidade como '+v+', para aprender na prática e contribuir com responsabilidade e dedicação.',
      'Conseguir uma vaga de '+v+', aplicando o que aprendi nos estudos e desenvolvendo novas habilidades.',
      'Iniciar minha carreira como '+v+' em uma empresa onde eu possa crescer e colaborar com a equipe.'];
  }
  var w=c||'(escreva o cargo acima)';
  return ['Atuar como '+w+', contribuindo com minha experiência para os resultados da equipe.',
    'Vaga de '+w+'.',
    'Atuar como '+w+', com foco em qualidade, organização e bom atendimento.'];
}
return {NIVEIS:NIVEIS,ativs:ativs,objetivos:objetivos,norm:norm,
 MESES:['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'],
 UFS:'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '),
 CARGOS1:['Jovem Aprendiz','Auxiliar Administrativo','Atendente','Estagiário(a)','Repositor(a)','Auxiliar de Produção'],
 CARGOSN:['Vendedor(a)','Auxiliar Administrativo','Operador(a) de Caixa','Auxiliar de Produção','Auxiliar de Limpeza','Motorista','Recepcionista','Estoquista'],
 HAB1:['Informática básica','Word','Excel básico','Internet e e-mail','Redes sociais','Facilidade para aprender','Trabalho em equipe','Comunicação','Organização','Pontualidade','Responsabilidade','Boa escrita'],
 HABN:['Atendimento ao cliente','Vendas','Pacote Office','Excel','Informática básica','Controle de estoque','Operação de caixa','Trabalho em equipe','Organização','Comunicação','Liderança de equipe','Resolução de problemas'],
 CURSOS:['Informática básica','Atendimento ao cliente','Rotinas administrativas','Excel','Inglês'],
 IDIOMAS:['Inglês','Espanhol','Alemão','Libras','Francês','Italiano'],
 NIVEISID:['Básico','Intermediário','Avançado','Fluente','Nativo'],
 DISP:['Início imediato','Manhã','Tarde','Noite','Horário comercial','Turnos e escalas','Fins de semana','Viagens','Mudança de cidade'],
 ATIV:[
  {id:'negocio',n:'Ajuda em negócio da família',ex:'Ex.: atendimento no mercado do meu tio',s:['Atendimento a clientes','Organização de produtos','Recebimento de pagamentos']},
  {id:'bico',n:'Bico ou trabalho informal',ex:'Ex.: babá, entregas, venda de doces',s:['Atendimento e negociação com clientes','Controle de pedidos e entregas','Cumprimento de horários combinados']},
  {id:'vol',n:'Trabalho voluntário',ex:'Ex.: campanha do agasalho, igreja, ONG',s:['Organização de eventos e campanhas','Arrecadação e separação de doações','Trabalho em equipe']},
  {id:'escola',n:'Projeto da escola',ex:'Ex.: feira de ciências, jornal, grêmio',s:['Pesquisa e apresentação para o público','Organização das tarefas do grupo','Montagem de cartazes e materiais']},
  {id:'mon',n:'Monitoria ou liderança',ex:'Ex.: líder de turma, monitor de matemática',s:['Apoio aos colegas nos estudos','Comunicação entre a turma e os professores']},
  {id:'esp',n:'Esporte ou arte',ex:'Ex.: time de vôlei, banda, teatro',s:['Treinos e ensaios regulares com disciplina','Participação em competições ou apresentações']}]
};
})();
if(typeof module!=='undefined')module.exports=SUG;
