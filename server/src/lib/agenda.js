import { db, getConfig } from './db.js';
import {
  agoraISO, comporISO, diaSemana, diffDias, hhmmParaMin,
  hojeISO, minParaHhmm, partesISO, sobrepoe
} from './time.js';

/** Expediente do barbeiro no dia; cai para o horario padrao da barbearia se ele nao tiver o seu. */
export function expedienteDoDia(barbeiroId, data) {
  const dow = diaSemana(data);
  return (
    db.prepare('SELECT * FROM expediente WHERE barbeiro_id = ? AND dia_semana = ?').get(barbeiroId, dow) ||
    db.prepare('SELECT * FROM expediente WHERE barbeiro_id IS NULL AND dia_semana = ?').get(dow) ||
    null
  );
}

/** Duracao e preco do servico, considerando personalizacao do barbeiro. */
export function servicoDoBarbeiro(barbeiroId, servicoId) {
  const servico = db.prepare('SELECT * FROM servicos WHERE id = ? AND ativo = 1').get(servicoId);
  if (!servico) return null;
  const custom = db
    .prepare('SELECT preco, duracao_min FROM barbeiro_servicos WHERE barbeiro_id = ? AND servico_id = ?')
    .get(barbeiroId, servicoId);
  return {
    ...servico,
    preco: custom?.preco ?? servico.preco,
    duracao_min: custom?.duracao_min ?? servico.duracao_min
  };
}

/** Intervalos ja ocupados do barbeiro no dia (atendimentos + bloqueios), em minutos. */
export function ocupacaoDoDia(barbeiroId, data, ignorarAgendamentoId = null) {
  const ocupados = [];

  const agendamentos = db
    .prepare(
      `SELECT id, inicio, fim FROM agendamentos
        WHERE barbeiro_id = ? AND inicio >= ? AND inicio < ?
          AND status NOT IN ('CANCELADO','FALTOU')`
    )
    .all(barbeiroId, `${data}T00:00`, `${data}T23:59`);

  for (const a of agendamentos) {
    if (ignorarAgendamentoId && a.id === Number(ignorarAgendamentoId)) continue;
    ocupados.push({
      inicio: partesISO(a.inicio).minutos,
      fim: partesISO(a.fim).minutos,
      tipo: 'atendimento'
    });
  }

  const bloqueios = db
    .prepare(
      `SELECT inicio, fim, motivo FROM bloqueios
        WHERE (barbeiro_id = ? OR barbeiro_id IS NULL)
          AND inicio < ? AND fim > ?`
    )
    .all(barbeiroId, `${data}T23:59`, `${data}T00:00`);

  for (const b of bloqueios) {
    const ini = partesISO(b.inicio);
    const fim = partesISO(b.fim);
    ocupados.push({
      inicio: ini.data < data ? 0 : ini.minutos,
      fim: fim.data > data ? 24 * 60 : fim.minutos,
      tipo: 'bloqueio',
      motivo: b.motivo
    });
  }

  return ocupados;
}

/**
 * Horarios livres de um barbeiro em um dia para um servico.
 * Respeita expediente, pausa de almoco, folgas, atendimentos ja marcados,
 * antecedencia minima e o intervalo tecnico entre cortes configurado pelo dono.
 */
export function horariosLivres({ barbeiroId, data, duracaoMin, ignorarAgendamentoId = null, cfg = getConfig() }) {
  const exp = expedienteDoDia(barbeiroId, data);
  if (!exp || !exp.aberto) return [];

  const passo = Math.max(5, Number(cfg.intervalo_slot_min) || 15);
  const folga = Math.max(0, Number(cfg.intervalo_entre_cortes_min) || 0);
  const duracao = Math.max(5, Number(duracaoMin) || 30);

  const abre = hhmmParaMin(exp.abre);
  const fecha = hhmmParaMin(exp.fecha);
  const ocupados = ocupacaoDoDia(barbeiroId, data, ignorarAgendamentoId);

  if (exp.pausa_inicio && exp.pausa_fim) {
    ocupados.push({ inicio: hhmmParaMin(exp.pausa_inicio), fim: hhmmParaMin(exp.pausa_fim), tipo: 'pausa' });
  }

  // Limite inferior: agora + antecedencia minima (apenas para o dia de hoje).
  const agora = partesISO(agoraISO());
  const minimoHoje = data === hojeISO()
    ? agora.minutos + Math.round((Number(cfg.antecedencia_min_horas) || 0) * 60)
    : -Infinity;

  const livres = [];
  for (let ini = abre; ini + duracao <= fecha; ini += passo) {
    if (ini < minimoHoje) continue;
    const fim = ini + duracao;
    const conflita = ocupados.some((o) => sobrepoe(ini - folga, fim + folga, o.inicio, o.fim));
    if (!conflita) livres.push(minParaHhmm(ini));
  }
  return livres;
}

