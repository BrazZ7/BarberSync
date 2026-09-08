import { Router } from 'express';
import { z } from 'zod';
import { db, getConfig } from '../lib/db.js';
import { exigir, exigirGestao } from '../lib/auth.js';
import { moverEstoque } from './produtos.js';
import {
  calendarioDisponibilidade, horarioDisponivel,
  horariosPorBarbeiro, janelaValida, servicoDoBarbeiro
} from '../lib/agenda.js';
import { agoraISO, comporISO, hhmmParaMin, hojeISO, partesISO, somarDias } from '../lib/time.js';

export const rotasAgendamentos = Router();

export const STATUS = ['CONFIRMADO', 'EM_ATENDIMENTO', 'CONCLUIDO', 'CANCELADO', 'FALTOU'];
const ABERTOS = ['CONFIRMADO', 'EM_ATENDIMENTO'];

const criarSchema = z.object({
  servico_id: z.coerce.number().int(),
  barbeiro_id: z.coerce.number().int(),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data invalida.'),
  hora: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Horario invalido.'),
  observacoes: z.string().trim().max(500).optional().nullable(),
  cortesias: z.array(z.object({
    produto_id: z.coerce.number().int(),
    quantidade: z.coerce.number().int().min(1).max(5).default(1)
  })).default([]),
  // usados apenas quando o proprio barbeiro agenda alguem no balcao
  cliente_nome: z.string().trim().optional(),
  cliente_tel: z.string().trim().optional()
});

function detalhar(a) {
  if (!a) return null;
  const cortesias = db
    .prepare(
      `SELECT ac.id, ac.produto_id, ac.quantidade, ac.preco, ac.entregue,
              p.nome, p.icone, p.categoria
         FROM agendamento_cortesias ac JOIN produtos p ON p.id = ac.produto_id
        WHERE ac.agendamento_id = ?`
    )
    .all(a.id)
    .map((c) => ({ ...c, entregue: !!c.entregue }));
  const servico = db.prepare('SELECT id, nome, categoria, icone, duracao_min FROM servicos WHERE id = ?').get(a.servico_id);
  const barbeiro = db.prepare('SELECT id, nome, apelido, cor, foto FROM barbeiros WHERE id = ?').get(a.barbeiro_id);
  const avaliacao = db.prepare('SELECT nota, comentario FROM avaliacoes WHERE agendamento_id = ?').get(a.id) || null;
  const totalCortesias = cortesias.reduce((s, c) => s + c.preco * c.quantidade, 0);
  return {
    ...a,
    servico,
    barbeiro,
    cortesias,
    avaliacao,
    total: a.preco + totalCortesias,
    total_cortesias: totalCortesias
  };
}

// ---------------------------------------------------------------- consultas

/** Horarios livres para um servico em uma data, por barbeiro. Publico. */
rotasAgendamentos.get('/disponibilidade', (req, res) => {
  const { servico_id, data, barbeiro_id } = req.query;
  if (!servico_id || !data) return res.status(400).json({ erro: 'Informe o servico e a data.' });
  const janela = janelaValida(String(data));
  if (!janela.ok) return res.status(400).json({ erro: janela.erro });
  res.json({
    data,
    opcoes: horariosPorBarbeiro({
      data: String(data),
      servicoId: Number(servico_id),
      barbeiroId: barbeiro_id ? Number(barbeiro_id) : null
    })
  });
});

/** Quantas vagas existem em cada dia — alimenta o calendario do cliente. */
rotasAgendamentos.get('/calendario', (req, res) => {
  const { servico_id, barbeiro_id, dias } = req.query;
  if (!servico_id) return res.status(400).json({ erro: 'Informe o servico.' });
  const cfg = getConfig();
  res.json(
    calendarioDisponibilidade({
      servicoId: Number(servico_id),
      barbeiroId: barbeiro_id ? Number(barbeiro_id) : null,
      dias: Math.min(Number(dias) || cfg.antecedencia_max_dias, cfg.antecedencia_max_dias)
    })
  );
});

