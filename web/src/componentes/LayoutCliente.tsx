import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCarrinho } from '../lib/carrinho';
import { useConfig } from '../lib/useConfig';
import { Avatar, cx } from './ui';

const ABAS = [
  { para: '/',                  rotulo: 'Início',    emoji: '🏠' },
  { para: '/agendar',           rotulo: 'Agendar',   emoji: '📅' },
  { para: '/loja',              rotulo: 'Loja',      emoji: '🛍️' },
  { para: '/meus-agendamentos', rotulo: 'Meus',      emoji: '🗓️' },
  { para: '/perfil',            rotulo: 'Perfil',    emoji: '👤' }
];

export function LayoutCliente() {
  const { usuario, ehGestao } = useAuth();
  const { quantidadeTotal } = useCarrinho();
  const config = useConfig();
  const local = useLocation();

  return (
    <div className="flex min-h-screen flex-col bg-carvao-900">
      <div className="faixa-barbeiro h-1.5" aria-hidden />

      <header className="sticky top-0 z-40 border-b border-carvao-800 bg-carvao-900/90 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="text-2xl" aria-hidden>💈</span>
            <span className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-zinc-50">
                {config?.nome ?? 'BarberSync'}
              </span>
              <span className="hidden text-[11px] text-zinc-500 sm:block">{config?.slogan}</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            {ABAS.map((aba) => (
              <NavLink
                key={aba.para}
                to={aba.para}
                end={aba.para === '/'}
                className={({ isActive }) => cx(
                  'rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive ? 'bg-carvao-800 text-ouro-400' : 'text-zinc-400 hover:text-zinc-100'
                )}
              >
                {aba.rotulo}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/loja"
              aria-label={`Carrinho com ${quantidadeTotal} item(ns)`}
              className="relative rounded-xl border border-carvao-700 px-3 py-2 text-sm transition-colors hover:border-ouro-500/60"
            >
              🛒
              {quantidadeTotal > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ouro-500 px-1 text-[11px] font-bold text-carvao-950">
                  {quantidadeTotal}
                </span>
              )}
            </Link>

            {ehGestao && (
              <Link
                to="/gestao"
                className="hidden rounded-xl border border-ouro-500/40 bg-ouro-500/10 px-3 py-2 text-sm text-ouro-400 transition-colors hover:bg-ouro-500/20 sm:block"
              >
                Gestão
              </Link>
            )}

            {usuario ? (
              <Link to="/perfil" aria-label="Meu perfil">
                <Avatar nome={usuario.nome} cor="#d4a537" tamanho="sm" />
              </Link>
            ) : (
              <Link
                to="/entrar"
                state={{ de: local.pathname }}
                className="rounded-xl bg-ouro-500 px-4 py-2 text-sm font-semibold text-carvao-950 transition-colors hover:bg-ouro-400"
              >
                Entrar
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 md:pb-12">
        <Outlet />
      </main>

      <footer className="hidden border-t border-carvao-800 px-4 py-8 text-center text-xs text-zinc-600 md:block">
        <p className="font-medium text-zinc-500">{config?.nome}</p>
        <p className="mt-1">{config?.endereco} · {config?.telefone} · {config?.instagram}</p>
      </footer>

      {/* Barra inferior fixa: no celular, tudo a um toque. */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 border-t border-carvao-800 bg-carvao-900/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-5xl">
          {ABAS.map((aba) => (
            <NavLink
              key={aba.para}
              to={aba.para}
              end={aba.para === '/'}
              className={({ isActive }) => cx(
                'flex flex-1 flex-col items-center gap-0.5 py-2.5 text-[11px] transition-colors',
                isActive ? 'text-ouro-400' : 'text-zinc-500'
              )}
            >
              <span className="text-lg leading-none" aria-hidden>{aba.emoji}</span>
              {aba.rotulo}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
