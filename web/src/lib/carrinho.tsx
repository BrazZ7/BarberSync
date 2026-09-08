import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { Produto } from './tipos';

export interface ItemCarrinho {
  produto: Produto;
  quantidade: number;
}

interface Contexto {
  itens: ItemCarrinho[];
  quantidadeTotal: number;
  valorTotal: number;
  adicionar: (produto: Produto, quantidade?: number) => void;
  definir: (produtoId: number, quantidade: number) => void;
  remover: (produtoId: number) => void;
  limpar: () => void;
  quantidadeDe: (produtoId: number) => number;
}

const CarrinhoContext = createContext<Contexto | null>(null);
const CHAVE = 'barbersync.carrinho';

export function ProvedorCarrinho({ children }: { children: ReactNode }) {
  const [itens, setItens] = useState<ItemCarrinho[]>(() => {
    try {
      const salvo = localStorage.getItem(CHAVE);
      return salvo ? (JSON.parse(salvo) as ItemCarrinho[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try { localStorage.setItem(CHAVE, JSON.stringify(itens)); } catch { /* sem persistencia */ }
  }, [itens]);

  const adicionar = useCallback((produto: Produto, quantidade = 1) => {
    setItens((atual) => {
      const existente = atual.find((i) => i.produto.id === produto.id);
      const nova = Math.min((existente?.quantidade ?? 0) + quantidade, produto.estoque);
      if (nova <= 0) return atual;
      return existente
        ? atual.map((i) => (i.produto.id === produto.id ? { ...i, quantidade: nova, produto } : i))
        : [...atual, { produto, quantidade: nova }];
    });
  }, []);

  const definir = useCallback((produtoId: number, quantidade: number) => {
    setItens((atual) =>
      atual
        .map((i) => (i.produto.id === produtoId
          ? { ...i, quantidade: Math.max(0, Math.min(quantidade, i.produto.estoque)) }
          : i))
        .filter((i) => i.quantidade > 0)
    );
  }, []);

  const remover = useCallback((produtoId: number) => {
    setItens((atual) => atual.filter((i) => i.produto.id !== produtoId));
  }, []);

  const limpar = useCallback(() => setItens([]), []);

  const valor = useMemo<Contexto>(() => ({
    itens,
    quantidadeTotal: itens.reduce((s, i) => s + i.quantidade, 0),
    valorTotal: itens.reduce((s, i) => s + i.quantidade * i.produto.preco, 0),
    adicionar,
    definir,
    remover,
    limpar,
    quantidadeDe: (id: number) => itens.find((i) => i.produto.id === id)?.quantidade ?? 0
  }), [itens, adicionar, definir, remover, limpar]);

  return <CarrinhoContext.Provider value={valor}>{children}</CarrinhoContext.Provider>;
}

export function useCarrinho() {
  const ctx = useContext(CarrinhoContext);
  if (!ctx) throw new Error('useCarrinho precisa estar dentro de <ProvedorCarrinho>.');
  return ctx;
}