/** Agenda da barbearia (gestao). Filtra por periodo, barbeiro e status. */
rotasAgendamentos.get('/', exigirGestao, (req, res) => {
  const de = String(req.query.de || hojeISO());
  const ate = String(req.query.ate || de);
  const filtros = ['a.inicio >= ? AND a.inicio <= ?'];
  const params = [`${de}T00:00`, `${ate}T23:59`];

  if (req.query.barbeiro_id) { filtros.push('a.barbeiro_id = ?'); params.push(Number(req.query.barbeiro_id)); }
  if (req.query.status) { filtros.push('a.status = ?'); params.push(String(req.query.status)); }

  const lista = db
    .prepare(`SELECT a.* FROM agendamentos a WHERE ${filtros.join(' AND ')} ORDER BY a.inicio`)
    .all(...params);
  res.json(lista.map(detalhar));
});

/** Agendamentos do cliente logado. */
rotasAgendamentos.get('/meus', exigir(), (req, res) => {
  const lista = db
    .prepare('SELECT * FROM agendamentos WHERE cliente_id = ? ORDER BY inicio DESC')
    .all(req.user.id);
  const cfg = getConfig();
  const agora = agoraISO();
  res.json(
    lista.map((a) => {
      const d = detalhar(a);
      const limite = minutosAte(agora, a.inicio);
      return {
        ...d,
        futuro: a.inicio > agora,
        pode_cancelar: ABERTOS.includes(a.status) && limite >= (Number(cfg.cancelamento_horas) || 0) * 60,
        pode_avaliar: a.status === 'CONCLUIDO' && !d.avaliacao
      };
    })
  );
});

function minutosAte(deISO, ateISO) {
  const a = partesISO(deISO);
  const b = partesISO(ateISO);
  const dia = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 60000; };
  return dia(b.data) + b.minutos - (dia(a.data) + a.minutos);
}

rotasAgendamentos.get('/:id', exigir(), (req, res) => {
  const a = db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ erro: 'Agendamento nao encontrado.' });
  if (req.user.papel === 'CLIENTE' && a.cliente_id !== req.user.id) {
    return res.status(403).json({ erro: 'Este agendamento nao e seu.' });
  }
  res.json(detalhar(a));
});

// ------------------------------------------------------------------ criacao

