import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useCarrinho } from '../lib/carrinho';
import { useConfig } from '../lib/useConfig';
import { Avatar, cx } from './ui';
import { Icone, Marca } from './Icone';

const ABAS = [
  { para: '/',                  rotulo: 'Início',  traco: 'casa' },
  { para: '/agendar',           rotulo: 'Agendar', traco: 'calendario' },
  { para: '/loja',              rotulo: 'Loja',    traco: 'sacola' },
  { para: '/meus-agendamentos', rotulo: 'Meus',    traco: 'lista' },
  { para: '/perfil',            rotulo: 'Perfil',  traco: 'usuario' }
];

export function LayoutCliente() {
  const { usuario, ehGestao } = useAuth();
  const { quantidadeTotal } = useCarrinho();
  const config = useConfig();
  const local = useLocation();

  // O avanço da leitura vira a faixa do poste no topo da tela.
  useEffect(() => {
    let pedido = 0;
    const medir = () => {
      pedido = 0;
      const alcance = document.documentElement.scrollHeight - window.innerHeight;
      const avanco = alcance > 0 ? Math.min(1, window.scrollY / alcance) : 0;
      document.documentElement.style.setProperty('--avanco', String(avanco));
    };
    const aoRolar = () => { if (!pedido) pedido = requestAnimationFrame(medir); };
    medir();
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', aoRolar);
    return () => {
      window.removeEventListener('scroll', aoRolar);
      window.removeEventListener('resize', aoRolar);
      if (pedido) cancelAnimationFrame(pedido);
    };
  }, [local.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-black/25">
      <div className="progresso" aria-hidden />

      <header className="vidro-fixo sticky top-0 z-40">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
          <Link to="/"><Marca nome={config?.nome ?? 'BarberSync'} /></Link>

          <nav className="hidden items-center gap-1 md:flex">
            {ABAS.map((aba) => (
              <NavLink
                key={aba.para}
                to={aba.para}
                end={aba.para === '/'}
                className={({ isActive }) => cx(
                  'rounded-lg px-3 py-2 text-sm transition-colors',
                  isActive ? 'bg-white/[.08] text-ouro-400' : 'text-zinc-400 hover:text-zinc-100'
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
              className="relative rounded-xl border border-white/12 bg-white/[.05] p-2.5 text-zinc-200 backdrop-blur-md transition-colors hover:border-ouro-500/60"
            >
              <Icone nome="carrinho" tam={18} />
              {quantidadeTotal > 0 && (
                <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ouro-500 px-1 text-[11px] font-bold text-carvao-950">
                  {quantidadeTotal}
                </span>
              )}
            </Link>

            {ehGestao && (
              <Link
                to="/gestao"
                className="vidro-latao hidden rounded-xl px-3.5 py-2 text-sm text-ouro-400 transition-transform hover:-translate-y-0.5 sm:block"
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
                className="lamina rounded-xl bg-gradient-to-b from-ouro-400 to-ouro-500 px-4 py-2 text-sm font-semibold text-carvao-950"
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

      <footer className="hidden border-t border-white/8 px-4 py-10 text-center text-xs text-zinc-600 md:block">
        <hr className="fio mx-auto mb-8 max-w-xs" />
        <p className="serifa text-base text-zinc-400">{config?.nome}</p>
        <p className="mt-1">{config?.endereco} · {config?.telefone} · {config?.instagram}</p>
      </footer>

      {/* Barra inferior fixa: no celular, tudo a um toque. */}
      <nav className="vidro-fixo fixed bottom-0 left-0 right-0 z-40 border-b-0 border-t border-white/8 pb-[env(safe-area-inset-bottom)] md:hidden">
        <div className="mx-auto flex max-w-5xl">
          {ABAS.map((aba) => (
            <NavLink
              key={aba.para}
              to={aba.para}
              end={aba.para === '/'}
              className={({ isActive }) => cx(
                'flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] transition-colors',
                isActive ? 'text-ouro-400' : 'text-zinc-500'
              )}
            >
              <Icone nome={aba.traco} tam={19} />
              {aba.rotulo}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
