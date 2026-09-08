/**
 * Cada servico e produto carrega uma chave de icone. O mapa abaixo transforma
 * essa chave num emoji grande — o objetivo e reconhecimento imediato, tanto
 * para o cliente escolhendo quanto para o barbeiro batendo o olho na agenda.
 */
const ICONES: Record<string, string> = {
  // servicos
  tesoura: '✂️', degrade: '💈', navalha: '🪒', maquina: '🔌', crianca: '🧒',
  raio: '⚡', barba: '🧔', toalha: '🔥', bigode: '👨', combo: '⭐',
  sobrancelha: '👁️', spray: '🧴', pincel: '🖌️', gota: '💧', estrela: '✨',
  // produtos
  agua: '💧', cafe: '☕', refri: '🥤', suco: '🧃', energetico: '⚡',
  cerveja: '🍺', whisky: '🥃', pomada: '🫙', cera: '🕯️', gel: '🧴',
  creme: '🧴', balm: '🧴', oleo: '🫗', shampoo: '🧴', perfume: '🌿',
  pente: '🪮', escova: '🪮', kit: '🎁', caixa: '📦'
};

export function icone(chave?: string | null, padrao = '📦') {
  if (!chave) return padrao;
  return ICONES[chave] ?? (/\p{Extended_Pictographic}/u.test(chave) ? chave : padrao);
}

export const ICONES_DISPONIVEIS = Object.keys(ICONES);

export const CATEGORIAS_SERVICO = [
  { valor: 'CABELO',  rotulo: 'Cabelo',   emoji: '💈', cor: 'text-amber-300 bg-amber-500/10 border-amber-500/30' },
  { valor: 'BARBA',   rotulo: 'Barba',    emoji: '🧔', cor: 'text-orange-300 bg-orange-500/10 border-orange-500/30' },
  { valor: 'COMBO',   rotulo: 'Combo',    emoji: '⭐', cor: 'text-yellow-200 bg-yellow-500/10 border-yellow-500/30' },
  { valor: 'QUIMICA', rotulo: 'Química',  emoji: '🖌️', cor: 'text-violet-300 bg-violet-500/10 border-violet-500/30' },
  { valor: 'EXTRA',   rotulo: 'Extras',   emoji: '✨', cor: 'text-sky-300 bg-sky-500/10 border-sky-500/30' }
] as const;

export const CATEGORIAS_PRODUTO = [
  { valor: 'BEBIDA',    rotulo: 'Bebidas',     emoji: '🥤' },
  { valor: 'POMADA',    rotulo: 'Pomadas',     emoji: '🫙' },
  { valor: 'CREME',     rotulo: 'Cremes',      emoji: '🧴' },
  { valor: 'SHAMPOO',   rotulo: 'Shampoos',    emoji: '🧼' },
  { valor: 'PERFUME',   rotulo: 'Perfumes',    emoji: '🌿' },
  { valor: 'ACESSORIO', rotulo: 'Acessórios',  emoji: '🪮' },
  { valor: 'OUTROS',    rotulo: 'Outros',      emoji: '📦' }
] as const;

export const STATUS_AGENDAMENTO = {
  CONFIRMADO:     { rotulo: 'Confirmado',      emoji: '📅', classe: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  EM_ATENDIMENTO: { rotulo: 'Em atendimento',  emoji: '💈', classe: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  CONCLUIDO:      { rotulo: 'Concluído',       emoji: '✅', classe: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  CANCELADO:      { rotulo: 'Cancelado',       emoji: '✖️', classe: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30' },
  FALTOU:         { rotulo: 'Não compareceu',  emoji: '🚫', classe: 'bg-rose-500/15 text-rose-300 border-rose-500/30' }
} as const;

export const PAGAMENTOS = [
  { valor: 'PIX',         rotulo: 'PIX',              emoji: '⚡' },
  { valor: 'DINHEIRO',    rotulo: 'Dinheiro',         emoji: '💵' },
  { valor: 'CREDITO',     rotulo: 'Crédito',          emoji: '💳' },
  { valor: 'DEBITO',      rotulo: 'Débito',           emoji: '🏧' },
  { valor: 'NA_RETIRADA', rotulo: 'Pagar na retirada', emoji: '🏪' }
] as const;
