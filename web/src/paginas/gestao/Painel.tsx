import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../../lib/api';
import { dataExtenso, dinheiro, hojeISO, partes, somarDias } from '../../lib/formato';
import { STATUS_AGENDAMENTO, Icone } from '../../lib/icones';
import { Aviso, Botao, Cartao, Carregando, Etiqueta, Selecao, Titulo, Vazio, cx } from '../../componentes/ui';
import type { Resumo } from '../../lib/tipos';

const PERIODOS = [
  { valor: '0', rotulo: 'Hoje' },
  { valor: '6', rotulo: 'Últimos 7 dias' },
  { valor: '29', rotulo: 'Últimos 30 dias' },
  { valor: '89', rotulo: 'Últimos 90 dias' }
];

export function Painel() {
  const [resumo, setResumo] = useState<Resumo | null>(null);
  const [periodo, setPeriodo] = useState('29');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    setCarregando(true);
    const ate = hojeISO();
    const de = somarDias(ate, -Number(periodo));
    api.get<Resumo>(`/painel/resumo${qs({ de, ate })}`)
      .then(setResumo)
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [periodo]);

  // A API devolve apenas os dias com movimento; preenchemos o resto com zero
  // para que o gráfico mostre a linha do tempo inteira do período escolhido.
  const serieDiaria = useMemo(() => {
    if (!resumo) return [];
    const porDia = new Map(resumo.faturamento_diario.map((d) => [d.dia, d.total]));
    const dias: Array<{ dia: string; total: number }> = [];
    for (let d = resumo.periodo.de; d <= resumo.periodo.ate; d = somarDias(d, 1)) {
      dias.push({ dia: d, total: porDia.get(d) ?? 0 });
    }
    return dias;
  }, [resumo]);

  if (carregando && !resumo) return <Carregando texto="Levantando os números..." />;
  if (!resumo) return <Aviso>{erro || 'Não foi possível carregar o painel.'}</Aviso>;

  const maiorDia = Math.max(1, ...serieDiaria.map((d) => d.total));

  return (
    <div>
      <Titulo
        descricao={dataExtenso(resumo.hoje.data)}
        acao={
          <Selecao value={periodo} onChange={(e) => setPeriodo(e.target.value)} className="w-48">
            {PERIODOS.map((p) => <option key={p.valor} value={p.valor}>{p.rotulo}</option>)}
          </Selecao>
        }
      >
        Painel
      </Titulo>

      <Aviso>{erro}</Aviso>

      {/* Indicadores principais */}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Indicador traco="moeda" rotulo="Faturamento do período" valor={dinheiro(resumo.receita.total)}
          detalhe={`Serviços ${dinheiro(resumo.receita.servicos)} · Loja ${dinheiro(resumo.receita.produtos)}`} destaque />
        <Indicador traco="tesoura" rotulo="Atendimentos concluídos" valor={String(resumo.receita.atendimentos)}
          detalhe={`Ticket médio ${dinheiro(resumo.receita.ticket_medio)}`} />
        <Indicador traco="calendario" rotulo="Agenda de hoje" valor={String(resumo.hoje.total)}
          detalhe={`${resumo.hoje.concluidos} concluídos · caixa de hoje ${dinheiro(resumo.hoje.receita)}`} />
        <Indicador traco="combo" rotulo="Satisfação"
          valor={resumo.avaliacoes.media ? `${resumo.avaliacoes.media} / 5` : '—'}
          detalhe={`${resumo.avaliacoes.qtd} avaliações · ${resumo.novos_clientes} clientes novos`} />
      </div>

      {/* Alerta de estoque */}
      {resumo.estoque_baixo.length > 0 && (
        <Cartao className="mt-4 border-amber-500/40 bg-amber-500/[0.07] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="flex items-center gap-2 font-semibold text-amber-300">
                <Icone nome="alerta" tam={16} /> {resumo.estoque_baixo.length} produto(s) no limite do estoque
              </p>
              <p className="mt-1 text-sm text-zinc-400">
                {resumo.estoque_baixo.slice(0, 5).map((p) => `${p.nome} (${p.estoque})`).join(' · ')}
                {resumo.estoque_baixo.length > 5 && ` e mais ${resumo.estoque_baixo.length - 5}`}
              </p>
            </div>
            <Link to="/gestao/produtos"><Botao variante="contorno" tamanho="sm">Repor estoque</Botao></Link>
          </div>
        </Cartao>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {/* Agenda de hoje */}
        <section className="lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold text-zinc-100">Agenda de hoje</h2>
            <Link to="/gestao/agenda" className="text-sm text-ouro-400 hover:underline">Abrir agenda</Link>
          </div>
          {resumo.hoje.agendamentos.length === 0 ? (
            <Vazio traco="calendario" titulo="Nenhum horário marcado hoje"
              descricao="Aproveite para repor o estoque ou revisar os preços." />
          ) : (
            <Cartao className="divide-y divide-white/8">
              {resumo.hoje.agendamentos.map((a) => {
                const st = STATUS_AGENDAMENTO[a.status];
                return (
                  <div key={a.id} className="flex items-center gap-3 px-4 py-3">
                    <span className="w-12 shrink-0 text-sm font-bold text-ouro-400">{partes(a.inicio).hora}</span>
                    <span className="h-9 w-1 shrink-0 rounded-full" style={{ background: a.barbeiro_cor }} aria-hidden />
                    <Icone nome={a.servico_icone} tam={20} className="shrink-0 text-ouro-400" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-zinc-100">{a.cliente_nome}</p>
                      <p className="truncate text-xs text-zinc-500">{a.servico_nome} · {a.barbeiro_nome}</p>
                    </div>
                    <span className="shrink-0 text-sm font-semibold text-zinc-300">{dinheiro(a.preco)}</span>
                    <Etiqueta className={cx('shrink-0', st.classe)}>{st.rotulo}</Etiqueta>
                  </div>
                );
              })}
            </Cartao>
          )}
        </section>

        {/* Desempenho por barbeiro */}
        <section>
          <h2 className="mb-3 font-semibold text-zinc-100">Por barbeiro</h2>
          <Cartao className="divide-y divide-white/8">
            {resumo.por_barbeiro.map((b) => (
              <div key={b.id} className="px-4 py-3">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: b.cor }} aria-hidden />
                  <span className="flex-1 truncate text-sm font-medium text-zinc-100">{b.nome}</span>
                  <span className="text-sm font-semibold text-zinc-200">{dinheiro(b.receita)}</span>
                </div>
                <p className="mt-1 pl-4.5 text-xs text-zinc-500">
                  {b.atendimentos} atendimentos · comissão {b.comissao_pct}% = {dinheiro(b.comissao)}
                </p>
              </div>
            ))}
          </Cartao>
        </section>
      </div>

      {/* Faturamento diario */}
      {serieDiaria.length > 1 && (
        <section className="mt-6">
          <h2 className="mb-3 font-semibold text-zinc-100">Faturamento por dia</h2>
          <Cartao className="p-4">
            <div className="rolagem-fina flex h-40 items-end gap-1 overflow-x-auto">
              {serieDiaria.map((d) => (
                <div key={d.dia} className="group flex h-full min-w-4 max-w-16 flex-1 flex-col items-center justify-end gap-1">
                  <span className="text-[10px] text-zinc-500 opacity-0 transition-opacity group-hover:opacity-100">
                    {dinheiro(d.total)}
                  </span>
                  <div className="flex w-full flex-1 items-end">
                    <div
                      className="w-full rounded-t bg-ouro-500/70 transition-colors group-hover:bg-ouro-500"
                      style={{ height: `${Math.max(3, (d.total / maiorDia) * 100)}%` }}
                      title={`${d.dia}: ${dinheiro(d.total)}`}
                    />
                  </div>
                  <span className="text-[9px] text-zinc-600">{d.dia.slice(8)}</span>
                </div>
              ))}
            </div>
          </Cartao>
        </section>
      )}

      {/* Rankings */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <Ranking titulo="Serviços mais vendidos" vazio="Nenhum atendimento concluído no período."
          itens={resumo.top_servicos.map((s) => ({ chave: s.nome, traco: s.icone, nome: s.nome, qtd: s.qtd, total: s.total }))} />
        <Ranking titulo="Produtos mais vendidos" vazio="Nenhum produto vendido no período."
          itens={resumo.top_produtos.map((p) => ({ chave: p.nome, traco: 'caixa', nome: p.nome, qtd: p.qtd, total: p.total }))} />
      </div>
    </div>
  );
}