rotasAgendamentos.post('/', exigir(), (req, res) => {
  const dados = criarSchema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = dados.data;
  const cfg = getConfig();
  const gestao = req.user.papel !== 'CLIENTE';

  const janela = janelaValida(d.data, cfg);
  if (!janela.ok && !gestao) return res.status(400).json({ erro: janela.erro });

  const barbeiro = db.prepare('SELECT * FROM barbeiros WHERE id = ? AND ativo = 1').get(d.barbeiro_id);
  if (!barbeiro) return res.status(404).json({ erro: 'Barbeiro indisponivel.' });

  const servico = servicoDoBarbeiro(d.barbeiro_id, d.servico_id);
  if (!servico) return res.status(404).json({ erro: 'Servico indisponivel.' });

  const apto = db
    .prepare('SELECT 1 FROM barbeiro_servicos WHERE barbeiro_id = ? AND servico_id = ?')
    .get(d.barbeiro_id, d.servico_id);
  if (!apto) return res.status(400).json({ erro: `${barbeiro.nome} nao realiza este servico.` });

  const inicio = `${d.data}T${d.hora}`;
  const fim = comporISO(d.data, hhmmParaMin(d.hora) + servico.duracao_min);

  // O barbeiro pode encaixar no balcao; o cliente respeita a grade de horarios.
  if (!gestao && !horarioDisponivel({ barbeiroId: d.barbeiro_id, inicio, duracaoMin: servico.duracao_min, cfg })) {
    return res.status(409).json({ erro: 'Este horario acabou de ser ocupado. Escolha outro, por favor.' });
  }
  if (gestao) {
    const conflito = db
      .prepare(
        `SELECT 1 FROM agendamentos WHERE barbeiro_id = ? AND status NOT IN ('CANCELADO','FALTOU')
           AND inicio < ? AND fim > ?`
      )
      .get(d.barbeiro_id, fim, inicio);
    if (conflito) return res.status(409).json({ erro: 'O barbeiro ja tem um atendimento neste horario.' });
  }

  // Cortesias: valida limite de gratuitas e disponibilidade em estoque.
  const cortesias = [];
  let gratuitasUsadas = 0;
  for (const c of d.cortesias) {
    const p = db.prepare('SELECT * FROM produtos WHERE id = ? AND ativo = 1 AND cortesia = 1').get(c.produto_id);
    if (!p) return res.status(400).json({ erro: 'Uma das cortesias escolhidas nao esta disponivel.' });
    if (p.estoque < c.quantidade) return res.status(409).json({ erro: `Cortesia "${p.nome}" esgotada no momento.` });
    if (p.cortesia_preco === 0) gratuitasUsadas += c.quantidade;
    cortesias.push({ produto: p, quantidade: c.quantidade, preco: p.cortesia_preco });
  }
  const limite = Number(cfg.cortesia_gratis_limite ?? 1);
  if (!gestao && gratuitasUsadas > limite) {
    return res.status(400).json({ erro: `Voce pode escolher ate ${limite} cortesia(s) gratis por atendimento.` });
  }

  const clienteNome = gestao ? (d.cliente_nome?.trim() || 'Cliente do balcão') : req.user.nome;
  const clienteTel = gestao ? (d.cliente_tel?.trim() || null) : req.user.telefone;

  try {
    const criado = db.transaction(() => {
      const info = db
        .prepare(
          `INSERT INTO agendamentos (cliente_id, cliente_nome, cliente_tel, barbeiro_id, servico_id,
                                     inicio, fim, status, preco, observacoes, origem)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'CONFIRMADO', ?, ?, ?)`
        )
        .run(
          gestao ? null : req.user.id, clienteNome, clienteTel, d.barbeiro_id, d.servico_id,
          inicio, fim, servico.preco, d.observacoes || null, gestao ? 'BALCAO' : 'CLIENTE'
        );
      const id = info.lastInsertRowid;
      const ins = db.prepare(
        'INSERT INTO agendamento_cortesias (agendamento_id, produto_id, quantidade, preco) VALUES (?, ?, ?, ?)'
      );
      for (const c of cortesias) {
        ins.run(id, c.produto.id, c.quantidade, c.preco);
        // Reserva a bebida/brinde para que ela nao seja vendida a outra pessoa.
        moverEstoque(c.produto.id, -c.quantidade, 'Cortesia reservada', `agendamento#${id}`);
      }
      return id;
    })();
    res.status(201).json(detalhar(db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(criado)));
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

// ----------------------------------------------------------------- mudancas

/** Reagendar (cliente ou gestao) — mantem cortesias e recalcula fim/preco. */
rotasAgendamentos.put('/:id', exigir(), (req, res) => {
  const a = db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ erro: 'Agendamento nao encontrado.' });
  const gestao = req.user.papel !== 'CLIENTE';
  if (!gestao && a.cliente_id !== req.user.id) return res.status(403).json({ erro: 'Este agendamento nao e seu.' });
  if (!ABERTOS.includes(a.status)) return res.status(400).json({ erro: 'Este agendamento ja foi encerrado.' });

  const cfg = getConfig();
  const barbeiroId = Number(req.body?.barbeiro_id ?? a.barbeiro_id);
  const servicoId = Number(req.body?.servico_id ?? a.servico_id);
  const { data: dataAtual, hora: horaAtual } = partesISO(a.inicio);
  const data = String(req.body?.data || dataAtual);
  const hora = String(req.body?.hora || horaAtual);

  const servico = servicoDoBarbeiro(barbeiroId, servicoId);
  if (!servico) return res.status(400).json({ erro: 'Servico indisponivel para este barbeiro.' });

  const inicio = `${data}T${hora}`;
  const fim = comporISO(data, hhmmParaMin(hora) + servico.duracao_min);

  if (!gestao) {
    const janela = janelaValida(data, cfg);
    if (!janela.ok) return res.status(400).json({ erro: janela.erro });
  }
  const livre = horarioDisponivel({
    barbeiroId, inicio, duracaoMin: servico.duracao_min, ignorarAgendamentoId: a.id, cfg
  });
  if (!livre && !gestao) return res.status(409).json({ erro: 'Horario indisponivel. Escolha outro.' });

  db.prepare(
    `UPDATE agendamentos SET barbeiro_id = ?, servico_id = ?, inicio = ?, fim = ?, preco = ?, observacoes = ?
      WHERE id = ?`
  ).run(barbeiroId, servicoId, inicio, fim, servico.preco, req.body?.observacoes ?? a.observacoes, a.id);

  res.json(detalhar(db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(a.id)));
});

/** Muda o status. Concluir gera a venda das cortesias pagas e credita fidelidade. */
rotasAgendamentos.patch('/:id/status', exigirGestao, (req, res) => {
  const a = db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ erro: 'Agendamento nao encontrado.' });

  const status = String(req.body?.status || '');
  if (!STATUS.includes(status)) return res.status(400).json({ erro: 'Status invalido.' });
  if (a.status === status) return res.json(detalhar(a));

  const cfg = getConfig();
  try {
    db.transaction(() => {
      // Devolve as cortesias reservadas quando o atendimento nao acontece.
      if (['CANCELADO', 'FALTOU'].includes(status) && ABERTOS.includes(a.status)) {
        devolverCortesias(a.id);
      }
      db.prepare('UPDATE agendamentos SET status = ? WHERE id = ?').run(status, a.id);

      if (status === 'CONCLUIDO') {
        const cortesias = db
          .prepare('SELECT * FROM agendamento_cortesias WHERE agendamento_id = ?')
          .all(a.id);
        db.prepare('UPDATE agendamento_cortesias SET entregue = 1 WHERE agendamento_id = ?').run(a.id);

        const totalCortesias = cortesias.reduce((s, c) => s + c.preco * c.quantidade, 0);
        const total = a.preco + totalCortesias;

        const pedidoId = db
          .prepare(
            `INSERT INTO pedidos (cliente_id, cliente_nome, barbeiro_id, agendamento_id, total, pagamento, status, canal)
             VALUES (?, ?, ?, ?, ?, ?, 'PAGO', 'BALCAO')`
          )
          .run(a.cliente_id, a.cliente_nome, a.barbeiro_id, a.id, total, String(req.body?.pagamento || 'DINHEIRO'))
          .lastInsertRowid;

        const insItem = db.prepare(
          'INSERT INTO pedido_itens (pedido_id, produto_id, nome, quantidade, preco_unit) VALUES (?, ?, ?, ?, ?)'
        );
        for (const c of cortesias) {
          const p = db.prepare('SELECT nome FROM produtos WHERE id = ?').get(c.produto_id);
          insItem.run(pedidoId, c.produto_id, p?.nome || 'Cortesia', c.quantidade, c.preco);
        }
        if (a.cliente_id) {
          const pontos = Math.round(total * (Number(cfg.pontos_por_real) || 0));
          db.prepare('UPDATE users SET pontos = pontos + ? WHERE id = ?').run(pontos, a.cliente_id);
        }
      }
    })();
    res.json(detalhar(db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(a.id)));
  } catch (e) {
    res.status(400).json({ erro: e.message });
  }
});

