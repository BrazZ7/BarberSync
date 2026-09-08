import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useConfig } from '../../lib/useConfig';
import { telefoneBR } from '../../lib/formato';
import { Avatar, Aviso, Botao, Campo, Cartao } from '../../componentes/ui';
import { Icone } from '../../componentes/Icone';
import type { Usuario } from '../../lib/tipos';

export function Perfil() {
  const { usuario, atualizar, sair, ehGestao } = useAuth();
  const config = useConfig();

  const [form, setForm] = useState({
    nome: usuario?.nome ?? '',
    email: usuario?.email ?? '',
    telefone: usuario?.telefone ?? '',
    senha: ''
  });
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [salvando, setSalvando] = useState(false);

  if (!usuario) return null;

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setOk(''); setSalvando(true);
    try {
      const r = await api.put<{ usuario: Usuario }>('/auth/eu', {
        nome: form.nome,
        email: form.email || null,
        telefone: form.telefone,
        senha: form.senha || undefined
      });
      atualizar(r.usuario);
      setForm({ ...form, senha: '' });
      setOk('Dados atualizados com sucesso.');
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-6 flex items-center gap-4">
        <Avatar nome={usuario.nome} cor="#d4a537" tamanho="lg" />
        <div>
          <h1 className="text-2xl font-bold text-zinc-50">{usuario.nome}</h1>
          <p className="text-sm text-zinc-400">{telefoneBR(usuario.telefone)}</p>
        </div>
      </div>

      {usuario.papel === 'CLIENTE' && (
        <Cartao className="mb-6 border-ouro-500/40 bg-ouro-500/[0.07] p-5 text-center">
          <p className="text-[11px] uppercase tracking-wide text-ouro-500">Programa de fidelidade</p>
          <p className="mt-1 text-3xl font-bold text-ouro-400">{usuario.pontos} pts</p>
          <p className="mt-1 text-xs text-zinc-400">
            Você ganha {config?.pontos_por_real ?? 1} ponto por real gasto. Peça seu desconto no balcão.
          </p>
        </Cartao>
      )}

      {ehGestao && (
        <Link to="/gestao" className="mb-6 block">
          <Cartao className="flex items-center justify-between p-4 transition-colors hover:border-ouro-500/50">
            <span className="flex items-center gap-3">
              <Icone nome="grafico" tam={22} className="text-ouro-400" />
              <span>
                <span className="block font-medium text-zinc-100">Área de gestão</span>
                <span className="block text-xs text-zinc-500">Agenda, produtos, relatórios e ajustes</span>
              </span>
            </span>
            <Icone nome="direita" tam={16} className="text-ouro-400" />
          </Cartao>
        </Link>
      )}

      <form onSubmit={salvar} className="space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-400">Meus dados</h2>
        <Campo rotulo="Nome" required value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
        <Campo rotulo="Celular" required value={telefoneBR(form.telefone)} onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
        <Campo rotulo="E-mail" type="email" value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <Campo
          rotulo="Nova senha"
          type="password"
          placeholder="Deixe em branco para manter"
          value={form.senha}
          onChange={(e) => setForm({ ...form, senha: e.target.value })}
        />
        <Aviso>{erro}</Aviso>
        {ok && <Aviso tipo="sucesso">{ok}</Aviso>}
        <Botao type="submit" variante="ouro" blocos carregando={salvando}>Salvar alterações</Botao>
      </form>

      <Botao variante="contorno" blocos className="mt-8" onClick={sair}>Sair da conta</Botao>

      {config && (
        <p className="mt-8 text-center text-xs text-zinc-600">
          {config.nome} · {config.endereco}<br />{config.telefone} · {config.instagram}
        </p>
      )}
    </div>
  );
}
