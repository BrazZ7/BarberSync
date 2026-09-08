import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api';
import { dinheiro } from '../../lib/formato';
import { CATEGORIAS_PRODUTO, TRACOS_PRODUTO, Icone } from '../../lib/icones';
import {
  Alternar, Aviso, Botao, Campo, Cartao, Carregando, Etiqueta,
  Modal, Selecao, Titulo, Vazio, cx
} from '../../componentes/ui';
import type { Produto } from '../../lib/tipos';

const VAZIO = {
  nome: '', descricao: '', categoria: 'BEBIDA', marca: '', sku: '', preco: 0, custo: 0,
  estoque: 0, estoque_min: 3, icone: 'caixa', cortesia: false, cortesia_preco: 0,
  vendavel: true, ativo: true
};

export function Produtos() {
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [categoria, setCategoria] = useState('TODOS');
  const [busca, setBusca] = useState('');
  const [soAlerta, setSoAlerta] = useState(false);
  const [editando, setEditando] = useState<Produto | null>(null);
  const [criando, setCriando] = useState(false);
  const [repondo, setRepondo] = useState<Produto | null>(null);

  const carregar = useCallback(() => {
    setCarregando(true);
    api.get<Produto[]>('/produtos?todos=1')
      .then(setProdutos)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(carregar, [carregar]);

  const filtrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return produtos.filter((p) => {
      if (categoria !== 'TODOS' && p.categoria !== categoria) return false;
      if (soAlerta && !p.estoque_baixo) return false;
      if (!termo) return true;
      return `${p.nome} ${p.marca ?? ''} ${p.sku ?? ''}`.toLowerCase().includes(termo);
    });
  }, [produtos, categoria, busca, soAlerta]);

  const valorEstoque = produtos.reduce((s, p) => s + p.custo * p.estoque, 0);
  const emAlerta = produtos.filter((p) => p.ativo && p.estoque_baixo).length;

  return (
    <div>
      <Titulo
        descricao="Bebidas, pomadas, cremes, shampoos, perfumes e acessórios."
        acao={<Botao variante="ouro" onClick={() => setCriando(true)}>+ Novo produto</Botao>}
      >
        Produtos e estoque
      </Titulo>

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Itens cadastrados</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{produtos.length}</p>
        </Cartao>
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Valor em estoque (custo)</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{dinheiro(valorEstoque)}</p>
        </Cartao>
        <Cartao
          className={cx('cursor-pointer p-3.5 transition-colors', emAlerta > 0 && 'border-amber-500/40 bg-amber-500/[0.07]')}
        >
          <button type="button" onClick={() => setSoAlerta((v) => !v)} className="w-full text-left">
            <p className={cx('text-xs uppercase tracking-wide', emAlerta > 0 ? 'text-amber-400' : 'text-zinc-500')}>
              Precisam de reposição
            </p>
            <p className={cx('mt-1 text-xl font-bold', emAlerta > 0 ? 'text-amber-300' : 'text-zinc-50')}>{emAlerta}</p>
            <p className="mt-0.5 text-[11px] text-zinc-500">{soAlerta ? 'mostrando só estes ·' : ''} clique para filtrar</p>
          </button>
        </Cartao>
      </div>

      <div className="mb-4">
        <Campo placeholder="Buscar por nome, marca ou código..." value={busca} onChange={(e) => setBusca(e.target.value)} />
      </div>

      <div className="rolagem-fina -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ valor: 'TODOS', rotulo: 'Todos', traco: 'poste' }, ...CATEGORIAS_PRODUTO].map((c) => (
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
            <span className="ml-1 text-xs opacity-60">
              {c.valor === 'TODOS' ? produtos.length : produtos.filter((p) => p.categoria === c.valor).length}
            </span>
          </button>
        ))}
      </div>

      <Aviso>{erro}</Aviso>

      {carregando ? (
        <Carregando />
      ) : filtrados.length === 0 ? (
        <Vazio traco="caixa" titulo="Nenhum produto encontrado"
          acao={<Botao variante="ouro" onClick={() => setCriando(true)}>Cadastrar produto</Botao>} />
      ) : (
        <Cartao className="divide-y divide-white/8">
          {filtrados.map((p) => (
            <div key={p.id} className={cx('flex items-center gap-3 px-4 py-3', !p.ativo && 'opacity-50')}>
              <Icone nome={p.icone} tam={23} className="shrink-0 text-ouro-400" />

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-zinc-100">{p.nome}</span>
                  {p.cortesia && (
                    <Etiqueta className="border-sky-500/30 bg-sky-500/10 text-sky-300">
                      <Icone nome="refri" tam={12} /> cortesia {p.cortesia_preco === 0 ? 'grátis' : dinheiro(p.cortesia_preco)}
                    </Etiqueta>
                  )}
                  {!p.vendavel && <Etiqueta className="border-zinc-600 text-zinc-500">fora da loja</Etiqueta>}
                  {!p.ativo && <Etiqueta className="border-zinc-600 text-zinc-500">inativo</Etiqueta>}
                </div>
                <p className="truncate text-xs text-zinc-500">
                  {p.marca ? `${p.marca} · ` : ''}{CATEGORIAS_PRODUTO.find((c) => c.valor === p.categoria)?.rotulo}
                  {p.custo > 0 && ` · margem ${Math.round(((p.preco - p.custo) / p.preco) * 100)}%`}
                </p>
              </div>

              <div className="hidden w-24 text-right sm:block">
                <p className="text-sm font-semibold text-ouro-400">{dinheiro(p.preco)}</p>
                {p.custo > 0 && <p className="text-[11px] text-zinc-600">custo {dinheiro(p.custo)}</p>}
              </div>

              <div className="w-20 text-right">
                <p className={cx(
                  'text-sm font-bold',
                  p.estoque <= 0 ? 'text-rose-400' : p.estoque_baixo ? 'text-amber-400' : 'text-zinc-200'
                )}>
                  {p.estoque}
                </p>
                <p className="text-[11px] text-zinc-600">mín. {p.estoque_min}</p>
              </div>

              <div className="flex shrink-0 gap-1.5">
                <Botao variante="contorno" tamanho="sm" onClick={() => setRepondo(p)}>± Estoque</Botao>
                <Botao variante="fantasma" tamanho="sm" onClick={() => setEditando(p)}>Editar</Botao>
              </div>
            </div>
          ))}
        </Cartao>
      )}

      <ModalProduto
        produto={criando ? null : editando}
        aberto={criando || !!editando}
        aoFechar={() => { setCriando(false); setEditando(null); }}
        aoSalvar={() => { setCriando(false); setEditando(null); carregar(); }}
      />

      <ModalEstoque
        produto={repondo}
        aoFechar={() => setRepondo(null)}
        aoSalvar={() => { setRepondo(null); carregar(); }}
      />
    </div>
  );
}

