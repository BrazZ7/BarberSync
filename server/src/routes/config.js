import { Router } from 'express';
import { z } from 'zod';
import { db, getConfig, setConfig } from '../lib/db.js';
import { exigir, exigirGestao } from '../lib/auth.js';
import { DIAS } from '../lib/time.js';

export const rotasConfig = Router();

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

const schema = z.object({
  nome: z.string().trim().min(2).optional(),
  logo: z.string().trim().max(500).optional().or(z.literal('')),
  slogan: z.string().trim().optional(),
  endereco: z.string().trim().optional(),
  telefone: z.string().trim().optional(),
  instagram: z.string().trim().optional(),
  intervalo_slot_min: z.coerce.number().int().min(5).max(120).optional(),
  antecedencia_min_horas: z.coerce.number().min(0).max(72).optional(),
  antecedencia_max_dias: z.coerce.number().int().min(1).max(180).optional(),
  cancelamento_horas: z.coerce.number().min(0).max(72).optional(),
  intervalo_entre_cortes_min: z.coerce.number().int().min(0).max(120).optional(),
  cortesia_gratis_limite: z.coerce.number().int().min(0).max(10).optional(),
  pontos_por_real: z.coerce.number().min(0).max(100).optional()
});

/** Dados publicos da barbearia + horario de funcionamento (usado na home do cliente). */
rotasConfig.get('/', (req, res) => {
  const cfg = getConfig();
  const expediente = db
    .prepare('SELECT * FROM expediente WHERE barbeiro_id IS NULL ORDER BY dia_semana')
    .all()
    .map((e) => ({ ...e, aberto: !!e.aberto, dia_nome: DIAS[e.dia_semana] }));
  res.json({ ...cfg, expediente });
});

rotasConfig.put('/', exigir('ADMIN'), (req, res) => {
  const dados = schema.safeParse(req.body);
  if (!dados.success) return res.status(400).json({ erro: dados.error.issues[0].message });
  res.json(setConfig(dados.data));
});

/** Horario padrao de funcionamento da barbearia (barbeiro_id NULL). */
rotasConfig.put('/expediente', exigirGestao, (req, res) => {
  const lista = z
    .array(
      z.object({
        dia_semana: z.coerce.number().int().min(0).max(6),
        abre: z.string().regex(HORA, 'Horario invalido (HH:MM).'),
        fecha: z.string().regex(HORA, 'Horario invalido (HH:MM).'),
        pausa_inicio: z.string().regex(HORA).optional().nullable().or(z.literal('')),
        pausa_fim: z.string().regex(HORA).optional().nullable().or(z.literal('')),
        aberto: z.coerce.boolean().default(true)
      })
    )
    .safeParse(req.body?.expediente || []);
  if (!lista.success) return res.status(400).json({ erro: lista.error.issues[0].message });

  for (const e of lista.data) {
    if (e.abre >= e.fecha) return res.status(400).json({ erro: `${DIAS[e.dia_semana]}: abertura precisa ser antes do fechamento.` });
  }

  db.transaction((itens) => {
    db.prepare('DELETE FROM expediente WHERE barbeiro_id IS NULL').run();
    const ins = db.prepare(
      `INSERT INTO expediente (barbeiro_id, dia_semana, abre, fecha, pausa_inicio, pausa_fim, aberto)
       VALUES (NULL, ?, ?, ?, ?, ?, ?)`
    );
    for (const e of itens) ins.run(e.dia_semana, e.abre, e.fecha, e.pausa_inicio || null, e.pausa_fim || null, e.aberto ? 1 : 0);
  })(lista.data);

  const expediente = db
    .prepare('SELECT * FROM expediente WHERE barbeiro_id IS NULL ORDER BY dia_semana')
    .all()
    .map((e) => ({ ...e, aberto: !!e.aberto, dia_nome: DIAS[e.dia_semana] }));
  res.json({ expediente });
});
