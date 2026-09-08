import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { exigir, exigirGestao, hashSenha } from '../lib/auth.js';
import { expedienteDoDia, ocupacaoDoDia } from '../lib/agenda.js';

export const rotasBarbeiros = Router();

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

const schema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do barbeiro.'),
  apelido: z.string().trim().optional().nullable(),
  bio: z.string().trim().optional().nullable(),
  foto: z.string().trim().optional().nullable(),
  cor: z.string().trim().default('#c9a227'),
  comissao_pct: z.coerce.number().min(0).max(100).default(50),
  ativo: z.coerce.boolean().default(true)
});

const expedienteSchema = z.array(
  z.object({
    dia_semana: z.coerce.number().int().min(0).max(6),
    abre: z.string().regex(HORA, 'Horario invalido (use HH:MM).'),
    fecha: z.string().regex(HORA, 'Horario invalido (use HH:MM).'),
    pausa_inicio: z.string().regex(HORA).optional().nullable().or(z.literal('')),
    pausa_fim: z.string().regex(HORA).optional().nullable().or(z.literal('')),
    aberto: z.coerce.boolean().default(true)
  })
);

function montar(b) {
  const servicos = db
    .prepare(
      `SELECT s.id, s.nome, s.categoria, s.icone,
              COALESCE(bs.preco, s.preco) AS preco,
              COALESCE(bs.duracao_min, s.duracao_min) AS duracao_min,
              bs.preco AS preco_personalizado, bs.duracao_min AS duracao_personalizada
         FROM barbeiro_servicos bs JOIN servicos s ON s.id = bs.servico_id
        WHERE bs.barbeiro_id = ? AND s.ativo = 1
        ORDER BY s.ordem, s.nome`
    )
    .all(b.id);
  const expediente = db
    .prepare('SELECT * FROM expediente WHERE barbeiro_id = ? ORDER BY dia_semana')
    .all(b.id)
    .map((e) => ({ ...e, aberto: !!e.aberto }));
  return { ...b, ativo: !!b.ativo, servicos, expediente };
}

rotasBarbeiros.get('/', (req, res) => {
  const gestao = req.user && req.user.papel !== 'CLIENTE';
  const todos = gestao && req.query.todos === '1';
  const lista = db.prepare(`SELECT * FROM barbeiros ${todos ? '' : 'WHERE ativo = 1'} ORDER BY nome`).all();
  res.json(lista.map(montar));
});

rotasBarbeiros.get('/:id', (req, res) => {
  const b = db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(req.params.id);
  if (!b) return res.status(404).json({ erro: 'Barbeiro nao encontrado.' });
  res.json(montar(b));
});

