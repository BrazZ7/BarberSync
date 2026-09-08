/**
 * Carga inicial do BarberSync.
 *
 * Os servicos e valores abaixo sao uma referencia de mercado para barbearias
 * urbanas brasileiras (praca media, 2025/2026) e servem apenas como ponto de
 * partida: tudo — nome, duracao, preco, categoria — e editavel pelo dono
 * dentro do sistema, inclusive com preco proprio por barbeiro.
 */
import { db, setConfig, DEFAULT_CONFIG } from './lib/db.js';
import { hashSenha } from './lib/auth.js';
import { hojeISO, somarDias } from './lib/time.js';

const SERVICOS = [
  // nome, categoria, duracao, preco, icone, descricao, destaque
  ['Corte Social',            'CABELO', 40,  45, 'tesoura',  'Clássico na tesoura, máquina nas laterais e acabamento na navalha.', 0],
  ['Degradê / Fade',          'CABELO', 45,  50, 'degrade',  'Transição suave da máquina, do zero ao comprimento do topo.', 1],
  ['Low Fade',                'CABELO', 45,  50, 'degrade',  'Degradê que começa baixo, próximo à orelha. Discreto e versátil.', 0],
  ['Mid Fade',                'CABELO', 45,  52, 'degrade',  'Degradê na altura média da cabeça — o mais pedido da casa.', 1],
  ['High Fade',               'CABELO', 45,  55, 'degrade',  'Degradê alto, contraste forte com o topo.', 0],
  ['Undercut',                'CABELO', 40,  50, 'navalha',  'Laterais raspadas sem transição, topo comprido.', 0],
  ['Corte na Máquina',        'CABELO', 25,  35, 'maquina',  'Um pente só, rápido e uniforme. Ideal para manutenção.', 0],
  ['Corte Infantil',          'CABELO', 30,  40, 'crianca',  'Até 10 anos, com paciência e cadeirinha.', 0],
  ['Corte Navalhado',         'CABELO', 50,  60, 'navalha',  'Acabamento inteiro na navalha, contorno bem marcado.', 0],
  ['Freestyle / Desenho',     'EXTRA',  20,  25, 'raio',     'Desenho ou risco personalizado feito na máquina.', 0],
  ['Barba Simples',           'BARBA',  20,  30, 'barba',    'Aparo, contorno e finalização.', 0],
  ['Barba Terapia',           'BARBA',  35,  45, 'toalha',   'Toalha quente, óleo, navalha e balm pós-barba.', 1],
  ['Bigode',                  'BARBA',  15,  20, 'bigode',   'Aparo e modelagem do bigode.', 0],
  ['Corte + Barba',           'COMBO',  70,  80, 'combo',    'O combo da casa: corte completo e barba terapia.', 1],
  ['Corte + Barba + Sobrancelha', 'COMBO', 80, 95, 'combo',  'Pacote completo de visagismo masculino.', 0],
  ['Sobrancelha na Navalha',  'EXTRA',  10,  20, 'sobrancelha', 'Limpeza e alinhamento do desenho.', 0],
  ['Pigmentação / Camuflagem','QUIMICA',30,  40, 'spray',    'Disfarça falhas na barba ou no cabelo.', 0],
  ['Luzes / Nevou',           'QUIMICA',90, 120, 'pincel',   'Mechas descoloridas com touca ou papel.', 0],
  ['Platinado Global',        'QUIMICA',120,150, 'pincel',   'Descoloração completa com matização.', 0],
  ['Relaxamento Capilar',     'QUIMICA',60,  90, 'gota',     'Reduz o volume e alinha os fios.', 0],
  ['Hidratação Capilar',      'EXTRA',  30,  45, 'gota',     'Reposição de massa e brilho.', 0],
  ['Limpeza de Pele',         'EXTRA',  40,  70, 'estrela',  'Esfoliação, extração e máscara calmante.', 0]
];