function devolverCortesias(agendamentoId) {
  const cortesias = db
    .prepare('SELECT * FROM agendamento_cortesias WHERE agendamento_id = ? AND entregue = 0')
    .all(agendamentoId);
  for (const c of cortesias) {
    moverEstoque(c.produto_id, c.quantidade, 'Cortesia devolvida', `agendamento#${agendamentoId}`);
  }
}

/** Cancelamento pelo cliente, respeitando a antecedencia definida pela barbearia. */
rotasAgendamentos.delete('/:id', exigir(), (req, res) => {
  const a = db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ erro: 'Agendamento nao encontrado.' });
  const gestao = req.user.papel !== 'CLIENTE';
  if (!gestao && a.cliente_id !== req.user.id) return res.status(403).json({ erro: 'Este agendamento nao e seu.' });
  if (!ABERTOS.includes(a.status)) return res.status(400).json({ erro: 'Este agendamento ja foi encerrado.' });

  const cfg = getConfig();
  if (!gestao) {
    const faltam = minutosAte(agoraISO(), a.inicio);
    const minimo = (Number(cfg.cancelamento_horas) || 0) * 60;
    if (faltam < minimo) {
      return res.status(400).json({
        erro: `Cancelamentos pelo app so ate ${cfg.cancelamento_horas}h antes. Ligue para a barbearia: ${cfg.telefone}.`
      });
    }
  }
  db.transaction(() => {
    devolverCortesias(a.id);
    db.prepare('UPDATE agendamentos SET status = ? WHERE id = ?').run('CANCELADO', a.id);
  })();
  res.json({ ok: true });
});

