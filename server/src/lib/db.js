import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../../data');
fs.mkdirSync(dataDir, { recursive: true });

export const db = new Database(process.env.DB_FILE || path.join(dataDir, 'barbersync.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  nome         TEXT    NOT NULL,
  email        TEXT    UNIQUE,
  telefone     TEXT    UNIQUE NOT NULL,
  senha_hash   TEXT    NOT NULL,
  papel        TEXT    NOT NULL DEFAULT 'CLIENTE',   -- ADMIN | BARBEIRO | CLIENTE
  pontos       INTEGER NOT NULL DEFAULT 0,
  observacoes  TEXT,
  ativo        INTEGER NOT NULL DEFAULT 1,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS barbeiros (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id      INTEGER UNIQUE REFERENCES users(id) ON DELETE SET NULL,
  nome         TEXT    NOT NULL,
  apelido      TEXT,
  bio          TEXT,
  foto         TEXT,                                  -- chave do traco desenhado no front
  cor          TEXT    NOT NULL DEFAULT '#c9a227',    -- cor de identificacao na agenda
  comissao_pct REAL    NOT NULL DEFAULT 50,
  ativo        INTEGER NOT NULL DEFAULT 1,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS servicos (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  nome         TEXT    NOT NULL,
  descricao    TEXT,
  categoria    TEXT    NOT NULL DEFAULT 'CABELO',     -- CABELO | BARBA | COMBO | QUIMICA | EXTRA
  duracao_min  INTEGER NOT NULL DEFAULT 30,
  preco        REAL    NOT NULL DEFAULT 0,
  icone        TEXT    NOT NULL DEFAULT 'tesoura',
  destaque     INTEGER NOT NULL DEFAULT 0,
  ordem        INTEGER NOT NULL DEFAULT 0,
  ativo        INTEGER NOT NULL DEFAULT 1,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- servicos que cada barbeiro executa, com preco/duracao opcionalmente personalizados
CREATE TABLE IF NOT EXISTS barbeiro_servicos (
  barbeiro_id  INTEGER NOT NULL REFERENCES barbeiros(id) ON DELETE CASCADE,
  servico_id   INTEGER NOT NULL REFERENCES servicos(id)  ON DELETE CASCADE,
  preco        REAL,
  duracao_min  INTEGER,
  PRIMARY KEY (barbeiro_id, servico_id)
);

CREATE TABLE IF NOT EXISTS produtos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  nome          TEXT    NOT NULL,
  descricao     TEXT,
  categoria     TEXT    NOT NULL DEFAULT 'OUTROS',    -- BEBIDA | POMADA | CREME | SHAMPOO | PERFUME | ACESSORIO | OUTROS
  marca         TEXT,
  sku           TEXT,
  preco         REAL    NOT NULL DEFAULT 0,
  custo         REAL    NOT NULL DEFAULT 0,
  estoque       INTEGER NOT NULL DEFAULT 0,
  estoque_min   INTEGER NOT NULL DEFAULT 3,
  icone         TEXT    NOT NULL DEFAULT 'caixa',
  cortesia      INTEGER NOT NULL DEFAULT 0,           -- pode ser oferecido como cortesia no atendimento
  cortesia_preco REAL   NOT NULL DEFAULT 0,           -- 0 = gratis
  vendavel      INTEGER NOT NULL DEFAULT 1,           -- aparece na loja do cliente
  ativo         INTEGER NOT NULL DEFAULT 1,
  criado_em     TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS estoque_mov (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  produto_id   INTEGER NOT NULL REFERENCES produtos(id) ON DELETE CASCADE,
  delta        INTEGER NOT NULL,
  motivo       TEXT    NOT NULL,
  referencia   TEXT,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- expediente semanal: barbeiro_id NULL = horario padrao da barbearia
CREATE TABLE IF NOT EXISTS expediente (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  barbeiro_id  INTEGER REFERENCES barbeiros(id) ON DELETE CASCADE,
  dia_semana   INTEGER NOT NULL,                      -- 0=domingo ... 6=sabado
  abre         TEXT    NOT NULL DEFAULT '09:00',
  fecha        TEXT    NOT NULL DEFAULT '19:00',
  pausa_inicio TEXT,
  pausa_fim    TEXT,
  aberto       INTEGER NOT NULL DEFAULT 1
);

-- folgas, feriados e bloqueios pontuais
CREATE TABLE IF NOT EXISTS bloqueios (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  barbeiro_id  INTEGER REFERENCES barbeiros(id) ON DELETE CASCADE,
  inicio       TEXT    NOT NULL,                      -- ISO local: 2026-01-20T12:00
  fim          TEXT    NOT NULL,
  motivo       TEXT,
  criado_em    TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS agendamentos (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  cliente_nome  TEXT    NOT NULL,
  cliente_tel   TEXT,
  barbeiro_id   INTEGER NOT NULL REFERENCES barbeiros(id) ON DELETE CASCADE,
  servico_id    INTEGER NOT NULL REFERENCES servicos(id),
  inicio        TEXT    NOT NULL,                     -- ISO local sem timezone
  fim           TEXT    NOT NULL,
  status        TEXT    NOT NULL DEFAULT 'CONFIRMADO', -- CONFIRMADO | EM_ATENDIMENTO | CONCLUIDO | CANCELADO | FALTOU
  preco         REAL    NOT NULL DEFAULT 0,
  observacoes   TEXT,
  origem        TEXT    NOT NULL DEFAULT 'CLIENTE',   -- CLIENTE | BALCAO
  criado_em     TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_agend_inicio ON agendamentos(inicio);
CREATE INDEX IF NOT EXISTS idx_agend_barbeiro ON agendamentos(barbeiro_id, inicio);

-- cortesias escolhidas para consumir na chegada
CREATE TABLE IF NOT EXISTS agendamento_cortesias (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  agendamento_id INTEGER NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
  produto_id     INTEGER NOT NULL REFERENCES produtos(id),
  quantidade     INTEGER NOT NULL DEFAULT 1,
  preco          REAL    NOT NULL DEFAULT 0,
  entregue       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS pedidos (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  cliente_nome   TEXT,
  barbeiro_id    INTEGER REFERENCES barbeiros(id) ON DELETE SET NULL,
  agendamento_id INTEGER REFERENCES agendamentos(id) ON DELETE SET NULL,
  total          REAL    NOT NULL DEFAULT 0,
  pagamento      TEXT    NOT NULL DEFAULT 'PIX',      -- PIX | DINHEIRO | CREDITO | DEBITO | NA_RETIRADA
  status         TEXT    NOT NULL DEFAULT 'PAGO',     -- AGUARDANDO | PAGO | ENTREGUE | CANCELADO
  canal          TEXT    NOT NULL DEFAULT 'LOJA',     -- LOJA | BALCAO
  criado_em      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS pedido_itens (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  pedido_id   INTEGER NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
  produto_id  INTEGER NOT NULL REFERENCES produtos(id),
  nome        TEXT    NOT NULL,
  quantidade  INTEGER NOT NULL DEFAULT 1,
  preco_unit  REAL    NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS avaliacoes (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  agendamento_id INTEGER UNIQUE NOT NULL REFERENCES agendamentos(id) ON DELETE CASCADE,
  nota           INTEGER NOT NULL,
  comentario     TEXT,
  criado_em      TEXT    NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS config (
  chave  TEXT PRIMARY KEY,
  valor  TEXT NOT NULL
);
`);

export function getConfig() {
  const rows = db.prepare('SELECT chave, valor FROM config').all();
  const out = {};
  for (const r of rows) {
    try { out[r.chave] = JSON.parse(r.valor); } catch { out[r.chave] = r.valor; }
  }
  return { ...DEFAULT_CONFIG, ...out };
}

export function setConfig(patch) {
  const stmt = db.prepare('INSERT INTO config (chave, valor) VALUES (?, ?) ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor');
  const tx = db.transaction((entries) => {
    for (const [k, v] of entries) stmt.run(k, JSON.stringify(v));
  });
  tx(Object.entries(patch));
  return getConfig();
}

export const DEFAULT_CONFIG = {
  nome: 'BarberSync',
  slogan: 'Sua barbearia no controle',
  logo: '',                        // endereco da imagem da logo (vazio = espaco reservado)
  endereco: 'Rua das Tesouras, 120 - Centro',
  telefone: '(11) 99999-0000',
  instagram: '@barbersync',
  intervalo_slot_min: 15,          // de quanto em quanto tempo abre um horario
  antecedencia_min_horas: 1,       // antecedencia minima para agendar
  antecedencia_max_dias: 30,       // ate quantos dias no futuro o cliente pode agendar
  cancelamento_horas: 2,           // ate quantas horas antes o cliente pode cancelar sozinho
  intervalo_entre_cortes_min: 0,   // folga tecnica entre um atendimento e outro
  cortesia_gratis_limite: 1,       // quantas cortesias gratis por agendamento
  pontos_por_real: 1,              // fidelidade
  moeda: 'R$'
};