const PRODUTOS = [
  // nome, categoria, preco, custo, estoque, icone, marca, cortesia, cortesia_preco, descricao
  ['Água Mineral 500ml',        'BEBIDA',     4,  1.5, 60, 'agua',      'Crystal',       1,  0, 'Gelada, sempre por conta da casa.'],
  ['Café Expresso',             'BEBIDA',     5,  1.2, 99, 'cafe',      'Casa',          1,  0, 'Feito na hora enquanto você espera.'],
  ['Refrigerante Lata 350ml',   'BEBIDA',     6,  2.8, 48, 'refri',     'Coca-Cola',     1,  0, 'Lata gelada.'],
  ['Suco Natural 300ml',        'BEBIDA',     8,  3.0, 24, 'suco',      'Casa',          1,  4, 'Laranja ou maracujá.'],
  ['Energético 250ml',          'BEBIDA',    12,  6.0, 36, 'energetico','Red Bull',      1,  6, 'Para o corte pós-expediente.'],
  ['Cerveja Long Neck',         'BEBIDA',    10,  4.5, 40, 'cerveja',   'Heineken',      1,  8, 'Servida após as 12h.'],
  ['Whisky Dose 50ml',          'BEBIDA',    18,  7.0, 20, 'whisky',    'Red Label',     1, 12, 'Dose para acompanhar a barba terapia.'],

  ['Pomada Modeladora Matte 120g','POMADA',  45, 22.0, 18, 'pomada',    'Don Alcides',   0,  0, 'Fixação forte, acabamento seco e natural.'],
  ['Pomada Efeito Teia 150g',   'POMADA',    55, 27.0, 12, 'pomada',    'QOD Barber',    0,  0, 'Alta definição, ideal para topetes.'],
  ['Cera Modeladora 100g',      'POMADA',    40, 19.0, 15, 'cera',      'Bendito',       0,  0, 'Brilho médio e reaplicável.'],
  ['Gel Fixador 250g',          'POMADA',    25, 10.0, 20, 'gel',       'Bozzano',       0,  0, 'Fixação clássica com brilho.'],

  ['Creme de Barbear 200g',     'CREME',     35, 16.0, 16, 'creme',     'Barba Forte',   0,  0, 'Deslize suave, evita irritação.'],
  ['Balm Pós-Barba 100ml',      'CREME',     45, 21.0, 14, 'balm',      'Barba de Respeito', 0, 0, 'Acalma a pele e hidrata os fios.'],
  ['Óleo para Barba 30ml',      'CREME',     50, 23.0, 18, 'oleo',      'Viking',        0,  0, 'Amacia, perfuma e controla o frizz.'],
  ['Creme Hidratante Capilar 250g','CREME',  38, 17.0, 12, 'creme',     'Lola',          0,  0, 'Nutrição para cabelos quimicamente tratados.'],

  ['Shampoo Anticaspa 300ml',   'SHAMPOO',   45, 20.0, 20, 'shampoo',   'Clear Men',     0,  0, 'Controla oleosidade e descamação.'],
  ['Shampoo para Barba 140ml',  'SHAMPOO',   42, 19.0, 16, 'shampoo',   'Viking',        0,  0, 'Limpa sem ressecar os fios da barba.'],
  ['Shampoo Matizador 250ml',   'SHAMPOO',   55, 26.0, 10, 'shampoo',   'Truss',         0,  0, 'Mantém o loiro sem fundo amarelado.'],
  ['Condicionador Masculino 300ml','SHAMPOO',40, 18.0, 14, 'shampoo',   'Lola',          0,  0, 'Finaliza a lavagem e facilita o penteado.'],

  ['Perfume Amadeirado 100ml',  'PERFUME',  120, 58.0, 10, 'perfume',   'Malbec',        0,  0, 'Saída cítrica, fundo amadeirado.'],
  ['Body Splash Refrescante 200ml','PERFUME',60, 28.0, 12, 'perfume',   'Quem Disse Berenice', 0, 0, 'Toque leve para o dia a dia.'],
  ['Colônia Pós-Barba 100ml',   'PERFUME',   70, 32.0, 12, 'perfume',   'Old Spice',     0,  0, 'Adstringente e perfumada.'],

  ['Pente de Madeira',          'ACESSORIO', 25, 10.0, 25, 'pente',     'Barber Shop',   0,  0, 'Antiestático, dentes largos.'],
  ['Escova de Barba',           'ACESSORIO', 35, 15.0, 18, 'escova',    'Viking',        0,  0, 'Cerdas de javali para alinhar os fios.'],
  ['Kit Barba Completo',        'ACESSORIO',150, 78.0,  8, 'kit',       'Barba Forte',   0,  0, 'Shampoo, balm, óleo e pente em estojo.'],
  ['Navalhete Descartável',     'ACESSORIO',  8,  2.5, 50, 'navalha',   'Derby',         0,  0, 'Lâmina avulsa para levar pra casa.']
];

