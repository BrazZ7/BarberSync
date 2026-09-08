import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/useConfig';
import { Avatar, Botao, cx } from './ui';

const MENU = [
  { para: '/gestao',           rotulo: 'Painel',     emoji: '📊', fim: true },
  { para: '/gestao/agenda',    rotulo: 'Agenda',     emoji: '📅' },
  { para: '/gestao/servicos',  rotulo: 'Serviços',   emoji: '✂️' },
  { para: '/gestao/produtos',  rotulo: 'Produtos',   emoji: '🧴' },
  { para: '/gestao/vendas',    rotulo: 'Vendas',     emoji: '💰' },
  { para: '/gestao/barbeiros', rotulo: 'Barbeiros',  emoji: '💈' },
  { para: '/gestao/clientes',  rotulo: 'Clientes',   emoji: '👥' },
  { para: '/gestao/config',    rotulo: 'Ajustes',    emoji: '⚙️', somenteAdmin: true }
];

export function LayoutGestao() {
  const { usuario, sair } = useAuth();
  const config = useConfig();
  const [menuAberto, setMenuAberto] = useState(false);

  const itens = MENU.filter((m) => !m.somenteAdmin || usuario?.papel === 'ADMIN');

  const links = (
    <nav className="flex flex-col gap-1">
      {itens.map((item) => (
        <NavLink
          key={item.para}
          to={item.para}
          end={item.fim}
          onClick={() => setMenuAberto(false)}
          className={({ isActive }) => cx(
            'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors',
            isActive
              ? 'bg-ouro-500/15 font-medium text-ouro-400 ring-1 ring-inset ring-ouro-500/30'
              : 'text-zinc-400 hover:bg-carvao-800 hover:text-zinc-100'
          )}
        >
          <span className="text-lg leading-none" aria-hidden>{item.emoji}</span>
          {item.rotulo}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-carvao-900 lg:flex">
      {/* Coluna lateral fixa no desktop */}
      <aside className="hidden w-60 shrink-0 border-r border-carvao-800 bg-carvao-950 lg:flex lg:flex-col">
        <div className="faixa-barbeiro h-1.5" aria-hidden />
        <div className="px-4 py-5">
          <Link to="/gestao" className="flex items-center gap-2.5">
            <span className="text-2xl" aria-hidden>💈</span>
            <span className="leading-tight">
              <span className="block text-sm font-bold text-zinc-50">{config?.nome ?? 'BarberSync'}</span>
              <span className="block text-[11px] uppercase tracking-widest text-ouro-500">Gestão</span>
            </span>
          </Link>
        </div>
        <div className="flex-1 px-3">{links}</div>
        <div className="border-t border-carvao-800 p-3">
          <Link
            to="/"
            className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-400 transition-colors hover:bg-carvao-800 hover:text-zinc-100"
          >
            <span aria-hidden>🛍️</span> Ver como cliente
          </Link>
          <div className="flex items-center gap-2.5 rounded-xl bg-carvao-850 px-3 py-2.5">
            <Avatar nome={usuario?.nome ?? '?'} cor="#d4a537" tamanho="sm" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-xs font-medium text-zinc-200">{usuario?.nome}</span>
              <span className="block text-[11px] text-zinc-500">
                {usuario?.papel === 'ADMIN' ? 'Administrador' : 'Barbeiro'}
              </span>
            </span>
            <button onClick={sair} aria-label="Sair" title="Sair"
              className="rounded-lg px-2 py-1 text-zinc-500 transition-colors hover:bg-carvao-700 hover:text-rose-400">
              ⏻
            </button>
          </div>
        </div>
      </aside>

      {/* Cabecalho movel */}
      <header className="sticky top-0 z-40 border-b border-carvao-800 bg-carvao-900/95 backdrop-blur lg:hidden">
        <div className="faixa-barbeiro h-1" aria-hidden />
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/gestao" className="flex items-center gap-2">
            <span className="text-xl" aria-hidden>💈</span>
            <span className="text-sm font-bold text-zinc-50">
              {config?.nome ?? 'BarberSync'} <span className="text-ouro-500">Gestão</span>
            </span>
          </Link>
          <Botao variante="contorno" tamanho="sm" onClick={() => setMenuAberto((v) => !v)}>
            {menuAberto ? '✕' : '☰'} Menu
          </Botao>
        </div>
        {menuAberto && (
          <div className="surgir border-t border-carvao-800 px-3 py-3">
            {links}
            <div className="mt-3 flex gap-2 border-t border-carvao-800 pt-3">
              <Link to="/" className="flex-1 rounded-xl border border-carvao-700 px-3 py-2 text-center text-sm text-zinc-300">
                Ver como cliente
              </Link>
              <Botao variante="contorno" onClick={sair}>Sair</Botao>
            </div>
          </div>
        )}
      </header>

      <main className="min-w-0 flex-1 px-4 py-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  );
}