rotasBarbeiros.post('/', exigir('ADMIN'), (req, res) => {
  const dados = schema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = dados.data;

  // Cria opcionalmente o login do barbeiro para ele acessar a propria agenda.
  let userId = null;
  if (req.body?.telefone && req.body?.senha) {
    const telefone = String(req.body.telefone).replace(/\D/g, '');
    if (db.prepare('SELECT 1 FROM users WHERE telefone = ?').get(telefone)) {
      return res.status(409).json({ erro: 'Ja existe um usuario com este telefone.' });
    }
    userId = db
      .prepare('INSERT INTO users (nome, telefone, senha_hash, papel) VALUES (?, ?, ?, ?)')
      .run(d.nome, telefone, hashSenha(String(req.body.senha)), 'BARBEIRO').lastInsertRowid;
  }

  const info = db
    .prepare(
      `INSERT INTO barbeiros (user_id, nome, apelido, bio, foto, cor, comissao_pct, ativo)
       VALUES (@user_id, @nome, @apelido, @bio, @foto, @cor, @comissao_pct, @ativo)`
    )
    .run({
      ...d,
      user_id: userId,
      apelido: d.apelido || null,
      bio: d.bio || null,
      foto: d.foto || null,
      ativo: d.ativo ? 1 : 0
    });

  // Habilita todos os servicos ativos e copia o expediente padrao da barbearia.
  const id = info.lastInsertRowid;
  const servicos = db.prepare('SELECT id FROM servicos WHERE ativo = 1').all();
  const vincular = db.prepare('INSERT OR IGNORE INTO barbeiro_servicos (barbeiro_id, servico_id) VALUES (?, ?)');
  for (const s of servicos) vincular.run(id, s.id);

  const padrao = db.prepare('SELECT * FROM expediente WHERE barbeiro_id IS NULL').all();
  const inserirExp = db.prepare(
    `INSERT INTO expediente (barbeiro_id, dia_semana, abre, fecha, pausa_inicio, pausa_fim, aberto)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );
  for (const e of padrao) inserirExp.run(id, e.dia_semana, e.abre, e.fecha, e.pausa_inicio, e.pausa_fim, e.aberto);

  res.status(201).json(montar(db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(id)));
});

rotasBarbeiros.put('/:id', exigirGestao, (req, res) => {
  const atual = db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(req.params.id);
  if (!atual) return res.status(404).json({ erro: 'Barbeiro nao encontrado.' });
  if (req.user.papel === 'BARBEIRO') {
    const meu = db.prepare('SELECT id FROM barbeiros WHERE user_id = ?').get(req.user.id);
    if (meu?.id !== atual.id) return res.status(403).json({ erro: 'Voce so pode editar o seu proprio perfil.' });
  }
  const dados = schema.partial().safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = { ...atual, ...dados.data };

  db.prepare(
    `UPDATE barbeiros SET nome=@nome, apelido=@apelido, bio=@bio, foto=@foto, cor=@cor,
            comissao_pct=@comissao_pct, ativo=@ativo WHERE id=@id`
  ).run({
    ...d,
    id: atual.id,
    apelido: d.apelido || null,
    bio: d.bio || null,
    foto: d.foto || null,
    ativo: d.ativo ? 1 : 0
  });
  res.json(montar(db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(atual.id)));
});

rotasBarbeiros.delete('/:id', exigir('ADMIN'), (req, res) => {
  const usos = db.prepare('SELECT COUNT(*) AS n FROM agendamentos WHERE barbeiro_id = ?').get(req.params.id).n;
  if (usos > 0) {
    db.prepare('UPDATE barbeiros SET ativo = 0 WHERE id = ?').run(req.params.id);
    return res.json({ ok: true, desativado: true, mensagem: 'Barbeiro com historico: foi desativado em vez de excluido.' });
  }
  db.prepare('DELETE FROM barbeiros WHERE id = ?').run(req.params.id);
  res.json({ ok: true, desativado: false });
});

// Define quais servicos o barbeiro faz e com quais precos/duracoes proprios.
rotasBarbeiros.put('/:id/servicos', exigirGestao, (req, res) => {
  const b = db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(req.params.id);
  if (!b) return res.status(404).json({ erro: 'Barbeiro nao encontrado.' });

  const itens = z
    .array(
      z.object({
        servico_id: z.coerce.number().int(),
        preco: z.coerce.number().min(0).optional().nullable(),
        duracao_min: z.coerce.number().int().min(5).optional().nullable()
      })
    )
    .safeParse(req.body?.servicos || []);
  if (!itens.success) return res.status(400).json({ erro: 'Lista de servicos invalida.' });

  const tx = db.transaction((lista) => {
    db.prepare('DELETE FROM barbeiro_servicos WHERE barbeiro_id = ?').run(b.id);
    const ins = db.prepare(
      'INSERT INTO barbeiro_servicos (barbeiro_id, servico_id, preco, duracao_min) VALUES (?, ?, ?, ?)'
    );
    for (const i of lista) ins.run(b.id, i.servico_id, i.preco ?? null, i.duracao_min ?? null);
  });
  tx(itens.data);
  res.json(montar(db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(b.id)));
});

// Expediente semanal do barbeiro (substitui a semana inteira de uma vez).
rotasBarbeiros.put('/:id/expediente', exigirGestao, (req, res) => {
  const b = db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(req.params.id);
  if (!b) return res.status(404).json({ erro: 'Barbeiro nao encontrado.' });

  const dados = expedienteSchema.safeParse(req.body?.expediente || []);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });

  for (const e of dados.data) {
    if (e.abre >= e.fecha) return res.status(400).json({ erro: 'O horario de abertura precisa ser antes do fechamento.' });
  }

  const tx = db.transaction((lista) => {
    db.prepare('DELETE FROM expediente WHERE barbeiro_id = ?').run(b.id);
    const ins = db.prepare(
      `INSERT INTO expediente (barbeiro_id, dia_semana, abre, fecha, pausa_inicio, pausa_fim, aberto)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );
    for (const e of lista) {
      ins.run(b.id, e.dia_semana, e.abre, e.fecha, e.pausa_inicio || null, e.pausa_fim || null, e.aberto ? 1 : 0);
    }
  });
  tx(dados.data);
  res.json(montar(db.prepare('SELECT * FROM barbeiros WHERE id = ?').get(b.id)));
});

// Como esta o dia do barbeiro: expediente + tudo que ja esta ocupado.
rotasBarbeiros.get('/:id/dia/:data', exigirGestao, (req, res) => {
  const { id, data } = req.params;
  res.json({
    expediente: expedienteDoDia(Number(id), data),
    ocupacao: ocupacaoDoDia(Number(id), data)
  });
});