rotasAgendamentos.post('/:id/avaliar', exigir(), (req, res) => {
  const a = db.prepare('SELECT * FROM agendamentos WHERE id = ?').get(req.params.id);
  if (!a) return res.status(404).json({ erro: 'Agendamento nao encontrado.' });
  if (a.cliente_id !== req.user.id) return res.status(403).json({ erro: 'Este agendamento nao e seu.' });
  if (a.status !== 'CONCLUIDO') return res.status(400).json({ erro: 'Avalie apenas atendimentos concluidos.' });

  const nota = Number(req.body?.nota);
  if (!Number.isInteger(nota) || nota < 1 || nota > 5) return res.status(400).json({ erro: 'Nota deve ser de 1 a 5.' });

  db.prepare(
    `INSERT INTO avaliacoes (agendamento_id, nota, comentario) VALUES (?, ?, ?)
     ON CONFLICT(agendamento_id) DO UPDATE SET nota = excluded.nota, comentario = excluded.comentario`
  ).run(a.id, nota, String(req.body?.comentario || '').trim() || null);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- bloqueios

rotasAgendamentos.get('/bloqueios/lista', exigirGestao, (req, res) => {
  const de = String(req.query.de || hojeISO());
  const ate = String(req.query.ate || somarDias(de, 60));
  const lista = db
    .prepare(
      `SELECT b.*, bb.nome AS barbeiro_nome FROM bloqueios b
         LEFT JOIN barbeiros bb ON bb.id = b.barbeiro_id
        WHERE b.fim >= ? AND b.inicio <= ? ORDER BY b.inicio`
    )
    .all(`${de}T00:00`, `${ate}T23:59`);
  res.json(lista);
});

rotasAgendamentos.post('/bloqueios', exigirGestao, (req, res) => {
  const schema = z.object({
    barbeiro_id: z.coerce.number().int().nullable().optional(),
    inicio: z.string().min(10, 'Informe o inicio.'),
    fim: z.string().min(10, 'Informe o fim.'),
    motivo: z.string().trim().max(200).optional().nullable()
  });
  const dados = schema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  const d = dados.data;
  if (d.inicio >= d.fim) return res.status(400).json({ erro: 'O fim precisa ser depois do inicio.' });

  const info = db
    .prepare('INSERT INTO bloqueios (barbeiro_id, inicio, fim, motivo) VALUES (?, ?, ?, ?)')
    .run(d.barbeiro_id ?? null, d.inicio, d.fim, d.motivo || null);
  res.status(201).json(db.prepare('SELECT * FROM bloqueios WHERE id = ?').get(info.lastInsertRowid));
});

rotasAgendamentos.delete('/bloqueios/:id', exigirGestao, (req, res) => {
  db.prepare('DELETE FROM bloqueios WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});
