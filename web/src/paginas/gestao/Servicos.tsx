import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { dinheiro, duracaoTexto } from '../../lib/formato';
import { CATEGORIAS_SERVICO, ICONES_DISPONIVEIS, icone } from '../../lib/icones';
import {
  Alternar, Aviso, Botao, Campo, Cartao, Carregando, Etiqueta,
  Modal, Selecao, Titulo, Vazio, cx
} from '../../componentes/ui';
import type { Servico } from '../../lib/tipos';

const VAZIO = {
  nome: '', descricao: '', categoria: 'CABELO', duracao_min: 30, preco: 0,
  icone: 'tesoura', destaque: false, ativo: true, ordem: 0
};

export function Servicos() {
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState<Servico | null>(null);
  const [criando, setCriando] = useState(false);
  const [categoria, setCategoria] = useState('TODOS');

  const carregar = useCallback(() => {
    setCarregando(true);
    api.get<Servico[]>('/servicos?todos=1')
      .then(setServicos)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(carregar, [carregar]);

  const filtrados = servicos.filter((s) => categoria === 'TODOS' || s.categoria === categoria);

  return (
    <div>
      <Titulo
        descricao="Nome, preço, duração e categoria — tudo do jeito da sua barbearia."
        acao={<Botao variante="ouro" onClick={() => setCriando(true)}>+ Novo serviço</Botao>}
      >
        Serviços e preços
      </Titulo>

      <div className="rolagem-fina -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        {[{ valor: 'TODOS', rotulo: 'Todos', emoji: '💈' }, ...CATEGORIAS_SERVICO].map((c) => (
          <button
            key={c.valor}
            onClick={() => setCategoria(c.valor)}
            className={cx(
              'shrink-0 rounded-full border px-3.5 py-1.5 text-sm transition-colors',
              categoria === c.valor
                ? 'border-ouro-500 bg-ouro-500/15 text-ouro-400'
                : 'border-carvao-700 text-zinc-400 hover:border-carvao-600'
            )}
          >
            <span aria-hidden>{c.emoji}</span> {c.rotulo}
            <span className="ml-1 text-xs opacity-60">
              {c.valor === 'TODOS' ? servicos.length : servicos.filter((s) => s.categoria === c.valor).length}
            </span>
          </button>
        ))}
      </div>

      <Aviso>{erro}</Aviso>

      {carregando ? (
        <Carregando />
      ) : filtrados.length === 0 ? (
        <Vazio emoji="✂️" titulo="Nenhum serviço nesta categoria"
          acao={<Botao variante="ouro" onClick={() => setCriando(true)}>Cadastrar serviço</Botao>} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {filtrados.map((s) => {
            const cat = CATEGORIAS_SERVICO.find((c) => c.valor === s.categoria);
            const precos = s.barbeiros.map((b) => b.preco ?? s.preco);
            const variaPorBarbeiro = precos.length > 0 && Math.min(...precos) !== Math.max(...precos);
            return (
              <Cartao key={s.id} aoClicar={() => setEditando(s)} className={cx('p-4', !s.ativo && 'opacity-50')}>
                <div className="flex items-start gap-3">
                  <span className="text-2xl" aria-hidden>{icone(s.icone)}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-semibold text-zinc-50">{s.nome}</h3>
                      {s.destaque && <Etiqueta className="border-ouro-500/40 bg-ouro-500/10 text-ouro-400">destaque</Etiqueta>}
                      {!s.ativo && <Etiqueta className="border-zinc-600 text-zinc-500">inativo</Etiqueta>}
                    </div>
                    {cat && <Etiqueta className={cx('mt-1', cat.cor)}>{cat.rotulo}</Etiqueta>}
                    {s.descricao && <p className="mt-1.5 line-clamp-2 text-xs text-zinc-500">{s.descricao}</p>}
                    <p className="mt-2 text-sm">
                      <span className="font-bold text-ouro-400">{dinheiro(s.preco)}</span>
                      <span className="text-zinc-600"> · {duracaoTexto(s.duracao_min)}</span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-600">
                      {s.barbeiros.length} barbeiro(s)
                      {variaPorBarbeiro && ` · ${dinheiro(Math.min(...precos))}–${dinheiro(Math.max(...precos))}`}
                    </p>
                  </div>
                </div>
              </Cartao>
            );
          })}
        </div>
      )}

      <ModalServico
        servico={criando ? null : editando}
        aberto={criando || !!editando}
        aoFechar={() => { setCriando(false); setEditando(null); }}
        aoSalvar={() => { setCriando(false); setEditando(null); carregar(); }}
      />
    </div>
  );
}

