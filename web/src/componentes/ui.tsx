import { useEffect, useRef } from 'react';
import { Icone } from './Icone';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function cx(...partes: Array<string | false | null | undefined>) {
  return partes.filter(Boolean).join(' ');
}

// ------------------------------------------------------------------- botoes

type Variante = 'ouro' | 'escuro' | 'contorno' | 'fantasma' | 'perigo' | 'sucesso';

const VARIANTES: Record<Variante, string> = {
  ouro: 'lamina bg-gradient-to-b from-ouro-400 to-ouro-500 text-carvao-950 font-semibold shadow-[0_10px_28px_-12px_rgba(201,162,74,.85)]',
  escuro: 'border border-white/12 bg-white/[.07] text-zinc-100 backdrop-blur-md hover:bg-white/[.12]',
  contorno: 'border border-white/12 text-zinc-200 backdrop-blur-md hover:border-white/25 hover:bg-white/[.07]',
  fantasma: 'text-zinc-400 hover:bg-white/[.06] hover:text-zinc-100',
  perigo: 'border border-rose-400/30 bg-rose-500/85 text-white hover:bg-rose-500',
  sucesso: 'border border-emerald-400/30 bg-emerald-600/85 text-white hover:bg-emerald-600'
};

const TAMANHOS = {
  sm: 'px-3 py-1.5 text-xs gap-1.5',
  md: 'px-4 py-2.5 text-sm gap-2',
  lg: 'px-6 py-3.5 text-base gap-2.5'
};

interface BotaoProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamanho?: keyof typeof TAMANHOS;
  carregando?: boolean;
  blocos?: boolean;
}

export function Botao({
  variante = 'escuro', tamanho = 'md', carregando, blocos, className, children, disabled, ...props
}: BotaoProps) {
  return (
    <button
      {...props}
      disabled={disabled || carregando}
      className={cx(
        'inline-flex items-center justify-center rounded-xl transition-colors select-none',
        'focus-visible:outline-2 focus-visible:outline-offset-2',
        'disabled:opacity-45 disabled:cursor-not-allowed',
        VARIANTES[variante], TAMANHOS[tamanho], blocos && 'w-full', className
      )}
    >
      {carregando && (
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />
      )}
      {children}
    </button>
  );
}

// ------------------------------------------------------------------- campos

function Rotulo({ children, obrigatorio }: { children: ReactNode; obrigatorio?: boolean }) {
  return (
    <span className="versal mb-1.5 block text-zinc-400">
      {children}{obrigatorio && <span className="ml-0.5 text-ouro-500">*</span>}
    </span>
  );
}

const BASE_CAMPO =
  'w-full rounded-xl border border-white/10 bg-white/[.04] px-3.5 py-2.5 text-sm text-zinc-100 backdrop-blur-md ' +
  'transition-colors placeholder:text-zinc-500 focus:border-ouro-500/70 focus:bg-white/[.07] focus:outline-none disabled:opacity-50';

interface CampoProps extends InputHTMLAttributes<HTMLInputElement> {
  rotulo?: string;
  dica?: string;
  erro?: string;
  prefixo?: string;
}

export function Campo({ rotulo, dica, erro, prefixo, className, required, ...props }: CampoProps) {
  return (
    <label className="block">
      {rotulo && <Rotulo obrigatorio={required}>{rotulo}</Rotulo>}
      <div className="relative">
        {prefixo && (
          <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm text-zinc-500">{prefixo}</span>
        )}
        <input
          {...props}
          required={required}
          className={cx(BASE_CAMPO, prefixo && 'pl-11', erro && 'border-rose-500', className)}
        />
      </div>
      {erro ? <span className="mt-1 block text-xs text-rose-400">{erro}</span>
        : dica ? <span className="mt-1 block text-xs text-zinc-500">{dica}</span> : null}
    </label>
  );
}

interface AreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  rotulo?: string; dica?: string;
}

export function Area({ rotulo, dica, className, required, ...props }: AreaProps) {
  return (
    <label className="block">
      {rotulo && <Rotulo obrigatorio={required}>{rotulo}</Rotulo>}
      <textarea {...props} required={required} className={cx(BASE_CAMPO, 'min-h-24 resize-y', className)} />
      {dica && <span className="mt-1 block text-xs text-zinc-500">{dica}</span>}
    </label>
  );
}

interface SelecaoProps extends SelectHTMLAttributes<HTMLSelectElement> {
  rotulo?: string; dica?: string;
}

export function Selecao({ rotulo, dica, className, children, required, ...props }: SelecaoProps) {
  return (
    <label className="block">
      {rotulo && <Rotulo obrigatorio={required}>{rotulo}</Rotulo>}
      <select
        {...props}
        required={required}
        className={cx(BASE_CAMPO, 'appearance-none pr-9', className)}
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%2371717a' stroke-width='2'%3E%3Cpath d='M4 6l4 4 4-4'/%3E%3C/svg%3E\")",
          backgroundRepeat: 'no-repeat',
          backgroundPosition: 'right 10px center',
          backgroundSize: '16px'
        }}
      >
        {children}
      </select>
      {dica && <span className="mt-1 block text-xs text-zinc-500">{dica}</span>}
    </label>
  );
}

