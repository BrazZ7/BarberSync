export type Papel = 'ADMIN' | 'BARBEIRO' | 'CLIENTE';

export interface Usuario {
  id: number;
  nome: string;
  email: string | null;
  telefone: string;
  papel: Papel;
  pontos: number;
  barbeiro_id: number | null;
}

export interface BarbeiroResumo {
  id: number;
  nome: string;
  apelido?: string | null;
  cor: string;
  foto?: string | null;
  preco?: number;
  duracao_min?: number;
}

export interface Servico {
  id: number;
  nome: string;
  descricao: string | null;
  categoria: 'CABELO' | 'BARBA' | 'COMBO' | 'QUIMICA' | 'EXTRA';
  duracao_min: number;
  preco: number;
  icone: string;
  destaque: boolean;
  ordem: number;
  ativo: boolean;
  barbeiros: BarbeiroResumo[];
}

export interface Produto {
  id: number;
  nome: string;
  descricao: string | null;
  categoria: 'BEBIDA' | 'POMADA' | 'CREME' | 'SHAMPOO' | 'PERFUME' | 'ACESSORIO' | 'OUTROS';
  marca: string | null;
  sku: string | null;
  preco: number;
  custo: number;
  estoque: number;
  estoque_min: number;
  icone: string;
  cortesia: boolean;
  cortesia_preco: number;
  vendavel: boolean;
  ativo: boolean;
  esgotado: boolean;
  estoque_baixo: boolean;
  movimentos?: MovimentoEstoque[];
}

export interface MovimentoEstoque {
  id: number;
  delta: number;
  motivo: string;
  referencia: string | null;
  criado_em: string;
}

export interface DiaExpediente {
  id?: number;
  dia_semana: number;
  abre: string;
  fecha: string;
  pausa_inicio: string | null;
  pausa_fim: string | null;
  aberto: boolean;
  dia_nome?: string;
}

export interface Barbeiro {
  id: number;
  user_id: number | null;
  nome: string;
  apelido: string | null;
  bio: string | null;
  foto: string | null;
  cor: string;
  comissao_pct: number;
  ativo: boolean;
  servicos: Array<{
    id: number; nome: string; categoria: string; icone: string;
    preco: number; duracao_min: number;
    preco_personalizado: number | null; duracao_personalizada: number | null;
  }>;
  expediente: DiaExpediente[];
}

export type StatusAgendamento = 'CONFIRMADO' | 'EM_ATENDIMENTO' | 'CONCLUIDO' | 'CANCELADO' | 'FALTOU';

export interface Cortesia {
  id: number;
  produto_id: number;
  quantidade: number;
  preco: number;
  entregue: boolean;
  nome: string;
  icone: string;
  categoria: string;
}

export interface Agendamento {
  id: number;
  cliente_id: number | null;
  cliente_nome: string;
  cliente_tel: string | null;
  barbeiro_id: number;
  servico_id: number;
  inicio: string;
  fim: string;
  status: StatusAgendamento;
  preco: number;
  observacoes: string | null;
  origem: 'CLIENTE' | 'BALCAO';
  criado_em: string;
  servico: { id: number; nome: string; categoria: string; icone: string; duracao_min: number };
  barbeiro: BarbeiroResumo;
  cortesias: Cortesia[];
  avaliacao: { nota: number; comentario: string | null } | null;
  total: number;
  total_cortesias: number;
  futuro?: boolean;
  pode_cancelar?: boolean;
  pode_avaliar?: boolean;
}

export interface OpcaoHorario {
  barbeiro: BarbeiroResumo;
  preco: number;
  duracao_min: number;
  horarios: string[];
}

export interface Pedido {
  id: number;
  cliente_id: number | null;
  cliente_nome: string | null;
  barbeiro_id: number | null;
  agendamento_id: number | null;
  total: number;
  pagamento: string;
  status: 'AGUARDANDO' | 'PAGO' | 'ENTREGUE' | 'CANCELADO';
  canal: 'LOJA' | 'BALCAO';
  criado_em: string;
  itens: Array<{ id: number; produto_id: number; nome: string; quantidade: number; preco_unit: number }>;
  barbeiro: BarbeiroResumo | null;
}

export interface Config {
  nome: string;
  logo: string;
  slogan: string;
  endereco: string;
  telefone: string;
  instagram: string;
  intervalo_slot_min: number;
  antecedencia_min_horas: number;
  antecedencia_max_dias: number;
  cancelamento_horas: number;
  intervalo_entre_cortes_min: number;
  cortesia_gratis_limite: number;
  pontos_por_real: number;
  moeda: string;
  expediente: DiaExpediente[];
}

export interface Resumo {
  periodo: { de: string; ate: string };
  hoje: {
    data: string;
    agendamentos: Array<Agendamento & { servico_nome: string; servico_icone: string; barbeiro_nome: string; barbeiro_cor: string }>;
    total: number; concluidos: number; receita: number;
  };
  receita: {
    servicos: number; produtos: number; balcao: number; total: number;
    atendimentos: number; pedidos: number; ticket_medio: number;
  };
  por_status: Array<{ status: StatusAgendamento; qtd: number }>;
  top_servicos: Array<{ nome: string; icone: string; qtd: number; total: number }>;
  top_produtos: Array<{ nome: string; qtd: number; total: number }>;
  por_barbeiro: Array<{ id: number; nome: string; cor: string; comissao_pct: number; atendimentos: number; receita: number; comissao: number }>;
  estoque_baixo: Array<{ id: number; nome: string; categoria: string; icone: string; estoque: number; estoque_min: number }>;
  faturamento_diario: Array<{ dia: string; total: number }>;
  avaliacoes: { media: number | null; qtd: number };
  novos_clientes: number;
}

export interface ClienteResumo {
  id: number; nome: string; telefone: string; email: string | null;
  pontos: number; observacoes: string | null; criado_em: string;
  visitas: number; gasto: number; ultima_visita: string | null;
}
