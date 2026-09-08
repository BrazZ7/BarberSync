import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, qs } from '../../lib/api';
import { dinheiro, hojeISO, somarDias } from '../../lib/formato';
import { CATEGORIAS_PRODUTO, PAGAMENTOS, Icone } from '../../lib/icones';
import {
  Aviso, Botao, Campo, Cartao, Carregando, Etiqueta, Modal, Selecao, Titulo, Vazio, cx
} from '../../componentes/ui';
import type { Barbeiro, Pedido, Produto } from '../../lib/tipos';

export function Vendas() {
  const [de, setDe] = useState(somarDias(hojeISO(), -6));
  const [ate, setAte] = useState(hojeISO());
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [pdvAberto, setPdvAberto] = useState(false);

  const carregar = useCallback(() => {
    setCarregando(true);
    api.get<Pedido[]>(`/pedidos${qs({ de, ate })}`)
      .then(setPedidos)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [de, ate]);

  useEffect(carregar, [carregar]);

  const validos = pedidos.filter((p) => p.status !== 'CANCELADO');
  const total = validos.reduce((s, p) => s + p.total, 0);
  const daLoja = validos.filter((p) => p.canal === 'LOJA').reduce((s, p) => s + p.total, 0);
  const doBalcao = total - daLoja;
  const aguardando = pedidos.filter((p) => p.status === 'AGUARDANDO');

  async function mudarStatus(p: Pedido, status: string) {
    try {
      await api.patch(`/pedidos/${p.id}/status`, { status });
      carregar();
    } catch (e: any) {
      setErro(e.message);
    }
  }

  return (
    <div>
      <Titulo
        descricao="Vendas de produtos pelo app, no balcão e junto com o atendimento."
        acao={<Botao variante="ouro" onClick={() => setPdvAberto(true)}><Icone nome="carrinho" tam={15} /> Nova venda no balcão</Botao>}
      >
        Vendas
      </Titulo>

      <div className="mb-5 flex flex-wrap items-end gap-3">
        <Campo rotulo="De" type="date" value={de} onChange={(e) => setDe(e.target.value)} className="w-40" />
        <Campo rotulo="Até" type="date" value={ate} onChange={(e) => setAte(e.target.value)} className="w-40" />
        <Botao variante="contorno" onClick={() => { setDe(hojeISO()); setAte(hojeISO()); }}>Hoje</Botao>
        <Botao variante="contorno" onClick={() => { setDe(somarDias(hojeISO(), -29)); setAte(hojeISO()); }}>30 dias</Botao>
      </div>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Cartao className="border-ouro-500/40 bg-ouro-500/[0.07] p-3.5">
          <p className="text-xs uppercase tracking-wide text-ouro-500">Total no período</p>
          <p className="mt-1 text-xl font-bold text-ouro-400">{dinheiro(total)}</p>
        </Cartao>
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Loja do app</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{dinheiro(daLoja)}</p>
        </Cartao>
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Balcão / atendimento</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{dinheiro(doBalcao)}</p>
        </Cartao>
      </div>

      {aguardando.length > 0 && (
        <Cartao className="mb-5 border-sky-500/40 bg-sky-500/[0.07] p-4">
          <p className="flex items-center gap-2 font-semibold text-sky-300"><Icone nome="caixa" tam={16} /> {aguardando.length} pedido(s) aguardando retirada</p>
          <div className="mt-3 space-y-2">
            {aguardando.map((p) => (
              <div key={p.id} className="flex items-center gap-3 text-sm">
                <span className="flex-1 truncate text-zinc-200">#{p.id} · {p.cliente_nome}</span>
                <span className="text-zinc-400">{dinheiro(p.total)}</span>
                <Botao variante="sucesso" tamanho="sm" onClick={() => mudarStatus(p, 'ENTREGUE')}>Entregar</Botao>
              </div>
            ))}
          </div>
        </Cartao>
      )}

      <Aviso>{erro}</Aviso>

      {carregando ? (
        <Carregando />
      ) : pedidos.length === 0 ? (
        <Vazio traco="moeda" titulo="Nenhuma venda no período"
          descricao="Ajuste as datas ou registre uma venda no balcão." />
      ) : (
        <Cartao className="divide-y divide-white/8">
          {pedidos.map((p) => (
            <div key={p.id} className={cx('px-4 py-3', p.status === 'CANCELADO' && 'opacity-50')}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-zinc-100">#{p.id}</span>
                <Etiqueta className={p.canal === 'LOJA'
                  ? 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                  : 'border-white/18 text-zinc-400'}>
                  {p.canal === 'LOJA' ? 'App' : 'Balcão'}
                </Etiqueta>
                <span className="text-sm text-zinc-400">{p.cliente_nome ?? 'Sem identificação'}</span>
                <span className="text-xs text-zinc-600">
                  {new Date(p.criado_em.replace(' ', 'T')).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                </span>
                <span className="ml-auto font-bold text-ouro-400">{dinheiro(p.total)}</span>
                <Etiqueta className={
                  p.status === 'CANCELADO' ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : p.status === 'AGUARDANDO' ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
                    : 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                }>
                  {p.status.toLowerCase()}
                </Etiqueta>
              </div>
              <p className="mt-1 truncate text-xs text-zinc-500">
                {p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(' · ')}
                {p.agendamento_id && ` · vinculado ao atendimento #${p.agendamento_id}`}
              </p>
              {p.status !== 'CANCELADO' && (
                <div className="mt-2 flex gap-2">
                  {p.status === 'AGUARDANDO' && (
                    <Botao variante="sucesso" tamanho="sm" onClick={() => mudarStatus(p, 'ENTREGUE')}>Marcar entregue</Botao>
                  )}
                  <Botao variante="fantasma" tamanho="sm" onClick={() => mudarStatus(p, 'CANCELADO')}>Cancelar venda</Botao>
                </div>
              )}
            </div>
          ))}
        </Cartao>
      )}

      <PDV aberto={pdvAberto} aoFechar={() => setPdvAberto(false)} aoVender={() => { setPdvAberto(false); carregar(); }} />
    </div>
  );
}

/** Ponto de venda simplificado: toca no produto, confere o total e fecha. */
function PDV({ aberto, aoFechar, aoVender }: { aberto: boolean; aoFechar: () => void; aoVender: () => void }) {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [itens, setItens] = useState<Record<number, number>>({});
  const [pagamento, setPagamento] = useState('DINHEIRO');
  const [barbeiroId, setBarbeiroId] = useState('');
  const [cliente, setCliente] = useState('');
  const [busca, setBusca] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    Promise.all([api.get<Produto[]>('/produtos'), api.get<Barbeiro[]>('/barbeiros')])
      .then(([p, b]) => { setProdutos(p); setBarbeiros(b); })
      .catch((e) => setErro(e.message));
    setItens({}); setBusca(''); setErro(''); setCliente('');
  }, [aberto]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return produtos.filter((p) => !termo || `${p.nome} ${p.marca ?? ''}`.toLowerCase().includes(termo));
  }, [produtos, busca]);

  const linhas = Object.entries(itens)
    .map(([id, qtd]) => ({ produto: produtos.find((p) => p.id === Number(id))!, quantidade: qtd }))
    .filter((l) => l.produto && l.quantidade > 0);
  const total = linhas.reduce((s, l) => s + l.produto.preco * l.quantidade, 0);

  function somar(p: Produto, delta: number) {
    setItens((atual) => {
      const nova = Math.max(0, Math.min((atual[p.id] ?? 0) + delta, p.estoque));
      return { ...atual, [p.id]: nova };
    });
  }

  async function fechar() {
    setErro(''); setEnviando(true);
    try {
      await api.post('/pedidos', {
        itens: linhas.map((l) => ({ produto_id: l.produto.id, quantidade: l.quantidade })),
        pagamento,
        barbeiro_id: barbeiroId ? Number(barbeiroId) : null,
        cliente_nome: cliente || null
      });
      aoVender();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Venda no balcão" largura="max-w-2xl">
      <div className="space-y-4">
        <Campo placeholder="Buscar produto..." value={busca} onChange={(e) => setBusca(e.target.value)} />

        <div className="rolagem-fina grid max-h-64 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
          {filtrados.map((p) => {
            const qtd = itens[p.id] ?? 0;
            return (
              <button
                key={p.id}
                type="button"
                disabled={p.estoque <= 0}
                onClick={() => somar(p, 1)}
                className={cx(
                  'rounded-xl border p-3 text-left transition-colors',
                  qtd > 0 ? 'border-ouro-500 bg-ouro-500/10' : 'border-white/10 bg-white/[.04] backdrop-blur-md hover:border-white/18',
                  p.estoque <= 0 && 'cursor-not-allowed opacity-40'
                )}
              >
                <div className="flex items-start justify-between">
                  <Icone nome={p.icone} tam={20} className="shrink-0 text-ouro-400" />
                  {qtd > 0 && (
                    <span className="rounded-full bg-ouro-500 px-1.5 text-xs font-bold text-carvao-950">{qtd}</span>
                  )}
                </div>
                <p className="mt-1 line-clamp-2 text-xs font-medium text-zinc-100">{p.nome}</p>
                <p className="text-xs text-ouro-400">{dinheiro(p.preco)}</p>
                <p className="text-[10px] text-zinc-600">
                  {CATEGORIAS_PRODUTO.find((c) => c.valor === p.categoria)?.rotulo} · {p.estoque} un.
                </p>
              </button>
            );
          })}
        </div>

        {linhas.length > 0 && (
          <Cartao className="divide-y divide-white/8">
            {linhas.map((l) => (
              <div key={l.produto.id} className="flex items-center gap-3 px-4 py-2.5">
                <Icone nome={l.produto.icone} tam={19} className="shrink-0 text-ouro-400" />
                <span className="min-w-0 flex-1 truncate text-sm text-zinc-100">{l.produto.nome}</span>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => somar(l.produto, -1)}
                    className="h-7 w-7 rounded-lg border border-white/10 text-zinc-300">−</button>
                  <span className="w-6 text-center text-sm font-semibold">{l.quantidade}</span>
                  <button type="button" onClick={() => somar(l.produto, 1)}
                    className="h-7 w-7 rounded-lg border border-white/10 text-zinc-300">+</button>
                </div>
                <span className="w-20 text-right text-sm font-semibold text-ouro-400">
                  {dinheiro(l.produto.preco * l.quantidade)}
                </span>
              </div>
            ))}
          </Cartao>
        )}

        <div className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Cliente (opcional)" placeholder="Nome de quem está comprando"
            value={cliente} onChange={(e) => setCliente(e.target.value)} />
          <Selecao rotulo="Barbeiro responsável" value={barbeiroId} onChange={(e) => setBarbeiroId(e.target.value)}>
            <option value="">Não informar</option>
            {barbeiros.map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
          </Selecao>
        </div>

        <Selecao rotulo="Pagamento" value={pagamento} onChange={(e) => setPagamento(e.target.value)}>
          {PAGAMENTOS.map((p) => <option key={p.valor} value={p.valor}>{p.rotulo}</option>)}
        </Selecao>

        <div className="flex items-center justify-between rounded-xl border border-ouro-500/40 bg-ouro-500/[0.07] px-4 py-3">
          <span className="text-sm text-zinc-300">Total</span>
          <span className="text-2xl font-bold text-ouro-400">{dinheiro(total)}</span>
        </div>

        <Aviso>{erro}</Aviso>
        <Botao variante="ouro" tamanho="lg" blocos disabled={linhas.length === 0} carregando={enviando} onClick={fechar}>
          Fechar venda
        </Botao>
      </div>
    </Modal>
  );
}