function Indicador({ traco, rotulo, valor, detalhe, destaque }: {
  traco: string; rotulo: string; valor: string; detalhe?: string; destaque?: boolean;
}) {
  return (
    <Cartao destaque={destaque} className="p-4">
      <div className="flex items-start justify-between gap-3">
        <span className="versal text-zinc-500">{rotulo}</span>
        <Icone nome={traco} tam={18} className={destaque ? 'text-ouro-400' : 'text-aco-600'} />
      </div>
      <p className={cx('serifa mt-2 text-4xl leading-none tabular', destaque ? 'text-ouro-400' : 'text-zinc-50')}>{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-zinc-500">{detalhe}</p>}
    </Cartao>
  );
}

function Ranking({ titulo, itens, vazio }: {
  titulo: string;
  vazio: string;
  itens: Array<{ chave: string; traco: string; nome: string; qtd: number; total: number }>;
}) {
  const maior = Math.max(1, ...itens.map((i) => i.qtd));
  return (
    <section>
      <h2 className="mb-3 font-semibold text-zinc-100">{titulo}</h2>
      {itens.length === 0 ? (
        <Cartao className="px-4 py-8 text-center text-sm text-zinc-500">{vazio}</Cartao>
      ) : (
        <Cartao className="divide-y divide-white/8">
          {itens.map((i) => (
            <div key={i.chave} className="px-4 py-3">
              <div className="flex items-center gap-3">
                <Icone nome={i.traco} tam={19} className="shrink-0 text-ouro-400" />
                <span className="flex-1 truncate text-sm text-zinc-100">{i.nome}</span>
                <span className="text-sm font-semibold text-zinc-300">{dinheiro(i.total)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[.07]">
                  <div className="h-full rounded-full bg-ouro-500/70" style={{ width: `${(i.qtd / maior) * 100}%` }} />
                </div>
                <span className="w-10 text-right text-xs text-zinc-500">{i.qtd}×</span>
              </div>
            </div>
          ))}
        </Cartao>
      )}
    </section>
  );
}
