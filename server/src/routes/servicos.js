import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { exigirGestao } from '../lib/auth.js';

export const rotasServicos = Router();

export const CATEGORIAS_SERVICO = ['CABELO', 'BARBA', 'COMBO', 'QUIMICA', 'EXTRA'];

const schema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do servico.'),
  descricao: z.string().trim().optional().nullable(),
  categoria: z.enum(CATEGORIAS_SERVICO).default('CABELO'),
  duracao_min: z.coerce.number().int().min(5, 'Duracao minima de 5 minutos.').max(600),
  preco: z.coerce.number().min(0, 'Preco invalido.'),
  icone: z.string().trim().default('tesoura'),
  destaque: z.coerce.boolean().default(false),
  ordem: z.coerce.number().int().default(0),
  ativo: z.coerce.boolean().default(true)
});

function comBarbeiros(servico) {
  const barbeiros = db
    .prepare(
      `SELECT b.id, b.nome, b.apelido, b.cor, b.foto, bs.preco, bs.duracao_min
         FROM barbeiro_servicos bs JOIN barbeiros b ON b.id = bs.barbeiro_id
        WHERE bs.servico_id = ? AND b.ativo = 1
        ORDER BY b.nome`
    )
    .all(servico.id);
  return { ...servico, destaque: !!servico.destaque, ativo: !!servico.ativo, barbeiros };
}

// Catalogo publico — o cliente ve apenas o que esta ativo.
rotasServicos.get('/', (req, res) => {
  const gestao = req.user && req.user.papel !== 'CLIENTE';
  const incluirInativos = gestao && req.query.todos === '1';
  const lista = db
    .prepare(`SELECT * FROM servicos ${incluirInativos ? '' : 'WHERE ativo = 1'} ORDER BY ordem, categoria, nome`)
    .all();
  res.json(lista.map(comBarbeiros));
});

rotasServicos.get('/:id', (req, res) => {
  const servico = db.prepare('SELECT * FROM servicos WHERE id = ?').get(req.params.id);
  if (!servico) return res.status(404).json({ erro: 'Servico nao encontrado.' });
  res.json(comBarbeiros(servico));
});

rotasServicos.post('/', exigirGestao, (req, res) => {
  const dados = schema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = dados.data;
  const info = db
    .prepare(
      `INSERT INTO servicos (nome, descricao, categoria, duracao_min, preco, icone, destaque, ordem, ativo)
       VALUES (@nome, @descricao, @categoria, @duracao_min, @preco, @icone, @destaque, @ordem, @ativo)`
    )
    .run({ ...d, descricao: d.descricao || null, destaque: d.destaque ? 1 : 0, ativo: d.ativo ? 1 : 0 });

  // Por padrao todos os barbeiros ativos passam a oferecer o servico novo.
  const barbeiros = db.prepare('SELECT id FROM barbeiros WHERE ativo = 1').all();
  const vincular = db.prepare('INSERT OR IGNORE INTO barbeiro_servicos (barbeiro_id, servico_id) VALUES (?, ?)');
  for (const b of barbeiros) vincular.run(b.id, info.lastInsertRowid);

  res.status(201).json(comBarbeiros(db.prepare('SELECT * FROM servicos WHERE id = ?').get(info.lastInsertRowid)));
});

rotasServicos.put('/:id', exigirGestao, (req, res) => {
  const atual = db.prepare('SELECT * FROM servicos WHERE id = ?').get(req.params.id);
  if (!atual) return res.status(404).json({ erro: 'Servico nao encontrado.' });

  const dados = schema.partial().safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = { ...atual, ...dados.data };

  db.prepare(
    `UPDATE servicos SET nome=@nome, descricao=@descricao, categoria=@categoria, duracao_min=@duracao_min,
            preco=@preco, icone=@icone, destaque=@destaque, ordem=@ordem, ativo=@ativo WHERE id=@id`
  ).run({
    ...d,
    id: atual.id,
    descricao: d.descricao || null,
    destaque: d.destaque ? 1 : 0,
    ativo: d.ativo ? 1 : 0
  });
  res.json(comBarbeiros(db.prepare('SELECT * FROM servicos WHERE id = ?').get(atual.id)));
});

// Nao apagamos servicos com historico — apenas desativamos, preservando os relatorios.
rotasServicos.delete('/:id', exigirGestao, (req, res) => {
  const usos = db.prepare('SELECT COUNT(*) AS n FROM agendamentos WHERE servico_id = ?').get(req.params.id).n;
  if (usos > 0) {
    db.prepare('UPDATE servicos SET ativo = 0 WHERE id = ?').run(req.params.id);
    return res.json({ ok: true, desativado: true, mensagem: 'Servico com historico: foi desativado em vez de excluido.' });
  }
  db.prepare('DELETE FROM servicos WHERE id = ?').run(req.params.id);
  res.json({ ok: true, desativado: false });
});
