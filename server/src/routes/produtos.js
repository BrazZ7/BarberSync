import { Router } from 'express';
import { z } from 'zod';
import { db } from '../lib/db.js';
import { exigirGestao } from '../lib/auth.js';

export const rotasProdutos = Router();

export const CATEGORIAS_PRODUTO = ['BEBIDA', 'POMADA', 'CREME', 'SHAMPOO', 'PERFUME', 'ACESSORIO', 'OUTROS'];

const schema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do produto.'),
  descricao: z.string().trim().optional().nullable(),
  categoria: z.enum(CATEGORIAS_PRODUTO).default('OUTROS'),
  marca: z.string().trim().optional().nullable(),
  sku: z.string().trim().optional().nullable(),
  preco: z.coerce.number().min(0, 'Preco invalido.'),
  custo: z.coerce.number().min(0).default(0),
  estoque: z.coerce.number().int().default(0),
  estoque_min: z.coerce.number().int().min(0).default(3),
  icone: z.string().trim().default('caixa'),
  cortesia: z.coerce.boolean().default(false),
  cortesia_preco: z.coerce.number().min(0).default(0),
  vendavel: z.coerce.boolean().default(true),
  ativo: z.coerce.boolean().default(true)
});

const normalizar = (p) => ({
  ...p,
  cortesia: !!p.cortesia,
  vendavel: !!p.vendavel,
  ativo: !!p.ativo,
  esgotado: p.estoque <= 0,
  estoque_baixo: p.estoque <= p.estoque_min
});

/** Aplica movimento de estoque com rastro no historico. Nunca deixa o saldo negativo. */
export function moverEstoque(produtoId, delta, motivo, referencia = null) {
  const p = db.prepare('SELECT * FROM produtos WHERE id = ?').get(produtoId);
  if (!p) throw new Error(`Produto ${produtoId} nao encontrado.`);
  const novo = p.estoque + delta;
  if (novo < 0) throw new Error(`Estoque insuficiente de "${p.nome}" (restam ${p.estoque}).`);
  db.prepare('UPDATE produtos SET estoque = ? WHERE id = ?').run(novo, produtoId);
  db.prepare('INSERT INTO estoque_mov (produto_id, delta, motivo, referencia) VALUES (?, ?, ?, ?)')
    .run(produtoId, delta, motivo, referencia);
  return novo;
}

rotasProdutos.get('/', (req, res) => {
  const gestao = req.user && req.user.papel !== 'CLIENTE';
  const filtros = [];
  const params = [];

  if (!gestao || req.query.todos !== '1') filtros.push('ativo = 1');
  if (req.query.categoria) { filtros.push('categoria = ?'); params.push(req.query.categoria); }
  if (req.query.cortesia === '1') filtros.push('cortesia = 1 AND estoque > 0');
  if (req.query.loja === '1') filtros.push('vendavel = 1');
  if (req.query.busca) { filtros.push('(lower(nome) LIKE ? OR lower(marca) LIKE ?)');
    const b = `%${String(req.query.busca).toLowerCase()}%`; params.push(b, b); }

  const where = filtros.length ? `WHERE ${filtros.join(' AND ')}` : '';
  const lista = db.prepare(`SELECT * FROM produtos ${where} ORDER BY categoria, nome`).all(...params);
  res.json(lista.map(normalizar));
});

rotasProdutos.get('/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM produtos WHERE id = ?').get(req.params.id);
  if (!p) return res.status(404).json({ erro: 'Produto nao encontrado.' });
  const movimentos = db
    .prepare('SELECT * FROM estoque_mov WHERE produto_id = ? ORDER BY id DESC LIMIT 50')
    .all(p.id);
  res.json({ ...normalizar(p), movimentos });
});

rotasProdutos.post('/', exigirGestao, (req, res) => {
  const dados = schema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = dados.data;
  const info = db
    .prepare(
      `INSERT INTO produtos (nome, descricao, categoria, marca, sku, preco, custo, estoque, estoque_min,
                             icone, cortesia, cortesia_preco, vendavel, ativo)
       VALUES (@nome, @descricao, @categoria, @marca, @sku, @preco, @custo, @estoque, @estoque_min,
               @icone, @cortesia, @cortesia_preco, @vendavel, @ativo)`
    )
    .run({
      ...d,
      descricao: d.descricao || null,
      marca: d.marca || null,
      sku: d.sku || null,
      cortesia: d.cortesia ? 1 : 0,
      vendavel: d.vendavel ? 1 : 0,
      ativo: d.ativo ? 1 : 0
    });
  if (d.estoque > 0) {
    db.prepare('INSERT INTO estoque_mov (produto_id, delta, motivo) VALUES (?, ?, ?)')
      .run(info.lastInsertRowid, d.estoque, 'Estoque inicial');
  }
  res.status(201).json(normalizar(db.prepare('SELECT * FROM produtos WHERE id = ?').get(info.lastInsertRowid)));
});

rotasProdutos.put('/:id', exigirGestao, (req, res) => {
  const atual = db.prepare('SELECT * FROM produtos WHERE id = ?').get(req.params.id);
  if (!atual) return res.status(404).json({ erro: 'Produto nao encontrado.' });

  const dados = schema.partial().safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = { ...atual, ...dados.data };

  // Ajuste manual do estoque pela tela de edicao tambem vira movimento.
  if (dados.data.estoque !== undefined && dados.data.estoque !== atual.estoque) {
    db.prepare('INSERT INTO estoque_mov (produto_id, delta, motivo) VALUES (?, ?, ?)')
      .run(atual.id, dados.data.estoque - atual.estoque, 'Ajuste manual');
  }

  db.prepare(
    `UPDATE produtos SET nome=@nome, descricao=@descricao, categoria=@categoria, marca=@marca, sku=@sku,
            preco=@preco, custo=@custo, estoque=@estoque, estoque_min=@estoque_min, icone=@icone,
            cortesia=@cortesia, cortesia_preco=@cortesia_preco, vendavel=@vendavel, ativo=@ativo
      WHERE id=@id`
  ).run({
    ...d,
    id: atual.id,
    descricao: d.descricao || null,
    marca: d.marca || null,
    sku: d.sku || null,
    cortesia: d.cortesia ? 1 : 0,
    vendavel: d.vendavel ? 1 : 0,
    ativo: d.ativo ? 1 : 0
  });
  res.json(normalizar(db.prepare('SELECT * FROM produtos WHERE id = ?').get(atual.id)));
});

// Entrada/saida rapida de estoque (compra do fornecedor, perda, uso interno...).
rotasProdutos.post('/:id/estoque', exigirGestao, (req, res) => {
  const delta = Number(req.body?.delta);
  if (!Number.isInteger(delta) || delta === 0) {
    return res.status(400).json({ erro: 'Informe uma quantidade inteira diferente de zero.' });
  }
  try {
    const saldo = moverEstoque(Number(req.params.id), delta, String(req.body?.motivo || (delta > 0 ? 'Entrada' : 'Saida')));
    res.json({ ok: true, estoque: saldo });
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

rotasProdutos.delete('/:id', exigirGestao, (req, res) => {
  const usos = db.prepare('SELECT COUNT(*) AS n FROM pedido_itens WHERE produto_id = ?').get(req.params.id).n;
  if (usos > 0) {
    db.prepare('UPDATE produtos SET ativo = 0 WHERE id = ?').run(req.params.id);
    return res.json({ ok: true, desativado: true, mensagem: 'Produto ja vendido: foi desativado em vez de excluido.' });
  }
  db.prepare('DELETE FROM produtos WHERE id = ?').run(req.params.id);
  res.json({ ok: true, desativado: false });
});
