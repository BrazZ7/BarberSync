import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { LayoutCliente } from './componentes/LayoutCliente';
import { LayoutGestao } from './componentes/LayoutGestao';
import { Carregando } from './componentes/ui';
import { useAuth } from './lib/auth';

import { Home } from './paginas/cliente/Home';
import { Agendar } from './paginas/cliente/Agendar';
import { Loja } from './paginas/cliente/Loja';
import { MeusAgendamentos } from './paginas/cliente/MeusAgendamentos';
import { Perfil } from './paginas/cliente/Perfil';
import { Entrar } from './paginas/cliente/Entrar';

import { Painel } from './paginas/gestao/Painel';
import { Agenda } from './paginas/gestao/Agenda';
import { Servicos } from './paginas/gestao/Servicos';
import { Produtos } from './paginas/gestao/Produtos';
import { Vendas } from './paginas/gestao/Vendas';
import { Barbeiros } from './paginas/gestao/Barbeiros';
import { Clientes } from './paginas/gestao/Clientes';
import { Ajustes } from './paginas/gestao/Ajustes';

/** Protege rotas: manda para o login guardando de onde a pessoa veio. */
function Protegida({ children, gestao }: { children: ReactNode; gestao?: boolean }) {
  const { usuario, carregando, ehGestao } = useAuth();
  const local = useLocation();

  if (carregando) return <Carregando />;
  if (!usuario) return <Navigate to="/entrar" replace state={{ de: local.pathname }} />;
  if (gestao && !ehGestao) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route element={<LayoutCliente />}>
        <Route index element={<Home />} />
        <Route path="agendar" element={<Agendar />} />
        <Route path="loja" element={<Loja />} />
        <Route path="entrar" element={<Entrar />} />
        <Route path="meus-agendamentos" element={<Protegida><MeusAgendamentos /></Protegida>} />
        <Route path="perfil" element={<Protegida><Perfil /></Protegida>} />
      </Route>

      <Route path="/gestao" element={<Protegida gestao><LayoutGestao /></Protegida>}>
        <Route index element={<Painel />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="servicos" element={<Servicos />} />
        <Route path="produtos" element={<Produtos />} />
        <Route path="vendas" element={<Vendas />} />
        <Route path="barbeiros" element={<Barbeiros />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="config" element={<Ajustes />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
