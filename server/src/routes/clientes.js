import { Router } from 'express';
import { db } from '../lib/db.js';
import { exigirGestao } from '../lib/auth.js';

export const rotasClientes = Router();

/** Carteira de clientes com historico resumido — base para fidelizacao. */
rotasClientes.get('/', exigirGestao, (req, res) => {
  const busca = String(req.query.busca || '').toLowerCase();
  const where = busca ? "AND (lower(u.nome) LIKE @b OR u.telefone LIKE @b)" : '';
  const lista = db
    .prepare(
      `SELECT u.id, u.nome, u.telefone, u.email, u.pontos, u.observacoes, u.criado_em,
              COUNT(a.id) AS visitas,
              COALESCE(SUM(CASE WHEN a.status = 'CONCLUIDO' THEN a.preco ELSE 0 END), 0) AS gasto,
              MAX(a.inicio) AS ultima_visita
         FROM users u
         LEFT JOIN agendamentos a ON a.cliente_id = u.id AND a.status = 'CONCLUIDO'
        WHERE u.papel = 'CLIENTE' AND u.ativo = 1 ${where}
        GROUP BY u.id
        ORDER BY (ultima_visita IS NULL), ultima_visita DESC`
    )
    .all(busca ? { b: `%${busca}%` } : {});
  res.json(lista);
});

rotasClientes.get('/:id', exigirGestao, (req, res) => {
  const cliente = db.prepare("SELECT id, nome, telefone, email, pontos, observacoes, criado_em FROM users WHERE id = ? AND papel = 'CLIENTE'").get(req.params.id);
  if (!cliente) return res.status(404).json({ erro: 'Cliente nao encontrado.' });
  const agendamentos = db
    .prepare(
      `SELECT a.*, s.nome AS servico_nome, b.nome AS barbeiro_nome
         FROM agendamentos a
         JOIN servicos s ON s.id = a.servico_id
         JOIN barbeiros b ON b.id = a.barbeiro_id
        WHERE a.cliente_id = ? ORDER BY a.inicio DESC LIMIT 50`
    )
    .all(cliente.id);
  const pedidos = db.prepare('SELECT * FROM pedidos WHERE cliente_id = ? ORDER BY id DESC LIMIT 50').all(cliente.id);
  res.json({ ...cliente, agendamentos, pedidos });
});

/** Anotacoes do barbeiro sobre o cliente (preferencia de corte, alergia, etc.). */
rotasClientes.put('/:id/observacoes', exigirGestao, (req, res) => {
  db.prepare("UPDATE users SET observacoes = ? WHERE id = ? AND papel = 'CLIENTE'")
    .run(String(req.body?.observacoes || '').trim() || null, req.params.id);
  res.json({ ok: true });
});