function ModalProduto({ produto, aberto, aoFechar, aoSalvar }: {
  produto: Produto | null; aberto: boolean; aoFechar: () => void; aoSalvar: () => void;
}) {
  const [form, setForm] = useState<any>(VAZIO);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [confirmando, setConfirmando] = useState(false);

  useEffect(() => {
    setForm(produto
      ? { ...produto, descricao: produto.descricao ?? '', marca: produto.marca ?? '', sku: produto.sku ?? '' }
      : VAZIO);
    setErro('');
    setConfirmando(false);
  }, [produto, aberto]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setSalvando(true);
    try {
      const corpo = {
        nome: form.nome,
        descricao: form.descricao || null,
        categoria: form.categoria,
        marca: form.marca || null,
        sku: form.sku || null,
        preco: Number(form.preco),
        custo: Number(form.custo),
        estoque: Number(form.estoque),
        estoque_min: Number(form.estoque_min),
        icone: form.icone,
        cortesia: !!form.cortesia,
        cortesia_preco: Number(form.cortesia_preco),
        vendavel: !!form.vendavel,
        ativo: !!form.ativo
      };
      if (produto) await api.put(`/produtos/${produto.id}`, corpo);
      else await api.post('/produtos', corpo);
      aoSalvar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  const margem = Number(form.preco) > 0
    ? Math.round(((Number(form.preco) - Number(form.custo)) / Number(form.preco)) * 100)
    : 0;

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={produto ? 'Editar produto' : 'Novo produto'}>
      <form onSubmit={salvar} className="space-y-4">
        <Campo rotulo="Nome" required placeholder="Ex.: Pomada modeladora matte"
          value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />

        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Marca" placeholder="Fabricante"
            value={form.marca} onChange={(e) => setForm({ ...form, marca: e.target.value })} />
          <Campo rotulo="Código / SKU" placeholder="Opcional"
            value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} />
        </div>

        <Campo rotulo="Descrição" placeholder="Para que serve, tamanho, fixação..."
          value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />

        <div className="grid grid-cols-2 gap-3">
          <Selecao rotulo="Categoria" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
            {CATEGORIAS_PRODUTO.map((c) => <option key={c.valor} value={c.valor}>{c.rotulo}</option>)}
          </Selecao>
          <Selecao rotulo="Ícone" value={form.icone} onChange={(e) => setForm({ ...form, icone: e.target.value })}>
            {TRACOS_PRODUTO.map((i) => <option key={i} value={i}>{i}</option>)}
          </Selecao>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Preço de venda" required type="number" min="0" step="0.01" prefixo="R$"
            value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} />
          <Campo rotulo="Custo" type="number" min="0" step="0.01" prefixo="R$"
            dica={Number(form.custo) > 0 ? `Margem de ${margem}%` : 'Usado no cálculo de margem.'}
            value={form.custo} onChange={(e) => setForm({ ...form, custo: e.target.value })} />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Estoque atual" type="number" step="1"
            value={form.estoque} onChange={(e) => setForm({ ...form, estoque: e.target.value })} />
          <Campo rotulo="Estoque mínimo" type="number" min="0" step="1"
            dica="Abaixo disso o painel avisa."
            value={form.estoque_min} onChange={(e) => setForm({ ...form, estoque_min: e.target.value })} />
        </div>

        <Alternar ativo={!!form.vendavel} aoMudar={(v) => setForm({ ...form, vendavel: v })}
          rotulo="Vender na loja do app" descricao="Cliente pode comprar sozinho pelo celular." />

        <Alternar ativo={!!form.cortesia} aoMudar={(v) => setForm({ ...form, cortesia: v })}
          rotulo="Oferecer como cortesia" descricao="Aparece na hora de agendar, para consumir no salão." />

        {form.cortesia && (
          <Campo rotulo="Preço como cortesia" type="number" min="0" step="0.01" prefixo="R$"
            dica="Deixe 0 para oferecer de graça."
            value={form.cortesia_preco} onChange={(e) => setForm({ ...form, cortesia_preco: e.target.value })} />
        )}

        <Alternar ativo={!!form.ativo} aoMudar={(v) => setForm({ ...form, ativo: v })}
          rotulo="Produto ativo" descricao="Desative para esconder sem perder o histórico de vendas." />

        <Aviso>{erro}</Aviso>

        <div className="flex gap-3">
          {produto && (
            confirmando ? (
              <Botao type="button" variante="perigo"
                onClick={async () => {
                  try { await api.delete(`/produtos/${produto.id}`); aoSalvar(); }
                  catch (e: any) { setErro(e.message); }
                }}
              >Confirmar exclusão</Botao>
            ) : (
              <Botao type="button" variante="contorno" onClick={() => setConfirmando(true)}>Excluir</Botao>
            )
          )}
          <Botao type="submit" variante="ouro" blocos carregando={salvando}>
            {produto ? 'Salvar alterações' : 'Cadastrar produto'}
          </Botao>
        </div>
      </form>
    </Modal>
  );
}

