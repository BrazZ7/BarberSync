/**
 * Traços do BarberSync.
 *
 * Um alfabeto próprio: todos os desenhos partem do mesmo grid de 24 e da mesma
 * espessura de linha, então convivem lado a lado sem um puxar mais atenção que
 * o outro. As chaves são as mesmas que o servidor grava em `servicos.icone` e
 * `produtos.icone`, então trocar um desenho aqui não mexe no banco.
 */
const TRACOS: Record<string, string> = {
  // --- serviços ---
  tesoura:     'M20 4L9.7 16.3|M4 4l10.3 12.3|M9 18.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0|M20 18.5a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0',
  navalha:     'M3 21l5-5|M8 16L18.6 5.4a2 2 0 012.9 2.8L10.9 18.8z|M3 21h6',
  maquina:     'M5 3h11a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z|M3 18h15|M5 18v3M8 18v3M11 18v3M14 18v3',
  degrade:     'M5 20v-3|M10 20v-8|M15 20v-13|M20 20v-17',
  crianca:     'M14 6a2 2 0 11-4 0 2 2 0 014 0|M7 21v-5a5 5 0 0110 0v5|M9 12h6',
  raio:        'M13 2L4 14h7l-1 8 9-12h-7z',
  barba:       'M5 7c0 8 3 13 7 13s7-5 7-13|M5 7h14|M9 3v4M15 3v4',
  toalha:      'M12 22a6 6 0 006-6c0-4.2-6-11-6-11S6 11.8 6 16a6 6 0 006 6z|M12 18.5a2.6 2.6 0 002.6-2.6c0-1.9-2.6-4.4-2.6-4.4s-2.6 2.5-2.6 4.4A2.6 2.6 0 0012 18.5z',
  bigode:      'M3 11c2.5-3 5.5-1.5 9-1.5s6.5-1.5 9 1.5c-2 3-5.5 3.5-9 .5-3.5 3-7 2.5-9-.5',
  combo:       'M12 3l2.6 5.9 6.4.6-4.8 4.3 1.4 6.2L12 16.8 6.4 20l1.4-6.2L3 9.5l6.4-.6z',
  sobrancelha: 'M3 12s3.4-5.5 9-5.5 9 5.5 9 5.5-3.4 5.5-9 5.5S3 12 3 12z|M14.5 12a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0',
  spray:       'M9 8h6v13H9z|M10.5 8V5h3v3|M11 3h2|M17 5h2M17 8h2M17 11h2',
  pincel:      'M9.6 14.4L19 5a2.1 2.1 0 013 3l-9.4 9.4|M8 15c-2.5.6-3.6 2.6-4 6 3.4-.4 5.4-1.5 6-4',
  gota:        'M12 3s6.2 6.6 6.2 10.2A6.2 6.2 0 1112 3z',
  estrela:     'M11 3l1.5 4.9L17 9.5l-4.5 1.6L11 16 9.5 11.1 5 9.5l4.5-1.6z|M18 14l.8 2.2L21 17l-2.2.8L18 20l-.8-2.2L15 17l2.2-.8z',

  // --- produtos ---
  agua:        'M12 3s6.2 6.6 6.2 10.2A6.2 6.2 0 1112 3z',
  cafe:        'M4 8h12v6a4 4 0 01-4 4H8a4 4 0 01-4-4z|M16 9h2a2.5 2.5 0 010 5h-2|M7 3v2M10 3v2M13 3v2',
  refri:       'M8 3h8v16a2 2 0 01-2 2h-4a2 2 0 01-2-2z|M8 7h8',
  suco:        'M7 8h10v13H7z|M13.5 8L17 3|M16 2h3',
  energetico:  'M13 2L4 14h7l-1 8 9-12h-7z',
  cerveja:     'M5 6h11v14H5z|M16 9h3a2 2 0 012 2v3a2 2 0 01-2 2h-3|M8 3v3M11 3v3M14 3v3',
  whisky:      'M6 4h12l-1.5 16h-9z|M7 12h10',
  pomada:      'M6 9h12v11a1 1 0 01-1 1H7a1 1 0 01-1-1z|M5 6h14v3H5z|M9 3h6v3H9z',
  cera:        'M6 10h12v10a1 1 0 01-1 1H7a1 1 0 01-1-1z|M7 7h10v3H7z|M12 2v5',
  gel:         'M8 8h8v12a1 1 0 01-1 1H9a1 1 0 01-1-1z|M9.4 8L10 4h4l.6 4|M11 2h2',
  creme:       'M8 8h8v12a1 1 0 01-1 1H9a1 1 0 01-1-1z|M9.4 8L10 4h4l.6 4|M11 2h2',
  balm:        'M8 8h8v12a1 1 0 01-1 1H9a1 1 0 01-1-1z|M9.4 8L10 4h4l.6 4|M11 2h2',
  oleo:        'M9 10h6v10a1 1 0 01-1 1h-4a1 1 0 01-1-1z|M10.5 10V7h3v3|M11 3h2v4h-2z|M12 13v4',
  shampoo:     'M8 9h8v11a1 1 0 01-1 1H9a1 1 0 01-1-1z|M10 9V6h4v3|M12 3v3|M12 3h3',
  perfume:     'M8 11h8v9a1 1 0 01-1 1H9a1 1 0 01-1-1z|M10 11V8h4v3|M11 4h2v4h-2z|M15 5h2v2',
  pente:       'M3 8h18|M6 8v9M10 8v9M14 8v9M18 8v9',
  escova:      'M4 14h16v3a2 2 0 01-2 2H6a2 2 0 01-2-2z|M6 14V6a2 2 0 012-2h8a2 2 0 012 2v8|M8 19v2M12 19v2M16 19v2',
  kit:         'M4 10h16v10a1 1 0 01-1 1H5a1 1 0 01-1-1z|M3 7h18v3H3z|M12 7v14|M12 7S9.5 3 8 4.2 9.6 7 12 7zM12 7s2.5-4 4-2.8S14.4 7 12 7z',
  caixa:       'M4 8l8-4 8 4v9l-8 4-8-4z|M4 8l8 4 8-4|M12 12v9',

  // --- navegação e apoio ---
  casa:        'M4 11l8-7 8 7|M6.5 9.5V20h11V9.5',
  calendario:  'M4 6h16v15H4z|M4 10.5h16|M8.5 3v4M15.5 3v4',
  sacola:      'M5 8h14l-1.2 13H6.2z|M9 8V6a3 3 0 016 0v2',
  lista:       'M4 6h16M4 12h16M4 18h11',
  grafico:     'M4 4v16h16|M8 17v-5M12 17v-9M16 17v-4',
  moeda:       'M20 12a8 8 0 11-16 0 8 8 0 0116 0|M12 7v10|M14.6 9.4c0-1-1.2-1.7-2.6-1.7s-2.6.7-2.6 1.7 1.2 1.5 2.6 1.8 2.6.8 2.6 1.8-1.2 1.7-2.6 1.7-2.6-.7-2.6-1.7',
  pessoas:     'M12.5 8a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0|M2 21v-1.5A5.5 5.5 0 017.5 14h1A5.5 5.5 0 0114 19.5V21|M16 5.2a3.5 3.5 0 010 6.6|M17 14.2a5.5 5.5 0 015 5.5V21',
  ajuste:      'M4 7h9M17 7h3|M4 17h3M11 17h9|M15 4.6v4.8M9 14.6v4.8',
  carrinho:    'M3 4h2l2.3 11.2a2 2 0 002 1.6h7.6a2 2 0 002-1.6L21 7.5H6|M11 20.5a1.2 1.2 0 11-2.4 0 1.2 1.2 0 012.4 0|M19 20.5a1.2 1.2 0 11-2.4 0 1.2 1.2 0 012.4 0',
  poste:       'M9 3h6v18H9z|M9 8.5l6-4.5M9 14l6-4.5M9 19.5l6-4.5',
  usuario:     'M16 8a4 4 0 11-8 0 4 4 0 018 0|M4 21v-1a6 6 0 016-6h4a6 6 0 016 6v1',
  telefone:    'M6 3h3l2 5-2.2 1.4a12 12 0 005.8 5.8L16 13l5 2v3a2 2 0 01-2.2 2A16.5 16.5 0 014 6.2 2 2 0 016 4z',
  nota:        'M6 3h9l4 4v14H6z|M14 3v5h5|M9 12h7M9 16h5',
  relogio:     'M21 12a9 9 0 11-18 0 9 9 0 0118 0|M12 7v5.2l3.2 2',
  busca:       'M19 11a8 8 0 11-16 0 8 8 0 0116 0|M21 21l-4.4-4.4',
  alerta:      'M12 3.5l9 16.5H3z|M12 10v4.2M12 17.2h.01',
  bloqueio:    'M20 12a8 8 0 11-16 0 8 8 0 0116 0|M6.5 6.5l11 11',
  confere:     'M4 12.6l5.2 5.2L20 6.4',
  fecha:       'M6 6l12 12M18 6L6 18',
  mais:        'M12 5v14M5 12h14',
  menos:       'M5 12h14',
  esquerda:    'M15 4.5L7.5 12l7.5 7.5',
  direita:     'M9 4.5l7.5 7.5L9 19.5',
  cima:        'M12 19V5|M6 11l6-6 6 6',
  baixo:       'M12 5v14|M6 13l6 6 6-6',
  reiniciar:   'M20 12a8 8 0 11-2.3-5.6L20 9|M20 4v5h-5',
  menu:        'M4 7h16M4 12h16M4 17h16',
  sair:        'M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3|M10 8l-4 4 4 4|M6 12h10',
  vazio:       'M5 7h14v13H5z|M9 4h6v3H9z'
};