/** Valida se a data esta dentro da janela em que o cliente pode agendar. */
export function janelaValida(data, cfg = getConfig()) {
  const hoje = hojeISO();
  const distancia = diffDias(hoje, data);
  if (distancia < 0) return { ok: false, erro: 'Nao e possivel agendar em uma data que ja passou.' };
  if (distancia > (Number(cfg.antecedencia_max_dias) || 30)) {
    return { ok: false, erro: `A agenda so esta aberta ate ${cfg.antecedencia_max_dias} dias a frente.` };
  }
  return { ok: true };
}

/** Confere se o horario pedido continua disponivel no momento da gravacao. */
export function horarioDisponivel({ barbeiroId, inicio, duracaoMin, ignorarAgendamentoId = null, cfg = getConfig() }) {
  const { data, hora } = partesISO(inicio);
  const livres = horariosLivres({ barbeiroId, data, duracaoMin, ignorarAgendamentoId, cfg });
  return livres.includes(hora);
}

/** Mapa de disponibilidade dos proximos N dias — usado para pintar o calendario do cliente. */
export function calendarioDisponibilidade({ barbeiroId, servicoId, dias = 30, dataInicial = hojeISO() }) {
  const cfg = getConfig();
  const barbeiros = barbeiroId
    ? [db.prepare('SELECT * FROM barbeiros WHERE id = ? AND ativo = 1').get(barbeiroId)].filter(Boolean)
    : db.prepare('SELECT * FROM barbeiros WHERE ativo = 1').all();

  const saida = [];
  for (let i = 0; i <= dias; i++) {
    const data = i === 0 ? dataInicial : somar(dataInicial, i);
    let vagas = 0;
    for (const b of barbeiros) {
      const sv = servicoDoBarbeiro(b.id, servicoId);
      if (!sv) continue;
      vagas += horariosLivres({ barbeiroId: b.id, data, duracaoMin: sv.duracao_min, cfg }).length;
    }
    saida.push({ data, vagas });
  }
  return saida;
}

function somar(data, dias) {
  const [y, m, d] = data.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + dias);
  const p = (n) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${p(dt.getUTCMonth() + 1)}-${p(dt.getUTCDate())}`;
}

/** Junta os horarios livres de todos os barbeiros aptos ao servico. */
export function horariosPorBarbeiro({ data, servicoId, barbeiroId = null }) {
  const cfg = getConfig();
  const lista = barbeiroId
    ? [db.prepare('SELECT * FROM barbeiros WHERE id = ? AND ativo = 1').get(barbeiroId)].filter(Boolean)
    : db.prepare('SELECT * FROM barbeiros WHERE ativo = 1 ORDER BY nome').all();

  return lista
    .map((b) => {
      const sv = servicoDoBarbeiro(b.id, servicoId);
      if (!sv) return null;
      const apto = db
        .prepare('SELECT 1 FROM barbeiro_servicos WHERE barbeiro_id = ? AND servico_id = ?')
        .get(b.id, servicoId);
      if (!apto) return null;
      return {
        barbeiro: { id: b.id, nome: b.nome, apelido: b.apelido, foto: b.foto, cor: b.cor },
        preco: sv.preco,
        duracao_min: sv.duracao_min,
        horarios: horariosLivres({ barbeiroId: b.id, data, duracaoMin: sv.duracao_min, cfg })
      };
    })
    .filter(Boolean);
}
