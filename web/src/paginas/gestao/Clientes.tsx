import { useCallback, useEffect, useState } from 'react';
import { api, qs } from '../../lib/api';
import { dinheiro, partes, telefoneBR, tempoRelativo } from '../../lib/formato';
import { STATUS_AGENDAMENTO } from '../../lib/icones';
import {
  Avatar, Aviso, Botao, Campo, Cartao, Carregando, Etiqueta, Modal, Titulo, Vazio, cx
} from '../../componentes/ui';
import type { Agendamento, ClienteResumo, Pedido } from '../../lib/tipos';

interface Detalhe extends ClienteResumo {
  agendamentos: Array<Agendamento & { servico_nome: string; barbeiro_nome: string }>;
  pedidos: Pedido[];
}

export function Clientes() {
  const [clientes, setClientes] = useState<ClienteResumo[]>([]);
  const [busca, setBusca] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [selecionado, setSelecionado] = useState<Detalhe | null>(null);

  const carregar = useCallback(() => {
    setCarregando(true);
    api.get<ClienteResumo[]>(`/clientes${qs({ busca })}`)
      .then(setClientes)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [busca]);

  useEffect(() => {
    const t = setTimeout(carregar, busca ? 300 : 0);
    return () => clearTimeout(t);
  }, [carregar, busca]);

  async function abrir(id: number) {
    try {
      setSelecionado(await api.get<Detalhe>(`/clientes/${id}`));
    } catch (e: any) {
      setErro(e.message);
    }
  }

  const totalGasto = clientes.reduce((s, c) => s + c.gasto, 0);
  const recorrentes = clientes.filter((c) => c.visitas >= 3).length;

  return (
    <div>
      <Titulo descricao="Histórico, preferências e fidelidade de quem passa pela cadeira.">Clientes</Titulo>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Clientes cadastrados</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{clientes.length}</p>
        </Cartao>
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Recorrentes (3+ visitas)</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{recorrentes}</p>
        </Cartao>
        <Cartao className="border-ouro-500/40 bg-ouro-500/[0.07] p-3.5">
          <p className="text-xs uppercase tracking-wide text-ouro-500">Total já gasto por eles</p>
          <p className="mt-1 text-xl font-bold text-ouro-400">{dinheiro(totalGasto)}</p>
        </Cartao>
      </div>

      <div className="mb-4">
        <Campo placeholder="Buscar por nome ou telefone..." value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      <Aviso>{erro}</Aviso>

      {carregando ? (
        <Carregando />
      ) : clientes.length === 0 ? (
        <Vazio traco="pessoas" titulo="Nenhum cliente encontrado"
          descricao="Clientes aparecem aqui assim que criam conta no app." />
      ) : (
        <Cartao className="divide-y divide-white/8">
          {clientes.map((c) => (
            <button
              key={c.id}
              onClick={() => abrir(c.id)}
              className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-white/[.07]"
            >
              <Avatar nome={c.nome} cor="#3a414d" tamanho="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-zinc-100">{c.nome}</p>
                <p className="truncate text-xs text-zinc-500">
                  {telefoneBR(c.telefone)}
                  {c.ultima_visita && ` · última visita ${tempoRelativo(partes(c.ultima_visita).data)}`}
                </p>
              </div>
              {c.pontos > 0 && (
                <Etiqueta className="hidden border-ouro-500/30 bg-ouro-500/10 text-ouro-400 sm:inline-flex">
                  {c.pontos} pts
                </Etiqueta>
              )}
              <div className="w-16 text-right">
                <p className="text-sm font-semibold text-zinc-200">{c.visitas}</p>
                <p className="text-[11px] text-zinc-600">visitas</p>
              </div>
              <div className="w-24 text-right">
                <p className="text-sm font-semibold text-ouro-400">{dinheiro(c.gasto)}</p>
              </div>
            </button>
          ))}
        </Cartao>
      )}

      <ModalCliente cliente={selecionado} aoFechar={() => setSelecionado(null)} aoSalvar={carregar} />
    </div>
  );
}

function ModalCliente({ cliente, aoFechar, aoSalvar }: {
  cliente: Detalhe | null; aoFechar: () => void; aoSalvar: () => void;
}) {
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [ok, setOk] = useState('');

  useEffect(() => { setObservacoes(cliente?.observacoes ?? ''); setOk(''); }, [cliente?.id]);

  if (!cliente) return null;

  async function salvar() {
    if (!cliente) return;
    setSalvando(true);
    try {
      await api.put(`/clientes/${cliente.id}/observacoes`, { observacoes });
      setOk('Anotação salva.');
      aoSalvar();
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto aoFechar={aoFechar} titulo={cliente.nome} largura="max-w-xl">
      <div className="space-y-5">
        <div className="grid grid-cols-3 gap-3 text-center">
          <Cartao className="p-3">
            <p className="text-xs text-zinc-500">Visitas</p>
            <p className="text-lg font-bold text-zinc-50">{cliente.visitas}</p>
          </Cartao>
          <Cartao className="p-3">
            <p className="text-xs text-zinc-500">Total gasto</p>
            <p className="text-lg font-bold text-ouro-400">{dinheiro(cliente.gasto)}</p>
          </Cartao>
          <Cartao className="p-3">
            <p className="text-xs text-zinc-500">Pontos</p>
            <p className="text-lg font-bold text-zinc-50">{cliente.pontos}</p>
          </Cartao>
        </div>

        <p className="text-sm text-zinc-400">
          {telefoneBR(cliente.telefone)}{cliente.email && ` · ${cliente.email}`}
        </p>

        <div>
          <label className="mb-1.5 block text-xs font-medium uppercase tracking-wide text-zinc-400">
            Anotações do barbeiro
          </label>
          <textarea
            value={observacoes}
            onChange={(e) => setObservacoes(e.target.value)}
            rows={3}
            placeholder="Preferência de corte, alergia, como gosta da barba..."
            className="w-full rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-ouro-500 focus:outline-none"
          />
          <div className="mt-2 flex items-center gap-3">
            <Botao variante="contorno" tamanho="sm" carregando={salvando} onClick={salvar}>Salvar anotação</Botao>
            {ok && <span className="text-xs text-emerald-400">{ok}</span>}
          </div>
        </div>

        <div>
          <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">Últimos atendimentos</h3>
          {cliente.agendamentos.length === 0 ? (
            <p className="text-sm text-zinc-600">Nenhum atendimento registrado.</p>
          ) : (
            <Cartao className="rolagem-fina max-h-64 divide-y divide-white/8 overflow-y-auto">
              {cliente.agendamentos.map((a) => {
                const st = STATUS_AGENDAMENTO[a.status];
                return (
                  <div key={a.id} className="flex items-center gap-3 px-4 py-2.5">
                    <span className="w-24 shrink-0 text-xs text-zinc-500">
                      {partes(a.inicio).data.split('-').reverse().join('/')}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-zinc-200">{a.servico_nome}</span>
                    <span className="hidden shrink-0 text-xs text-zinc-500 sm:block">{a.barbeiro_nome}</span>
                    <span className="shrink-0 text-sm text-zinc-300">{dinheiro(a.preco)}</span>
                    <Etiqueta className={cx('shrink-0', st.classe)} title={st.rotulo}><span className={cx('h-1.5 w-1.5 rounded-full', st.ponto)} /></Etiqueta>
                  </div>
                );
              })}
            </Cartao>
          )}
        </div>

        {cliente.pedidos.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-400">Compras</h3>
            <Cartao className="divide-y divide-white/8">
              {cliente.pedidos.slice(0, 5).map((p) => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-2.5 text-sm">
                  <span className="text-xs text-zinc-500">#{p.id}</span>
                  <span className="min-w-0 flex-1 truncate text-zinc-300">
                    {p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}
                  </span>
                  <span className="font-semibold text-ouro-400">{dinheiro(p.total)}</span>
                </div>
              ))}
            </Cartao>
          </div>
        )}
      </div>
    </Modal>
  );
}
