import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useConfig } from '../lib/useConfig';
import { Avatar, Botao, cx } from './ui';
import { Icone, Marca } from './Icone';

const MENU = [
  { para: '/gestao',           rotulo: 'Painel',    traco: 'grafico',    fim: true },
  { para: '/gestao/agenda',    rotulo: 'Agenda',    traco: 'calendario' },
  { para: '/gestao/servicos',  rotulo: 'Serviços',  traco: 'tesoura' },
  { para: '/gestao/produtos',  rotulo: 'Produtos',  traco: 'creme' },
  { para: '/gestao/vendas',    rotulo: 'Vendas',    traco: 'moeda' },
  { para: '/gestao/barbeiros', rotulo: 'Barbeiros', traco: 'poste' },
  { para: '/gestao/clientes',  rotulo: 'Clientes',  traco: 'pessoas' },
  { para: '/gestao/config',    rotulo: 'Ajustes',   traco: 'ajuste',     somenteAdmin: true }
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
              ? 'vidro-latao font-medium text-ouro-400'
              : 'text-zinc-400 hover:bg-white/[.06] hover:text-zinc-100'
          )}
        >
          <Icone nome={item.traco} tam={18} />
          {item.rotulo}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen lg:flex">
      {/* Coluna lateral fixa no desktop */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/8 bg-white/[.03] backdrop-blur-2xl lg:flex">
        <div className="px-4 py-5">
          <Link to="/gestao"><Marca nome={config?.nome ?? 'BarberSync'} sufixo="Gestão" compacto /></Link>
        </div>
        <div className="flex-1 px-3">{links}</div>
        <div className="border-t border-white/8 p-3">
          <Link
            to="/"
            className="mb-2 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-zinc-400 transition-colors hover:bg-white/[.06] hover:text-zinc-100"
          >
            <Icone nome="sacola" tam={17} /> Ver como cliente
          </Link>
          <div className="vidro-leve flex items-center gap-2.5 rounded-xl px-3 py-2.5">
            <Avatar nome={usuario?.nome ?? '?'} cor="#d4a537" tamanho="sm" />
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-xs font-medium text-zinc-200">{usuario?.nome}</span>
              <span className="block text-[11px] text-zinc-500">
                {usuario?.papel === 'ADMIN' ? 'Administrador' : 'Barbeiro'}
              </span>
            </span>
            <button onClick={sair} aria-label="Sair" title="Sair"
              className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/10 hover:text-rose-400">
              <Icone nome="sair" tam={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Cabecalho movel */}
      <header className="vidro-fixo sticky top-0 z-40 lg:hidden">
        <div className="flex items-center justify-between px-4 py-3">
          <Link to="/gestao"><Marca nome={config?.nome ?? 'BarberSync'} sufixo="Gestão" compacto /></Link>
          <Botao variante="contorno" tamanho="sm" onClick={() => setMenuAberto((v) => !v)}>
            <Icone nome={menuAberto ? 'fecha' : 'menu'} tam={16} /> Menu
          </Botao>
        </div>
        {menuAberto && (
          <div className="surgir border-t border-white/8 px-3 py-3">
            {links}
            <div className="mt-3 flex gap-2 border-t border-white/8 pt-3">
              <Link to="/" className="flex-1 rounded-xl border border-white/12 px-3 py-2 text-center text-sm text-zinc-300">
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
