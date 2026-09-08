import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useCarrinho } from '../../lib/carrinho';
import { dinheiro } from '../../lib/formato';
import { CATEGORIAS_PRODUTO, PAGAMENTOS, Icone } from '../../lib/icones';
import { Aviso, Botao, Campo, Cartao, Carregando, Etiqueta, Modal, Selecao, Vazio, cx } from '../../componentes/ui';
import type { Pedido, Produto } from '../../lib/tipos';

export function Loja() {
  const { usuario } = useAuth();
  const carrinho = useCarrinho();
  const navegar = useNavigate();

  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [categoria, setCategoria] = useState('TODOS');
  const [busca, setBusca] = useState('');
  const [carrinhoAberto, setCarrinhoAberto] = useState(false);
  const [pagamento, setPagamento] = useState('PIX');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState<Pedido | null>(null);

  useEffect(() => {
    api.get<Produto[]>('/produtos?loja=1')
      .then(setProdutos)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return produtos.filter((p) => {
      if (categoria !== 'TODOS' && p.categoria !== categoria) return false;
      if (!termo) return true;
      return `${p.nome} ${p.marca ?? ''} ${p.descricao ?? ''}`.toLowerCase().includes(termo);
    });
  }, [produtos, categoria, busca]);

  const categoriasComItens = CATEGORIAS_PRODUTO.filter((c) => produtos.some((p) => p.categoria === c.valor));

  async function finalizar() {
    if (!usuario) { navegar('/entrar', { state: { de: '/loja' } }); return; }
    setErro('');
    setEnviando(true);
    try {
      const criado = await api.post<Pedido>('/pedidos', {
        itens: carrinho.itens.map((i) => ({ produto_id: i.produto.id, quantidade: i.quantidade })),
        pagamento
      });
      setPedido(criado);
      carrinho.limpar();
      setCarrinhoAberto(false);
      api.get<Produto[]>('/produtos?loja=1').then(setProdutos).catch(() => { /* mantem a lista atual */ });
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  if (carregando) return <Carregando texto="Carregando a loja..." />;

  return (
    <div>
      <div className="mb-5">
        <h1 className="text-2xl font-bold text-zinc-50">Loja da barbearia</h1>
        <p className="mt-1 text-sm text-zinc-400">
          Pomadas, shampoos, perfumes e acessórios. Retire no balcão no seu próximo corte.
        </p>
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <Campo
          className="flex-1"
          placeholder="Buscar produto ou marca..."
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
        />
      </div>

      <div className="rolagem-fina -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ valor: 'TODOS', rotulo: 'Tudo', traco: 'poste' }, ...categoriasComItens].map((c) => (
          <button
            key={c.valor}
            onClick={() => setCategoria(c.valor)}
            className={cx(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors',
              categoria === c.valor
                ? 'border-ouro-500 bg-ouro-500/15 text-ouro-400'
                : 'border-white/10 text-zinc-400 hover:border-white/18'
            )}
          >
            <Icone nome={c.traco} tam={15} /> {c.rotulo}
          </button>
        ))}
      </div>

      <Aviso>{erro}</Aviso>

      {filtrados.length === 0 ? (
        <Vazio traco="busca" titulo="Nada encontrado" descricao="Tente outra busca ou outra categoria." />
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {filtrados.map((p) => {
            const noCarrinho = carrinho.quantidadeDe(p.id);
            return (
              <Cartao key={p.id} className="flex flex-col p-4">
                <div className="mb-2 flex items-start justify-between">
                  <Icone nome={p.icone} tam={28} className="mt-0.5 shrink-0 text-ouro-400" />
                  {p.esgotado
                    ? <Etiqueta className="border-rose-500/30 bg-rose-500/10 text-rose-300">Esgotado</Etiqueta>
                    : p.estoque <= 3 && <Etiqueta className="border-amber-500/30 bg-amber-500/10 text-amber-300">Últimas {p.estoque}</Etiqueta>}
                </div>
                <h3 className="text-sm font-semibold leading-snug text-zinc-50">{p.nome}</h3>
                {p.marca && <p className="text-xs text-zinc-500">{p.marca}</p>}
                {p.descricao && <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{p.descricao}</p>}

                <div className="mt-auto pt-3">
                  <p className="mb-2 text-lg font-bold text-ouro-400">{dinheiro(p.preco)}</p>
                  {noCarrinho > 0 ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        aria-label={`Diminuir ${p.nome}`}
                        onClick={() => carrinho.definir(p.id, noCarrinho - 1)}
                        className="h-9 flex-1 rounded-xl border border-white/10 text-zinc-200 hover:border-white/18"
                      >−</button>
                      <span className="w-8 text-center text-sm font-bold text-zinc-100">{noCarrinho}</span>
                      <button
                        aria-label={`Aumentar ${p.nome}`}
                        disabled={noCarrinho >= p.estoque}
                        onClick={() => carrinho.adicionar(p)}
                        className="h-9 flex-1 rounded-xl border border-white/10 text-zinc-200 hover:border-white/18 disabled:opacity-30"
                      >+</button>
                    </div>
                  ) : (
                    <Botao
                      variante="ouro"
                      tamanho="sm"
                      blocos
                      disabled={p.esgotado}
                      onClick={() => carrinho.adicionar(p)}
                    >
                      {p.esgotado ? 'Indisponível' : 'Adicionar'}
                    </Botao>
                  )}
                </div>
              </Cartao>
            );
          })}
        </div>
      )}

      {/* Barra flutuante do carrinho */}
      {carrinho.quantidadeTotal > 0 && (
        <div className="fixed bottom-20 left-0 right-0 z-30 px-4 md:bottom-6">
          <button
            onClick={() => setCarrinhoAberto(true)}
            className="mx-auto flex w-full max-w-lg items-center justify-between gap-4 rounded-2xl bg-ouro-500 px-5 py-3.5 font-semibold text-carvao-950 shadow-xl transition-colors hover:bg-ouro-400"
          >
            <span className="flex items-center gap-2">
              <Icone nome="carrinho" tam={18} />
              {carrinho.quantidadeTotal} {carrinho.quantidadeTotal === 1 ? 'item' : 'itens'}
            </span>
            <span>{dinheiro(carrinho.valorTotal)} · Ver carrinho</span>
          </button>
        </div>
      )}

      <Modal aberto={carrinhoAberto} aoFechar={() => setCarrinhoAberto(false)} titulo="Seu carrinho">
        {carrinho.itens.length === 0 ? (
          <Vazio traco="carrinho" titulo="Carrinho vazio" />
        ) : (
          <div className="space-y-4">
            <ul className="divide-y divide-white/8">
              {carrinho.itens.map((i) => (
                <li key={i.produto.id} className="flex items-center gap-3 py-3">
                  <Icone nome={i.produto.icone} tam={23} className="shrink-0 text-ouro-400" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-zinc-100">{i.produto.nome}</p>
                    <p className="text-xs text-zinc-500">{dinheiro(i.produto.preco)} cada</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      aria-label="Diminuir"
                      onClick={() => carrinho.definir(i.produto.id, i.quantidade - 1)}
                      className="h-8 w-8 rounded-lg border border-white/10 text-zinc-300"
                    >−</button>
                    <span className="w-6 text-center text-sm font-semibold">{i.quantidade}</span>
                    <button
                      aria-label="Aumentar"
                      disabled={i.quantidade >= i.produto.estoque}
                      onClick={() => carrinho.adicionar(i.produto)}
                      className="h-8 w-8 rounded-lg border border-white/10 text-zinc-300 disabled:opacity-30"
                    >+</button>
                  </div>
                  <span className="w-20 text-right text-sm font-semibold text-ouro-400">
                    {dinheiro(i.produto.preco * i.quantidade)}
                  </span>
                </li>
              ))}
            </ul>

            <Selecao rotulo="Forma de pagamento" value={pagamento} onChange={(e) => setPagamento(e.target.value)}>
              {PAGAMENTOS.map((p) => <option key={p.valor} value={p.valor}>{p.rotulo}</option>)}
            </Selecao>

            <div className="flex items-center justify-between rounded-xl border border-ouro-500/40 bg-ouro-500/[0.07] px-4 py-3">
              <span className="text-sm text-zinc-300">Total</span>
              <span className="text-xl font-bold text-ouro-400">{dinheiro(carrinho.valorTotal)}</span>
            </div>

            <Aviso>{erro}</Aviso>

            <Botao variante="ouro" tamanho="lg" blocos carregando={enviando} onClick={finalizar}>
              {usuario ? 'Finalizar pedido' : 'Entrar e finalizar'}
            </Botao>
            <p className="text-center text-xs text-zinc-600">
              A retirada é feita no balcão da barbearia.
            </p>
          </div>
        )}
      </Modal>

      <Modal aberto={!!pedido} aoFechar={() => setPedido(null)} titulo="Pedido confirmado">
        {pedido && (
          <div className="text-center">
            <div className="vidro-latao mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full text-ouro-400">
              <Icone nome="sacola" tam={28} />
            </div>
            <p className="text-lg font-semibold text-zinc-50">Pedido #{pedido.id} registrado!</p>
            <p className="mt-2 text-sm text-zinc-400">
              Retire no balcão da barbearia. Total de {dinheiro(pedido.total)}.
            </p>
            <Botao variante="ouro" blocos className="mt-6" onClick={() => setPedido(null)}>Continuar comprando</Botao>
          </div>
        )}
      </Modal>
    </div>
  );
}