const BARBEIROS = [
  { nome: 'Ricardo Alves',  apelido: 'Ricardo',  cor: '#c9a227', foto: 'poste', comissao: 55, telefone: '11988880001', bio: 'Dono da casa. Especialista em degradê e navalha.' },
  { nome: 'Bruno Tavares',  apelido: 'Bruninho', cor: '#38bdf8', foto: 'tesoura', comissao: 50, telefone: '11988880002', bio: 'Freestyle, desenhos e cortes infantis.' },
  { nome: 'Diego Martins',  apelido: 'Diego',    cor: '#f97316', foto: 'navalha', comissao: 50, telefone: '11988880003', bio: 'Barba terapia e visagismo masculino.' },
  { nome: 'Anderson Luz',   apelido: 'Andy',     cor: '#a78bfa', foto: 'pincel', comissao: 45, telefone: '11988880004', bio: 'Química: platinado, luzes e matização.' }
];

const EXPEDIENTE_PADRAO = [
  { dia: 0, abre: '09:00', fecha: '13:00', aberto: 0, pausa: [null, null] },     // domingo fechado
  { dia: 1, abre: '09:00', fecha: '19:00', aberto: 1, pausa: ['12:00', '13:00'] },
  { dia: 2, abre: '09:00', fecha: '19:00', aberto: 1, pausa: ['12:00', '13:00'] },
  { dia: 3, abre: '09:00', fecha: '19:00', aberto: 1, pausa: ['12:00', '13:00'] },
  { dia: 4, abre: '09:00', fecha: '20:00', aberto: 1, pausa: ['12:00', '13:00'] },
  { dia: 5, abre: '09:00', fecha: '20:00', aberto: 1, pausa: ['12:00', '13:00'] },
  { dia: 6, abre: '08:00', fecha: '18:00', aberto: 1, pausa: [null, null] }
];

function limpar() {
  const tabelas = [
    'avaliacoes', 'agendamento_cortesias', 'pedido_itens', 'pedidos', 'agendamentos',
    'bloqueios', 'expediente', 'barbeiro_servicos', 'estoque_mov', 'produtos',
    'servicos', 'barbeiros', 'users', 'config'
  ];
  for (const t of tabelas) db.prepare(`DELETE FROM ${t}`).run();
  db.prepare("DELETE FROM sqlite_sequence WHERE name IN (" + tabelas.map(() => '?').join(',') + ")").run(...tabelas);
}