export function Alternar({ ativo, aoMudar, rotulo, descricao }: {
  ativo: boolean; aoMudar: (v: boolean) => void; rotulo: string; descricao?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      onClick={() => aoMudar(!ativo)}
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-white/10 bg-white/[.04] px-3.5 py-3 text-left backdrop-blur-md transition-colors hover:border-white/20"
    >
      <span className="min-w-0">
        <span className="block text-sm text-zinc-100">{rotulo}</span>
        {descricao && <span className="block text-xs text-zinc-500">{descricao}</span>}
      </span>
      <span className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors', ativo ? 'bg-ouro-500' : 'bg-carvao-600')}>
        <span className={cx('absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all', ativo ? 'left-[22px]' : 'left-0.5')} />
      </span>
    </button>
  );
}

// ------------------------------------------------------------------- blocos

export function Cartao({ children, className, aoClicar, destaque }: {
  children: ReactNode; className?: string; aoClicar?: () => void; destaque?: boolean;
}) {
  const base = cx('rounded-2xl', destaque ? 'vidro-latao' : 'vidro');
  if (aoClicar) {
    return (
      <button type="button" onClick={aoClicar} className={cx(base, 'vidro-toque w-full text-left', className)}>
        {children}
      </button>
    );
  }
  return <div className={cx(base, className)}>{children}</div>;
}

export function Etiqueta({ children, className, title }: { children: ReactNode; className?: string; title?: string }) {
  return (
    <span title={title}
      className={cx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium', className)}>
      {children}
    </span>
  );
}

export function Titulo({ children, acao, descricao }: { children: ReactNode; acao?: ReactNode; descricao?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="serifa text-4xl leading-none tracking-tight text-zinc-50">{children}</h1>
        {descricao && <p className="mt-1 text-sm text-zinc-400">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}

export function Vazio({ traco = 'vazio', titulo, descricao, acao }: {
  traco?: string; titulo: string; descricao?: string; acao?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-14 text-center">
      <span className="vidro-leve mb-4 flex h-14 w-14 items-center justify-center rounded-2xl text-aco-400">
        <Icone nome={traco} tam={26} />
      </span>
      <p className="font-medium text-zinc-200">{titulo}</p>
      {descricao && <p className="mt-1 max-w-sm text-sm text-zinc-500">{descricao}</p>}
      {acao && <div className="mt-5">{acao}</div>}
    </div>
  );
}

export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-zinc-500">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-ouro-500 border-t-transparent" aria-hidden />
      {texto}
    </div>
  );
}

export function Aviso({ tipo = 'erro', children }: { tipo?: 'erro' | 'sucesso' | 'info'; children: ReactNode }) {
  if (!children) return null;
  const estilos = {
    erro: 'border-rose-500/40 bg-rose-500/10 text-rose-200',
    sucesso: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200',
    info: 'border-sky-500/40 bg-sky-500/10 text-sky-200'
  }[tipo];
  return (
    <div role={tipo === 'erro' ? 'alert' : 'status'} className={cx('rounded-xl border px-3.5 py-2.5 text-sm', estilos)}>
      {children}
    </div>
  );
}

// -------------------------------------------------------------------- modal

export function Modal({ aberto, aoFechar, titulo, children, largura = 'max-w-lg' }: {
  aberto: boolean; aoFechar: () => void; titulo: string; children: ReactNode; largura?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') aoFechar(); };
    document.addEventListener('keydown', esc);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.focus();
    return () => {
      document.removeEventListener('keydown', esc);
      document.body.style.overflow = anterior;
    };
  }, [aberto, aoFechar]);

  if (!aberto) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 sm:items-center sm:p-4"
      onMouseDown={(e) => { if (e.target === e.currentTarget) aoFechar(); }}
    >
      <div
        ref={ref}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={cx(
          'surgir rolagem-fina max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/12',
          'bg-[#0d1014]/85 shadow-2xl outline-none backdrop-blur-2xl sm:rounded-2xl',
          largura
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/8 bg-[#0d1014]/80 px-5 py-4 backdrop-blur-xl">
          <h2 className="serifa text-xl text-zinc-50">{titulo}</h2>
          <button
            onClick={aoFechar}
            aria-label="Fechar"
            className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/10 hover:text-zinc-200"
          >
            <Icone nome="fecha" tam={17} />
          </button>
        </div>
        <div className="px-5 py-5">{children}</div>
      </div>
    </div>
  );
}

export function Avatar({ nome, foto, cor, tamanho = 'md' }: {
  nome: string; foto?: string | null; cor?: string; tamanho?: 'sm' | 'md' | 'lg';
}) {
  const dim = { sm: 'h-8 w-8', md: 'h-11 w-11', lg: 'h-16 w-16' }[tamanho];
  const tam = { sm: 15, md: 20, lg: 28 }[tamanho];
  const sigla = nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
  return (
    <span
      className={cx('relative inline-flex shrink-0 items-center justify-center rounded-full backdrop-blur-md', dim)}
      style={{
        border: `1px solid ${cor || '#39414d'}66`,
        background: `radial-gradient(120% 120% at 30% 0%, ${cor || '#39414d'}2e, rgba(255,255,255,.03))`,
        boxShadow: `inset 0 1px 0 ${cor || '#39414d'}55`,
        color: cor || '#d3dae4'
      }}
      aria-hidden
    >
      {foto ? <Icone nome={foto} tam={tam} /> : <span className="text-xs font-semibold tracking-wide">{sigla}</span>}
    </span>
  );
}