function ModalServico({ servico, aberto, aoFechar, aoSalvar }: {
  servico: Servico | null; aberto: boolean; aoFechar: () => void; aoSalvar: () => void;
}) {
  const [form, setForm] = useState<any>(VAZIO);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);

  useEffect(() => {
    setForm(servico ? { ...servico, descricao: servico.descricao ?? '' } : VAZIO);
    setErro('');
    setConfirmandoExclusao(false);
  }, [servico, aberto]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setSalvando(true);
    try {
      const corpo = {
        nome: form.nome,
        descricao: form.descricao || null,
        categoria: form.categoria,
        duracao_min: Number(form.duracao_min),
        preco: Number(form.preco),
        icone: form.icone,
        destaque: !!form.destaque,
        ativo: !!form.ativo,
        ordem: Number(form.ordem) || 0
      };
      if (servico) await api.put(`/servicos/${servico.id}`, corpo);
      else await api.post('/servicos', corpo);
      aoSalvar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function excluir() {
    if (!servico) return;
    try {
      await api.delete(`/servicos/${servico.id}`);
      aoSalvar();
    } catch (e: any) {
      setErro(e.message);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo={servico ? 'Editar serviço' : 'Novo serviço'}>
      <form onSubmit={salvar} className="space-y-4">
        <Campo rotulo="Nome do serviço" required placeholder="Ex.: Degradê navalhado"
          value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} />

        <Campo rotulo="Descrição" placeholder="O que está incluso neste serviço?"
          value={form.descricao} onChange={(e) => setForm({ ...form, descricao: e.target.value })} />

        <div className="grid grid-cols-2 gap-3">
          <Selecao rotulo="Categoria" value={form.categoria} onChange={(e) => setForm({ ...form, categoria: e.target.value })}>
            {CATEGORIAS_SERVICO.map((c) => <option key={c.valor} value={c.valor}>{c.emoji} {c.rotulo}</option>)}
          </Selecao>
          <Selecao rotulo="Ícone" value={form.icone} onChange={(e) => setForm({ ...form, icone: e.target.value })}>
            {ICONES_DISPONIVEIS.map((i) => <option key={i} value={i}>{icone(i)} {i}</option>)}
          </Selecao>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Preço" required type="number" min="0" step="0.01" prefixo="R$"
            value={form.preco} onChange={(e) => setForm({ ...form, preco: e.target.value })} />
          <Campo rotulo="Duração" required type="number" min="5" step="5"
            dica="Em minutos — define o tamanho do encaixe na agenda."
            value={form.duracao_min} onChange={(e) => setForm({ ...form, duracao_min: e.target.value })} />
        </div>

        <Alternar ativo={!!form.destaque} aoMudar={(v) => setForm({ ...form, destaque: v })}
          rotulo="Mostrar em destaque" descricao="Aparece como 'mais pedido' na tela inicial do cliente." />

        <Alternar ativo={!!form.ativo} aoMudar={(v) => setForm({ ...form, ativo: v })}
          rotulo="Disponível para agendamento" descricao="Desative para tirar do app sem perder o histórico." />

        <Aviso>{erro}</Aviso>

        <div className="flex gap-3">
          {servico && (
            confirmandoExclusao ? (
              <Botao type="button" variante="perigo" onClick={excluir}>Confirmar exclusão</Botao>
            ) : (
              <Botao type="button" variante="contorno" onClick={() => setConfirmandoExclusao(true)}>Excluir</Botao>
            )
          )}
          <Botao type="submit" variante="ouro" blocos carregando={salvando}>
            {servico ? 'Salvar alterações' : 'Cadastrar serviço'}
          </Botao>
        </div>

        {servico && servico.barbeiros.length > 0 && (
          <p className="text-center text-xs text-zinc-600">
            Preço e duração por barbeiro são ajustados na tela <b>Barbeiros</b>.
          </p>
        )}
      </form>
    </Modal>
  );
}
