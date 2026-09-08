import { Router } from 'express';
import { db } from '../lib/db.js';
import { exigirGestao } from '../lib/auth.js';
import { hojeISO, somarDias } from '../lib/time.js';

export const rotasPainel = Router();

/** Visao geral do dia + indicadores do periodo. E a primeira tela do barbeiro. */
rotasPainel.get('/resumo', exigirGestao, (req, res) => {
  const hoje = hojeISO();
  const de = String(req.query.de || somarDias(hoje, -29));
  const ate = String(req.query.ate || hoje);

  const agendaHoje = db
    .prepare(
      `SELECT a.*, s.nome AS servico_nome, s.icone AS servico_icone,
              b.nome AS barbeiro_nome, b.cor AS barbeiro_cor
         FROM agendamentos a
         JOIN servicos s ON s.id = a.servico_id
         JOIN barbeiros b ON b.id = a.barbeiro_id
        WHERE a.inicio >= ? AND a.inicio <= ?
        ORDER BY a.inicio`
    )
    .all(`${hoje}T00:00`, `${hoje}T23:59`);

  const receitaServicos = db
    .prepare(
      `SELECT COALESCE(SUM(preco), 0) AS total, COUNT(*) AS qtd FROM agendamentos
        WHERE status = 'CONCLUIDO' AND date(inicio) BETWEEN ? AND ?`
    )
    .get(de, ate);

  const receitaProdutos = db
    .prepare(
      `SELECT COALESCE(SUM(total), 0) AS total, COUNT(*) AS qtd FROM pedidos
        WHERE status IN ('PAGO','ENTREGUE') AND canal = 'LOJA' AND date(criado_em) BETWEEN ? AND ?`
    )
    .get(de, ate);

  const receitaBalcao = db
    .prepare(
      `SELECT COALESCE(SUM(total), 0) AS total FROM pedidos
        WHERE status IN ('PAGO','ENTREGUE') AND canal = 'BALCAO' AND date(criado_em) BETWEEN ? AND ?`
    )
    .get(de, ate);

  const receitaHoje = db
    .prepare(
      `SELECT COALESCE(SUM(total), 0) AS total FROM pedidos
        WHERE status IN ('PAGO','ENTREGUE') AND date(criado_em) = ?`
    )
    .get(hoje);

  const porStatus = db
    .prepare(
      `SELECT status, COUNT(*) AS qtd FROM agendamentos
        WHERE date(inicio) BETWEEN ? AND ? GROUP BY status`
    )
    .all(de, ate);

  const topServicos = db
    .prepare(
      `SELECT s.nome, s.icone, COUNT(*) AS qtd, COALESCE(SUM(a.preco), 0) AS total
         FROM agendamentos a JOIN servicos s ON s.id = a.servico_id
        WHERE a.status = 'CONCLUIDO' AND date(a.inicio) BETWEEN ? AND ?
        GROUP BY s.id ORDER BY qtd DESC LIMIT 8`
    )
    .all(de, ate);

  const topProdutos = db
    .prepare(
      `SELECT pi.nome, SUM(pi.quantidade) AS qtd, SUM(pi.quantidade * pi.preco_unit) AS total
         FROM pedido_itens pi JOIN pedidos p ON p.id = pi.pedido_id
        WHERE p.status IN ('PAGO','ENTREGUE') AND date(p.criado_em) BETWEEN ? AND ?
        GROUP BY pi.produto_id ORDER BY qtd DESC LIMIT 8`
    )
    .all(de, ate);

  const porBarbeiro = db
    .prepare(
      `SELECT b.id, b.nome, b.cor, b.comissao_pct, COUNT(a.id) AS atendimentos,
              COALESCE(SUM(a.preco), 0) AS receita
         FROM barbeiros b
         LEFT JOIN agendamentos a
           ON a.barbeiro_id = b.id AND a.status = 'CONCLUIDO' AND date(a.inicio) BETWEEN ? AND ?
        WHERE b.ativo = 1
        GROUP BY b.id ORDER BY receita DESC`
    )
    .all(de, ate)
    .map((b) => ({ ...b, comissao: +(b.receita * b.comissao_pct / 100).toFixed(2) }));

  const estoqueBaixo = db
    .prepare('SELECT id, nome, categoria, icone, estoque, estoque_min FROM produtos WHERE ativo = 1 AND estoque <= estoque_min ORDER BY estoque')
    .all();

  const faturamentoDiario = db
    .prepare(
      `SELECT dia, SUM(total) AS total FROM (
         SELECT date(inicio) AS dia, preco AS total FROM agendamentos
          WHERE status = 'CONCLUIDO' AND date(inicio) BETWEEN ? AND ?
         UNION ALL
         SELECT date(criado_em) AS dia, total FROM pedidos
          WHERE status IN ('PAGO','ENTREGUE') AND canal = 'LOJA' AND date(criado_em) BETWEEN ? AND ?
       ) GROUP BY dia ORDER BY dia`
    )
    .all(de, ate, de, ate);

  const notaMedia = db
    .prepare(
      `SELECT ROUND(AVG(nota), 2) AS media, COUNT(*) AS qtd FROM avaliacoes av
         JOIN agendamentos a ON a.id = av.agendamento_id
        WHERE date(a.inicio) BETWEEN ? AND ?`
    )
    .get(de, ate);

  const novosClientes = db
    .prepare(`SELECT COUNT(*) AS qtd FROM users WHERE papel = 'CLIENTE' AND date(criado_em) BETWEEN ? AND ?`)
    .get(de, ate).qtd;

  res.json({
    periodo: { de, ate },
    hoje: {
      data: hoje,
      agendamentos: agendaHoje,
      total: agendaHoje.length,
      concluidos: agendaHoje.filter((a) => a.status === 'CONCLUIDO').length,
      receita: receitaHoje.total
    },
    receita: {
      servicos: receitaServicos.total,
      produtos: receitaProdutos.total,
      balcao: receitaBalcao.total,
      total: receitaServicos.total + receitaProdutos.total,
      atendimentos: receitaServicos.qtd,
      pedidos: receitaProdutos.qtd,
      ticket_medio: receitaServicos.qtd ? +((receitaServicos.total + receitaProdutos.total) / receitaServicos.qtd).toFixed(2) : 0
    },
    por_status: porStatus,
    top_servicos: topServicos,
    top_produtos: topProdutos,
    por_barbeiro: porBarbeiro,
    estoque_baixo: estoqueBaixo,
    faturamento_diario: faturamentoDiario,
    avaliacoes: notaMedia,
    novos_clientes: novosClientes
  });
});

/** Cortesias a entregar no balcao hoje — lista rapida para o atendente. */
rotasPainel.get('/cortesias-hoje', exigirGestao, (req, res) => {
  const data = String(req.query.data || hojeISO());
  const lista = db
    .prepare(
      `SELECT ac.id, ac.quantidade, ac.entregue, ac.preco, p.nome AS produto, p.icone,
              a.id AS agendamento_id, a.inicio, a.cliente_nome, a.status, b.nome AS barbeiro
         FROM agendamento_cortesias ac
         JOIN agendamentos a ON a.id = ac.agendamento_id
         JOIN produtos p ON p.id = ac.produto_id
         JOIN barbeiros b ON b.id = a.barbeiro_id
        WHERE date(a.inicio) = ? AND a.status NOT IN ('CANCELADO','FALTOU')
        ORDER BY a.inicio`
    )
    .all(data)
    .map((c) => ({ ...c, entregue: !!c.entregue }));
  res.json(lista);
});

rotasPainel.patch('/cortesias/:id', exigirGestao, (req, res) => {
  db.prepare('UPDATE agendamento_cortesias SET entregue = ? WHERE id = ?')
    .run(req.body?.entregue ? 1 : 0, req.params.id);
  res.json({ ok: true });
});
