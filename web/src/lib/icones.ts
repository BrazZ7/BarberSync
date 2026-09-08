export { Icone, Poste, Marca, CHAVES_TRACO } from '../componentes/Icone';

/**
 * Vocabulário visual do sistema.
 *
 * Cada serviço e produto guarda no banco uma chave de traço (`icone`), e o
 * componente <Icone> resolve essa chave num desenho. Categorias e status
 * carregam a mesma chave para que a mesma coisa apareça igual em toda tela.
 */

export const CATEGORIAS_SERVICO = [
  { valor: 'CABELO',  rotulo: 'Cabelo',  traco: 'degrade', cor: 'text-amber-300 bg-amber-500/10 border-amber-500/30' },
  { valor: 'BARBA',   rotulo: 'Barba',   traco: 'barba',   cor: 'text-orange-300 bg-orange-500/10 border-orange-500/30' },
  { valor: 'COMBO',   rotulo: 'Combo',   traco: 'combo',   cor: 'text-yellow-200 bg-yellow-500/10 border-yellow-500/30' },
  { valor: 'QUIMICA', rotulo: 'Química', traco: 'pincel',  cor: 'text-violet-300 bg-violet-500/10 border-violet-500/30' },
  { valor: 'EXTRA',   rotulo: 'Extras',  traco: 'estrela', cor: 'text-sky-300 bg-sky-500/10 border-sky-500/30' }
] as const;

export const CATEGORIAS_PRODUTO = [
  { valor: 'BEBIDA',    rotulo: 'Bebidas',    traco: 'refri' },
  { valor: 'POMADA',    rotulo: 'Pomadas',    traco: 'pomada' },
  { valor: 'CREME',     rotulo: 'Cremes',     traco: 'creme' },
  { valor: 'SHAMPOO',   rotulo: 'Shampoos',   traco: 'shampoo' },
  { valor: 'PERFUME',   rotulo: 'Perfumes',   traco: 'perfume' },
  { valor: 'ACESSORIO', rotulo: 'Acessórios', traco: 'pente' },
  { valor: 'OUTROS',    rotulo: 'Outros',     traco: 'caixa' }
] as const;

/** O estado é lido por um ponto de cor, não por um pictograma. */
export const STATUS_AGENDAMENTO = {
  CONFIRMADO:     { rotulo: 'Confirmado',     ponto: 'bg-sky-400',     classe: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  EM_ATENDIMENTO: { rotulo: 'Em atendimento', ponto: 'bg-amber-400',   classe: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  CONCLUIDO:      { rotulo: 'Concluído',      ponto: 'bg-emerald-400', classe: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  CANCELADO:      { rotulo: 'Cancelado',      ponto: 'bg-zinc-500',    classe: 'bg-zinc-500/15 text-zinc-400 border-zinc-500/30' },
  FALTOU:         { rotulo: 'Não compareceu', ponto: 'bg-rose-400',    classe: 'bg-rose-500/15 text-rose-300 border-rose-500/30' }
} as const;

export const PAGAMENTOS = [
  { valor: 'PIX',         rotulo: 'PIX' },
  { valor: 'DINHEIRO',    rotulo: 'Dinheiro' },
  { valor: 'CREDITO',     rotulo: 'Crédito' },
  { valor: 'DEBITO',      rotulo: 'Débito' },
  { valor: 'NA_RETIRADA', rotulo: 'Pagar na retirada' }
] as const;

/** Traços oferecidos nos seletores de ícone das telas de cadastro. */
export const TRACOS_SERVICO = [
  'tesoura', 'degrade', 'navalha', 'maquina', 'crianca', 'raio', 'barba',
  'toalha', 'bigode', 'combo', 'sobrancelha', 'spray', 'pincel', 'gota', 'estrela'
];

export const TRACOS_PRODUTO = [
  'agua', 'cafe', 'refri', 'suco', 'energetico', 'cerveja', 'whisky', 'pomada',
  'cera', 'gel', 'creme', 'balm', 'oleo', 'shampoo', 'perfume', 'pente',
  'escova', 'kit', 'navalha', 'caixa'
];

export const TRACOS_BARBEIRO = ['poste', 'tesoura', 'navalha', 'pincel', 'toalha', 'raio', 'combo', 'barba'];