export const CHAVES_TRACO = Object.keys(TRACOS);

export function Icone({ nome, tam = 20, className, strokeWidth = 1.5, preenchido }: {
  nome?: string | null;
  tam?: number;
  className?: string;
  strokeWidth?: number;
  preenchido?: boolean;
}) {
  const desenho = (nome && TRACOS[nome]) || TRACOS.vazio;
  return (
    <svg
      viewBox="0 0 24 24" width={tam} height={tam} fill={preenchido ? 'currentColor' : 'none'} stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      className={className} aria-hidden="true" focusable="false"
    >
      {desenho.split('|').map((d, i) => <path key={i} d={d} />)}
    </svg>
  );
}

/** Poste de barbeiro girando — a marca da casa, em vidro. */
export function Poste({ className, vertical }: { className?: string; vertical?: boolean }) {
  return (
    <span className={`relative inline-block overflow-hidden rounded-full ${className ?? ''}`}>
      <span className={`poste absolute inset-0 ${vertical ? 'poste-v' : ''}`} />
      <span className="absolute inset-0 rounded-full ring-1 ring-inset ring-white/25" />
    </span>
  );
}

/** Assinatura da barbearia: o poste ao lado do nome. */
export function Marca({ nome, sufixo, compacto }: { nome: string; sufixo?: string; compacto?: boolean }) {
  return (
    <span className="flex items-center gap-3">
      <Poste vertical className={compacto ? 'h-7 w-2' : 'h-9 w-2.5'} />
      <span className="leading-none">
        <span className={`serifa block tracking-tight text-zinc-50 ${compacto ? 'text-base' : 'text-lg'}`}>{nome}</span>
        {sufixo && <span className="versal mt-1 block text-ouro-500">{sufixo}</span>}
      </span>
    </span>
  );
}
