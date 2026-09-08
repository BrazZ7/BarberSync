import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { api, gravarToken, lerToken } from './api';
import type { Usuario } from './tipos';

interface Contexto {
  usuario: Usuario | null;
  carregando: boolean;
  ehGestao: boolean;
  entrar: (identificador: string, senha: string) => Promise<Usuario>;
  cadastrar: (dados: { nome: string; telefone: string; email?: string; senha: string }) => Promise<Usuario>;
  sair: () => void;
  atualizar: (u: Usuario) => void;
  recarregar: () => Promise<void>;
}

const AuthContext = createContext<Contexto | null>(null);

export function ProvedorAuth({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(true);

  const recarregar = useCallback(async () => {
    if (!lerToken()) { setUsuario(null); setCarregando(false); return; }
    try {
      const r = await api.get<{ usuario: Usuario }>('/auth/eu');
      setUsuario(r.usuario);
    } catch {
      gravarToken(null);
      setUsuario(null);
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => { void recarregar(); }, [recarregar]);

  const entrar = useCallback(async (identificador: string, senha: string) => {
    const r = await api.post<{ token: string; usuario: Usuario }>('/auth/entrar', { identificador, senha });
    gravarToken(r.token);
    setUsuario(r.usuario);
    return r.usuario;
  }, []);

  const cadastrar = useCallback(async (dados: { nome: string; telefone: string; email?: string; senha: string }) => {
    const r = await api.post<{ token: string; usuario: Usuario }>('/auth/cadastrar', dados);
    gravarToken(r.token);
    setUsuario(r.usuario);
    return r.usuario;
  }, []);

  const sair = useCallback(() => {
    gravarToken(null);
    setUsuario(null);
  }, []);

  const valor = useMemo<Contexto>(() => ({
    usuario,
    carregando,
    ehGestao: !!usuario && usuario.papel !== 'CLIENTE',
    entrar,
    cadastrar,
    sair,
    atualizar: setUsuario,
    recarregar
  }), [usuario, carregando, entrar, cadastrar, sair, recarregar]);

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth precisa estar dentro de <ProvedorAuth>.');
  return ctx;
}
