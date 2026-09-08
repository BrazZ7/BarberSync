import { Router } from 'express';
import { z } from 'zod';
import { db, getConfig } from '../lib/db.js';
import { exigir, exigirGestao } from '../lib/auth.js';
import { moverEstoque } from './produtos.js';
import { hojeISO } from '../lib/time.js';

export const rotasPedidos = Router();

export const PAGAMENTOS = ['PIX', 'DINHEIRO', 'CREDITO', 'DEBITO', 'NA_RETIRADA'];

const schema = z.object({
  itens: z.array(z.object({
    produto_id: z.coerce.number().int(),
    quantidade: z.coerce.number().int().min(1).max(99)
  })).min(1, 'Adicione ao menos um produto.'),
  pagamento: z.enum(PAGAMENTOS).default('PIX'),
  agendamento_id: z.coerce.number().int().optional().nullable(),
  barbeiro_id: z.coerce.number().int().optional().nullable(),
  cliente_nome: z.string().trim().optional().nullable()
});

function detalhar(p) {
  if (!p) return null;
  const itens = db.prepare('SELECT * FROM pedido_itens WHERE pedido_id = ?').all(p.id);
  const barbeiro = p.barbeiro_id
    ? db.prepare('SELECT id, nome, cor FROM barbeiros WHERE id = ?').get(p.barbeiro_id)
    : null;
  return { ...p, itens, barbeiro };
}

rotasPedidos.get('/', exigirGestao, (req, res) => {
  const de = String(req.query.de || hojeISO());
  const ate = String(req.query.ate || de);
  const lista = db
    .prepare('SELECT * FROM pedidos WHERE date(criado_em) BETWEEN ? AND ? ORDER BY id DESC')
    .all(de, ate);
  res.json(lista.map(detalhar));
});

rotasPedidos.get('/meus', exigir(), (req, res) => {
  const lista = db.prepare('SELECT * FROM pedidos WHERE cliente_id = ? ORDER BY id DESC').all(req.user.id);
  res.json(lista.map(detalhar));
});

/**
 * Fecha uma venda de produtos. Serve tanto para a loja do cliente
 * quanto para a venda de balcao feita pelo barbeiro.
 */
rotasPedidos.post('/', exigir(), (req, res) => {
  const dados = schema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = dados.data;
  const gestao = req.user.papel !== 'CLIENTE';
  const cfg = getConfig();

  const linhas = [];
  for (const i of d.itens) {
    const p = db.prepare('SELECT * FROM produtos WHERE id = ? AND ativo = 1').get(i.produto_id);
    if (!p) return res.status(400).json({ erro: 'Um dos produtos nao esta mais disponivel.' });
    if (!gestao && !p.vendavel) return res.status(400).json({ erro: `"${p.nome}" nao esta a venda no app.` });
    if (p.estoque < i.quantidade) {
      return res.status(409).json({ erro: `Estoque insuficiente de "${p.nome}" (restam ${p.estoque}).` });
    }
    linhas.push({ produto: p, quantidade: i.quantidade });
  }

  const total = linhas.reduce((s, l) => s + l.produto.preco * l.quantidade, 0);

  try {
    const id = db.transaction(() => {
      const pedidoId = db
        .prepare(
          `INSERT INTO pedidos (cliente_id, cliente_nome, barbeiro_id, agendamento_id, total, pagamento, status, canal)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          gestao ? null : req.user.id,
          gestao ? (d.cliente_nome || 'Venda de balcao') : req.user.nome,
          d.barbeiro_id ?? null,
          d.agendamento_id ?? null,
          total,
          d.pagamento,
          d.pagamento === 'NA_RETIRADA' ? 'AGUARDANDO' : 'PAGO',
          gestao ? 'BALCAO' : 'LOJA'
        ).lastInsertRowid;

      const ins = db.prepare(
        'INSERT INTO pedido_itens (pedido_id, produto_id, nome, quantidade, preco_unit) VALUES (?, ?, ?, ?, ?)'
      );
      for (const l of linhas) {
        ins.run(pedidoId, l.produto.id, l.produto.nome, l.quantidade, l.produto.preco);
        moverEstoque(l.produto.id, -l.quantidade, 'Venda', `pedido#${pedidoId}`);
      }
      if (!gestao) {
        const pontos = Math.round(total * (Number(cfg.pontos_por_real) || 0));
        db.prepare('UPDATE users SET pontos = pontos + ? WHERE id = ?').run(pontos, req.user.id);
      }
      return pedidoId;
    })();
    res.status(201).json(detalhar(db.prepare('SELECT * FROM pedidos WHERE id = ?').get(id)));
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

rotasPedidos.patch('/:id/status', exigirGestao, (req, res) => {
  const p = db.prepare('SELECT * FROM pedidos WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ erro: 'Pedido nao encontrado.' });
  const status = String(req.body?.status || '');
  if (!['AGUARDANDO', 'PAGO', 'ENTREGUE', 'CANCELADO'].includes(status)) {
    return res.status(400).json({ erro: 'Status invalido.' });
  }
  // Cancelar devolve os itens ao estoque.
  if (status === 'CANCELADO' && p.status !== 'CANCELADO') {
    const itens = db.prepare('SELECT * FROM pedido_itens WHERE pedido_id = ?').all(p.id);
    db.transaction(() => {
      for (const i of itens) moverEstoque(i.produto_id, i.quantidade, 'Pedido cancelado', `pedido#${p.id}`);
      db.prepare('UPDATE pedidos SET status = ? WHERE id = ?').run(status, p.id);
    })();
  } else {
    db.prepare('UPDATE pedidos SET status = ? WHERE id = ?').run(status, p.id);
  }
  res.json(detalhar(db.prepare('SELECT * FROM pedidos WHERE id = ?').get(p.id)));
});