function ModalEstoque({ produto, aoFechar, aoSalvar }: {
  produto: Produto | null; aoFechar: () => void; aoSalvar: () => void;
}) {
  const [quantidade, setQuantidade] = useState(1);
  const [tipo, setTipo] = useState<'entrada' | 'saida'>('entrada');
  const [motivo, setMotivo] = useState('');
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => { setQuantidade(1); setTipo('entrada'); setMotivo(''); setErro(''); }, [produto?.id]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!produto) return;
    setErro(''); setSalvando(true);
    try {
      await api.post(`/produtos/${produto.id}/estoque`, {
        delta: tipo === 'entrada' ? Number(quantidade) : -Number(quantidade),
        motivo: motivo || (tipo === 'entrada' ? 'Compra de fornecedor' : 'Baixa manual')
      });
      aoSalvar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Modal aberto={!!produto} aoFechar={aoFechar} titulo={`Estoque · ${produto?.nome ?? ''}`}>
      {produto && (
        <form onSubmit={enviar} className="space-y-4">
          <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md px-4 py-3">
            <Icone nome={produto.icone} tam={28} className="mt-0.5 shrink-0 text-ouro-400" />
            <div>
              <p className="text-xs uppercase tracking-wide text-zinc-500">Saldo atual</p>
              <p className="text-2xl font-bold text-zinc-50">{produto.estoque}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md p-1">
            {(['entrada', 'saida'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTipo(t)}
                className={cx(
                  'rounded-lg py-2 text-sm font-medium transition-colors',
                  tipo === t
                    ? t === 'entrada' ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                    : 'text-zinc-400'
                )}
              >
                <span className="inline-flex items-center gap-1.5"><Icone nome={t === 'entrada' ? 'cima' : 'baixo'} tam={14} />{t === 'entrada' ? 'Entrada' : 'Saída'}</span>
              </button>
            ))}
          </div>

          <Campo rotulo="Quantidade" required type="number" min="1" step="1"
            value={quantidade} onChange={(e) => setQuantidade(Number(e.target.value))} />

          <Campo rotulo="Motivo"
            placeholder={tipo === 'entrada' ? 'Compra de fornecedor' : 'Perda, uso interno, quebra...'}
            value={motivo} onChange={(e) => setMotivo(e.target.value)} />

          <p className="text-sm text-zinc-400">
            Novo saldo: <b className="text-zinc-100">
              {produto.estoque + (tipo === 'entrada' ? Number(quantidade) : -Number(quantidade))}
            </b>
          </p>

          <Aviso>{erro}</Aviso>
          <Botao type="submit" variante="ouro" blocos carregando={salvando}>Registrar movimento</Botao>
        </form>
      )}
    </Modal>
  );
}
