import { useEffect, useRef } from 'react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function cx(...partes: Array<string | false | null | undefined>) {
  return partes.filter(Boolean).join(' ');
}

// ------------------------------------------------------------------- botoes

type Variante = 'ouro' | 'escuro' | 'contorno' | 'fantasma' | 'perigo' | 'sucesso';

const VARIANTES: Record<Variante, string> = {
  ouro: 'bg-ouro-500 text-carvao-950 hover:bg-ouro-400 focus-visible:outline-ouro-400 font-semibold',
  escuro: 'bg-carvao-700 text-zinc-100 hover:bg-carvao-600 focus-visible:outline-carvao-600',
  contorno: 'border border-carvao-600 text-zinc-200 hover:bg-carvao-800 focus-visible:outline-carvao-600',
  fantasma: 'text-zinc-300 hover:bg-carvao-800 hover:text-zinc-100 focus-visible:outline-carvao-600',
  perigo: 'bg-rose-600 text-white hover:bg-rose-500 focus-visible:outline-rose-400',
  sucesso: 'bg-emerald-600 text-white hover:bg-emerald-500 focus-visible:outline-emerald-400'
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
    <span className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-zinc-400">
      {children}{obrigatorio && <span className="ml-0.5 text-ouro-500">*</span>}
    </span>
  );
}

const BASE_CAMPO =
  'w-full rounded-xl border border-carvao-700 bg-carvao-850 px-3.5 py-2.5 text-sm text-zinc-100 ' +
  'placeholder:text-zinc-600 focus:border-ouro-500 focus:outline-none disabled:opacity-50';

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
      className="flex w-full items-center justify-between gap-4 rounded-xl border border-carvao-700 bg-carvao-850 px-3.5 py-3 text-left transition-colors hover:border-carvao-600"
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

export function Cartao({ children, className, aoClicar }: { children: ReactNode; className?: string; aoClicar?: () => void }) {
  if (aoClicar) {
    return (
      <button
        type="button"
        onClick={aoClicar}
        className={cx(
          'w-full rounded-2xl border border-carvao-700 bg-carvao-850 text-left transition-colors',
          'hover:border-ouro-500/50 hover:bg-carvao-800',
          className
        )}
      >
        {children}
      </button>
    );
  }
  return <div className={cx('rounded-2xl border border-carvao-700 bg-carvao-850', className)}>{children}</div>;
}

export function Etiqueta({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium', className)}>
      {children}
    </span>
  );
}

export function Titulo({ children, acao, descricao }: { children: ReactNode; acao?: ReactNode; descricao?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-50">{children}</h1>
        {descricao && <p className="mt-1 text-sm text-zinc-400">{descricao}</p>}
      </div>
      {acao}
    </div>
  );
}

export function Vazio({ emoji = '🫙', titulo, descricao, acao }: {
  emoji?: string; titulo: string; descricao?: string; acao?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-carvao-700 px-6 py-14 text-center">
      <span className="mb-3 text-4xl" aria-hidden>{emoji}</span>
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
          'surgir rolagem-fina max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-carvao-700',
          'bg-carvao-900 shadow-2xl outline-none sm:rounded-2xl',
          largura
        )}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-carvao-800 bg-carvao-900/95 px-5 py-4 backdrop-blur">
          <h2 className="text-lg font-semibold text-zinc-50">{titulo}</h2>
          <button
            onClick={aoFechar}
            aria-label="Fechar"
            className="rounded-lg px-2 py-1 text-xl leading-none text-zinc-500 transition-colors hover:bg-carvao-800 hover:text-zinc-200"
          >
            ×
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
  const dim = { sm: 'h-8 w-8 text-sm', md: 'h-11 w-11 text-lg', lg: 'h-16 w-16 text-2xl' }[tamanho];
  const sigla = nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full border-2 font-semibold', dim)}
      style={{ borderColor: cor || '#3a414d', backgroundColor: `${cor || '#3a414d'}22`, color: cor || '#e4e4e7' }}
      aria-hidden
    >
      {foto || sigla}
    </span>
  );
}