function semear() {
  limpar();
  setConfig({
    ...DEFAULT_CONFIG,
    nome: 'BarberSync',
    slogan: 'Corte, barba e cortesia — tudo no mesmo lugar',
    endereco: 'Av. Paulista, 1000 - Bela Vista, São Paulo/SP',
    telefone: '(11) 3000-1234',
    instagram: '@barbersync'
  });

  // ---- usuarios base -------------------------------------------------------
  const admin = db
    .prepare("INSERT INTO users (nome, email, telefone, senha_hash, papel) VALUES (?, ?, ?, ?, 'ADMIN')")
    .run('Ricardo Alves', 'admin@barbersync.app', '11999990000', hashSenha('admin123')).lastInsertRowid;

  const cliente = db
    .prepare("INSERT INTO users (nome, email, telefone, senha_hash, papel) VALUES (?, ?, ?, ?, 'CLIENTE')")
    .run('João Pedro Silva', 'joao@email.com', '11977770000', hashSenha('cliente123')).lastInsertRowid;

  db.prepare("INSERT INTO users (nome, telefone, senha_hash, papel) VALUES (?, ?, ?, 'CLIENTE')")
    .run('Marcos Vinícius', '11966660000', hashSenha('cliente123'));
  db.prepare("INSERT INTO users (nome, telefone, senha_hash, papel) VALUES (?, ?, ?, 'CLIENTE')")
    .run('Felipe Andrade', '11955550000', hashSenha('cliente123'));

  // ---- expediente padrao da barbearia -------------------------------------
  const insExp = db.prepare(
    `INSERT INTO expediente (barbeiro_id, dia_semana, abre, fecha, pausa_inicio, pausa_fim, aberto)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const e of EXPEDIENTE_PADRAO) insExp.run(null, e.dia, e.abre, e.fecha, e.pausa[0], e.pausa[1], e.aberto);

  // ---- servicos ------------------------------------------------------------
  const insServico = db.prepare(
    `INSERT INTO servicos (nome, categoria, duracao_min, preco, icone, descricao, destaque, ordem)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const servicoIds = SERVICOS.map((s, i) => insServico.run(s[0], s[1], s[2], s[3], s[4], s[5], s[6], i).lastInsertRowid);

  // ---- produtos ------------------------------------------------------------
  const insProduto = db.prepare(
    `INSERT INTO produtos (nome, categoria, preco, custo, estoque, icone, marca, cortesia, cortesia_preco, descricao, estoque_min)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const insMov = db.prepare('INSERT INTO estoque_mov (produto_id, delta, motivo) VALUES (?, ?, ?)');
  for (const p of PRODUTOS) {
    const id = insProduto.run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], p[8], p[9], p[1] === 'BEBIDA' ? 10 : 3).lastInsertRowid;
    insMov.run(id, p[4], 'Estoque inicial');
  }

  // ---- barbeiros -----------------------------------------------------------
  const insBarbeiro = db.prepare(
    `INSERT INTO barbeiros (user_id, nome, apelido, bio, foto, cor, comissao_pct) VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  const vincular = db.prepare('INSERT OR IGNORE INTO barbeiro_servicos (barbeiro_id, servico_id, preco) VALUES (?, ?, ?)');

  const barbeiroIds = BARBEIROS.map((b, idx) => {
    const userId = idx === 0
      ? admin
      : db.prepare("INSERT INTO users (nome, telefone, senha_hash, papel) VALUES (?, ?, ?, 'BARBEIRO')")
          .run(b.nome, b.telefone, hashSenha('barbeiro123')).lastInsertRowid;

    const id = insBarbeiro.run(userId, b.nome, b.apelido, b.bio, b.foto, b.cor, b.comissao).lastInsertRowid;

    for (const e of EXPEDIENTE_PADRAO) insExp.run(id, e.dia, e.abre, e.fecha, e.pausa[0], e.pausa[1], e.aberto);
    return id;
  });

  // Cada barbeiro faz um conjunto proprio de servicos — o dono ajusta na tela.
  const quimicaIds = servicoIds.filter((_, i) => SERVICOS[i][1] === 'QUIMICA');
  servicoIds.forEach((sid, i) => {
    const ehQuimica = SERVICOS[i][1] === 'QUIMICA';
    barbeiroIds.forEach((bid, bi) => {
      // Quimica so com o especialista (Anderson).
      if (ehQuimica && bi !== 3) return;
      // O dono cobra 10% a mais no corte, exemplo de preco por barbeiro.
      const precoProprio = bi === 0 && SERVICOS[i][1] !== 'EXTRA' ? Math.round(SERVICOS[i][3] * 1.1) : null;
      vincular.run(bid, sid, precoProprio);
    });
  });
  void quimicaIds;

  // ---- exemplos de agenda e vendas para a demonstracao ---------------------
  const hoje = hojeISO();
  const insAgend = db.prepare(
    `INSERT INTO agendamentos (cliente_id, cliente_nome, cliente_tel, barbeiro_id, servico_id, inicio, fim, status, preco, origem)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  );
  const demo = [
    [cliente, 'João Pedro Silva', '11977770000', barbeiroIds[1], servicoIds[3],  `${hoje}T10:00`, `${hoje}T10:45`, 'CONFIRMADO', 52, 'CLIENTE'],
    [null,    'Cliente do balcão', null,          barbeiroIds[2], servicoIds[11], `${hoje}T11:00`, `${hoje}T11:35`, 'CONFIRMADO', 45, 'BALCAO'],
    [cliente, 'João Pedro Silva', '11977770000', barbeiroIds[0], servicoIds[13], `${somarDias(hoje, -7)}T15:00`, `${somarDias(hoje, -7)}T16:10`, 'CONCLUIDO', 88, 'CLIENTE'],
    [null,    'Marcos Vinícius',  '11966660000', barbeiroIds[1], servicoIds[1],  `${somarDias(hoje, -3)}T09:30`, `${somarDias(hoje, -3)}T10:15`, 'CONCLUIDO', 50, 'BALCAO'],
    [cliente, 'João Pedro Silva', '11977770000', barbeiroIds[3], servicoIds[18], `${somarDias(hoje, 2)}T14:00`, `${somarDias(hoje, 2)}T16:00`, 'CONFIRMADO', 150, 'CLIENTE']
  ];
  for (const d of demo) insAgend.run(...d);

  console.log('Base populada com sucesso.');
  console.log(`  ${SERVICOS.length} servicos  |  ${PRODUTOS.length} produtos  |  ${BARBEIROS.length} barbeiros`);
  console.log('\n  Acessos de demonstracao');
  console.log('  ADMIN    telefone 11999990000  senha admin123');
  console.log('  BARBEIRO telefone 11988880002  senha barbeiro123');
  console.log('  CLIENTE  telefone 11977770000  senha cliente123\n');
}

db.transaction(semear)();
