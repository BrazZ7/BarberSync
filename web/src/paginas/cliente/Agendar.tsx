import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { api, qs } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useConfig } from '../../lib/useConfig';
import { dataCurta, dataExtenso, dinheiro, duracaoTexto, hojeISO, somarDias } from '../../lib/formato';
import { CATEGORIAS_SERVICO, Icone } from '../../lib/icones';
import { Avatar, Aviso, Botao, Cartao, Carregando, Etiqueta, cx, Vazio } from '../../componentes/ui';
import type { Agendamento, OpcaoHorario, Produto, Servico } from '../../lib/tipos';

const RASCUNHO = 'barbersync.rascunho-agendamento';

interface Escolha {
  servicoId: number | null;
  barbeiroId: number | null;
  data: string | null;
  hora: string | null;
  cortesias: Record<number, number>;
  observacoes: string;
}

const VAZIA: Escolha = { servicoId: null, barbeiroId: null, data: null, hora: null, cortesias: {}, observacoes: '' };

const PASSOS = ['Serviço', 'Profissional', 'Horário', 'Cortesia', 'Confirmar'];

/** Descobre em qual etapa o assistente deve abrir a partir do que ja foi escolhido. */
function primeiroPassoPendente(e: Escolha) {
  if (!e.servicoId) return 0;
  if (!e.barbeiroId) return 1;
  if (!e.data || !e.hora) return 2;
  return 4;
}


export function Agendar() {
  const { usuario } = useAuth();
  const config = useConfig();
  const navegar = useNavigate();
  const [params] = useSearchParams();

  const [escolha, setEscolha] = useState<Escolha>(() => {
    try {
      const salvo = sessionStorage.getItem(RASCUNHO);
      if (salvo) return { ...VAZIA, ...JSON.parse(salvo) };
    } catch { /* sem rascunho */ }
    return { ...VAZIA, servicoId: Number(params.get('servico')) || null, barbeiroId: Number(params.get('barbeiro')) || null };
  });

  // Quem volta do login (ou reabre a pagina) retoma de onde parou, sem refazer o caminho.
  const [passo, setPasso] = useState(() => primeiroPassoPendente(escolha));

  const [servicos, setServicos] = useState<Servico[]>([]);
  const [cortesias, setCortesias] = useState<Produto[]>([]);
  const [calendario, setCalendario] = useState<Array<{ data: string; vagas: number }>>([]);
  const [opcoes, setOpcoes] = useState<OpcaoHorario[]>([]);
  const [carregandoBase, setCarregandoBase] = useState(true);
  const [carregandoHorarios, setCarregandoHorarios] = useState(false);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmado, setConfirmado] = useState<Agendamento | null>(null);
  const [categoria, setCategoria] = useState<string>('TODOS');

  useEffect(() => {
    try { sessionStorage.setItem(RASCUNHO, JSON.stringify(escolha)); } catch { /* ignora */ }
  }, [escolha]);

  useEffect(() => {
    Promise.all([
      api.get<Servico[]>('/servicos'),
      api.get<Produto[]>('/produtos?cortesia=1')
    ])
      .then(([s, c]) => { setServicos(s); setCortesias(c); })
      .catch((e) => setErro(e.message))
      .finally(() => setCarregandoBase(false));
  }, []);

  const servico = useMemo(() => servicos.find((s) => s.id === escolha.servicoId) ?? null, [servicos, escolha.servicoId]);

  // Calendario de vagas: recalculado a cada troca de serviço ou profissional.
  useEffect(() => {
    if (!escolha.servicoId) { setCalendario([]); return; }
    api.get<Array<{ data: string; vagas: number }>>(
      `/agendamentos/calendario${qs({ servico_id: escolha.servicoId, barbeiro_id: escolha.barbeiroId })}`
    ).then(setCalendario).catch(() => setCalendario([]));
  }, [escolha.servicoId, escolha.barbeiroId]);

  // Horarios do dia escolhido.
  useEffect(() => {
    if (!escolha.servicoId || !escolha.data) { setOpcoes([]); return; }
    setCarregandoHorarios(true);
    api.get<{ opcoes: OpcaoHorario[] }>(
      `/agendamentos/disponibilidade${qs({ servico_id: escolha.servicoId, data: escolha.data, barbeiro_id: escolha.barbeiroId })}`
    )
      .then((r) => setOpcoes(r.opcoes))
      .catch((e) => { setOpcoes([]); setErro(e.message); })
      .finally(() => setCarregandoHorarios(false));
  }, [escolha.servicoId, escolha.data, escolha.barbeiroId]);

  const alterar = useCallback((patch: Partial<Escolha>) => setEscolha((a) => ({ ...a, ...patch })), []);

  const barbeirosDoServico = servico?.barbeiros ?? [];
  const barbeiroEscolhido = barbeirosDoServico.find((b) => b.id === escolha.barbeiroId) ?? null;

  // Depois de escolher o horario sabemos exatamente qual profissional atende.
  const opcaoAtiva = useMemo(
    () => opcoes.find((o) => o.barbeiro.id === escolha.barbeiroId) ?? null,
    [opcoes, escolha.barbeiroId]
  );

  const precoServico = opcaoAtiva?.preco ?? barbeiroEscolhido?.preco ?? servico?.preco ?? 0;
  const duracao = opcaoAtiva?.duracao_min ?? barbeiroEscolhido?.duracao_min ?? servico?.duracao_min ?? 0;

  const itensCortesia = Object.entries(escolha.cortesias)
    .map(([id, qtd]) => ({ produto: cortesias.find((c) => c.id === Number(id))!, quantidade: qtd }))
    .filter((i) => i.produto && i.quantidade > 0);
  const totalCortesias = itensCortesia.reduce((s, i) => s + i.produto.cortesia_preco * i.quantidade, 0);
  const gratuitasEscolhidas = itensCortesia
    .filter((i) => i.produto.cortesia_preco === 0)
    .reduce((s, i) => s + i.quantidade, 0);
  const limiteGratis = config?.cortesia_gratis_limite ?? 1;

  const podeAvancar = [
    !!escolha.servicoId,
    !!escolha.barbeiroId || barbeirosDoServico.length === 0,
    !!escolha.data && !!escolha.hora,
    gratuitasEscolhidas <= limiteGratis,
    true
  ][passo];

  async function confirmar() {
    if (!usuario) {
      navegar('/entrar', { state: { de: '/agendar' } });
      return;
    }
    setErro('');
    setEnviando(true);
    try {
      const criado = await api.post<Agendamento>('/agendamentos', {
        servico_id: escolha.servicoId,
        barbeiro_id: escolha.barbeiroId,
        data: escolha.data,
        hora: escolha.hora,
        observacoes: escolha.observacoes || null,
        cortesias: itensCortesia.map((i) => ({ produto_id: i.produto.id, quantidade: i.quantidade }))
      });
      setConfirmado(criado);
      try { sessionStorage.removeItem(RASCUNHO); } catch { /* ignora */ }
    } catch (e: any) {
      setErro(e.message);
      // Se o horario foi tomado, voltamos para a etapa de horarios com a lista atualizada.
      if (e.status === 409) { setPasso(2); alterar({ hora: null }); }
    } finally {
      setEnviando(false);
    }
  }

  if (carregandoBase) return <Carregando texto="Buscando os cortes disponíveis..." />;

  if (confirmado) return <Comprovante agendamento={confirmado} aoFinalizar={() => navegar('/meus-agendamentos')} />;

  return (
    <div className="mx-auto max-w-2xl">
      {/* Trilha de progresso */}
      <ol className="mb-7 flex items-center gap-1">
        {PASSOS.map((p, i) => (
          <li key={p} className="flex flex-1 items-center gap-1">
            <button
              type="button"
              onClick={() => i < passo && setPasso(i)}
              disabled={i > passo}
              className={cx(
                'flex w-full flex-col items-center gap-1.5 rounded-lg py-1 transition-opacity',
                i > passo && 'cursor-default opacity-40'
              )}
            >
              <span className={cx(
                'flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors',
                i < passo ? 'bg-ouro-500 text-carvao-950'
                  : i === passo ? 'bg-ouro-500/20 text-ouro-400 ring-2 ring-ouro-500'
                  : 'bg-white/[.07] text-zinc-600'
              )}>
                {i < passo ? <Icone nome="confere" tam={13} strokeWidth={2.4} /> : i + 1}
              </span>
              <span className={cx('hidden text-[11px] sm:block', i === passo ? 'text-ouro-400' : 'text-zinc-500')}>
                {p}
              </span>
            </button>
          </li>
        ))}
      </ol>

      <Aviso>{erro}</Aviso>

      <div className="mt-4 space-y-4">
        {/* PASSO 1 — servico */}
        {passo === 0 && (
          <section className="surgir">
            <h2 className="mb-1 text-xl font-bold text-zinc-50">O que você vai fazer hoje?</h2>
            <p className="mb-4 text-sm text-zinc-400">Escolha o serviço. Os preços variam conforme o profissional.</p>

            <div className="rolagem-fina -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1">
              {[{ valor: 'TODOS', rotulo: 'Todos', traco: 'poste' }, ...CATEGORIAS_SERVICO].map((c) => (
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

            <div className="grid gap-2.5">
              {servicos
                .filter((s) => categoria === 'TODOS' || s.categoria === categoria)
                .map((s) => {
                  const precos = s.barbeiros.length ? s.barbeiros.map((b) => b.preco ?? s.preco) : [s.preco];
                  const min = Math.min(...precos);
                  const max = Math.max(...precos);
                  const ativo = escolha.servicoId === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => { alterar({ servicoId: s.id, barbeiroId: null, data: null, hora: null }); setPasso(1); }}
                      className={cx(
                        'flex w-full items-start gap-4 rounded-2xl border p-4 text-left transition-colors',
                        ativo ? 'border-ouro-500 bg-ouro-500/10' : 'border-white/10 bg-white/[.04] backdrop-blur-md hover:border-white/18'
                      )}
                    >
                      <Icone nome={s.icone} tam={28} className="mt-0.5 shrink-0 text-ouro-400" />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-zinc-50">{s.nome}</span>
                        {s.descricao && <span className="mt-0.5 block text-sm text-zinc-500">{s.descricao}</span>}
                        <span className="mt-1.5 block text-sm">
                          <span className="font-semibold text-ouro-400">
                            {min === max ? dinheiro(min) : `${dinheiro(min)} – ${dinheiro(max)}`}
                          </span>
                          <span className="text-zinc-600"> · {duracaoTexto(s.duracao_min)}</span>
                        </span>
                      </span>
                    </button>
                  );
                })}
            </div>
          </section>
        )}

        {/* PASSO 2 — barbeiro */}
        {passo === 1 && servico && (
          <section className="surgir">
            <h2 className="mb-1 text-xl font-bold text-zinc-50">Com quem você quer cortar?</h2>
            <p className="mb-4 text-sm text-zinc-400">Cada profissional pode ter preço e duração próprios.</p>

            {barbeirosDoServico.length === 0 ? (
              <Vazio traco="bloqueio" titulo="Nenhum profissional disponível" descricao="Volte e escolha outro serviço." />
            ) : (
              <div className="grid gap-2.5">
                {barbeirosDoServico.map((b) => {
                  const ativo = escolha.barbeiroId === b.id;
                  return (
                    <button
                      key={b.id}
                      onClick={() => { alterar({ barbeiroId: b.id, hora: null }); setPasso(2); }}
                      className={cx(
                        'flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition-colors',
                        ativo ? 'border-ouro-500 bg-ouro-500/10' : 'border-white/10 bg-white/[.04] backdrop-blur-md hover:border-white/18'
                      )}
                    >
                      <Avatar nome={b.nome} foto={b.foto} cor={b.cor} />
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-zinc-50">{b.apelido || b.nome}</span>
                        <span className="block text-sm text-zinc-500">{duracaoTexto(b.duracao_min ?? servico.duracao_min)}</span>
                      </span>
                      <span className="text-right font-semibold text-ouro-400">{dinheiro(b.preco ?? servico.preco)}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {/* PASSO 3 — data e hora */}
        {passo === 2 && (
          <section className="surgir">
            <h2 className="mb-1 text-xl font-bold text-zinc-50">Quando fica bom pra você?</h2>
            <p className="mb-4 text-sm text-zinc-400">
              Só aparecem os horários realmente livres de {barbeiroEscolhido?.apelido || barbeiroEscolhido?.nome}.
            </p>

            <CalendarioTiras
              dias={calendario}
              selecionado={escolha.data}
              aoEscolher={(d) => alterar({ data: d, hora: null })}
            />

            {escolha.data && (
              <div className="mt-5">
                <p className="mb-3 text-sm font-medium text-zinc-300">{dataExtenso(escolha.data)}</p>
                {carregandoHorarios ? (
                  <Carregando texto="Verificando horários..." />
                ) : opcoes.length === 0 || opcoes.every((o) => o.horarios.length === 0) ? (
                  <Vazio
                    traco="calendario"
                    titulo="Nenhum horário livre neste dia"
                    descricao="Escolha outra data ou outro profissional."
                  />
                ) : (
                  <div className="space-y-5">
                    {opcoes.filter((o) => o.horarios.length > 0).map((o) => (
                      <div key={o.barbeiro.id}>
                        <div className="mb-2 flex items-center gap-2">
                          <Avatar nome={o.barbeiro.nome} foto={o.barbeiro.foto} cor={o.barbeiro.cor} tamanho="sm" />
                          <span className="text-sm font-medium text-zinc-200">{o.barbeiro.apelido || o.barbeiro.nome}</span>
                          <span className="text-xs text-zinc-500">· {dinheiro(o.preco)} · {duracaoTexto(o.duracao_min)}</span>
                        </div>
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                          {o.horarios.map((h) => {
                            const ativo = escolha.hora === h && escolha.barbeiroId === o.barbeiro.id;
                            return (
                              <button
                                key={h}
                                onClick={() => alterar({ hora: h, barbeiroId: o.barbeiro.id })}
                                className={cx(
                                  'rounded-xl border py-2.5 text-sm font-medium transition-colors',
                                  ativo
                                    ? 'border-ouro-500 bg-ouro-500 text-carvao-950'
                                    : 'border-white/10 bg-white/[.04] backdrop-blur-md text-zinc-200 hover:border-ouro-500/60'
                                )}
                              >
                                {h}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* PASSO 4 — cortesia */}
        {passo === 3 && (
          <section className="surgir">
            <h2 className="mb-1 text-xl font-bold text-zinc-50">Quer algo pra quando chegar?</h2>
            <p className="mb-4 text-sm text-zinc-400">
              Deixamos separado para você. {limiteGratis > 0
                ? `Até ${limiteGratis} cortesia grátis por atendimento — as demais entram na conta.`
                : 'Os itens entram na conta do atendimento.'}
            </p>

            {cortesias.length === 0 ? (
              <Vazio traco="refri" titulo="Sem cortesias no momento" descricao="Você pode seguir para a confirmação." />
            ) : (
              <div className="grid gap-2.5 sm:grid-cols-2">
                {cortesias.map((c) => {
                  const qtd = escolha.cortesias[c.id] ?? 0;
                  const gratis = c.cortesia_preco === 0;
                  const bloqueado = gratis && qtd === 0 && gratuitasEscolhidas >= limiteGratis;
                  return (
                    <div
                      key={c.id}
                      className={cx(
                        'flex items-center gap-3 rounded-2xl border p-3.5 transition-colors',
                        qtd > 0 ? 'border-ouro-500 bg-ouro-500/10' : 'border-white/10 bg-white/[.04] backdrop-blur-md',
                        bloqueado && 'opacity-45'
                      )}
                    >
                      <Icone nome={c.icone} tam={23} className="shrink-0 text-ouro-400" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-zinc-100">{c.nome}</p>
                        <p className="text-xs">
                          {gratis
                            ? <span className="font-semibold text-emerald-400">Cortesia grátis</span>
                            : <span className="text-ouro-400">+ {dinheiro(c.cortesia_preco)}</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          aria-label={`Diminuir ${c.nome}`}
                          disabled={qtd === 0}
                          onClick={() => alterar({ cortesias: { ...escolha.cortesias, [c.id]: Math.max(0, qtd - 1) } })}
                          className="h-8 w-8 rounded-lg border border-white/10 text-zinc-300 disabled:opacity-30"
                        >−</button>
                        <span className="w-6 text-center text-sm font-semibold text-zinc-100">{qtd}</span>
                        <button
                          aria-label={`Aumentar ${c.nome}`}
                          disabled={bloqueado || qtd >= Math.min(3, c.estoque)}
                          onClick={() => alterar({ cortesias: { ...escolha.cortesias, [c.id]: qtd + 1 } })}
                          className="h-8 w-8 rounded-lg border border-white/10 text-zinc-300 disabled:opacity-30"
                        >+</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {gratuitasEscolhidas > limiteGratis && (
              <div className="mt-4"><Aviso>Você escolheu {gratuitasEscolhidas} cortesias grátis, mas o limite é {limiteGratis}.</Aviso></div>
            )}
          </section>
        )}

        {/* PASSO 5 — confirmacao */}
        {passo === 4 && servico && escolha.data && escolha.hora && (
          <section className="surgir">
            <h2 className="mb-4 text-xl font-bold text-zinc-50">Confere se está tudo certo</h2>

            <Cartao className="divide-y divide-white/8">
              <Linha traco={servico.icone} rotulo="Serviço" valor={servico.nome} extra={duracaoTexto(duracao)} />
              <Linha
                traco={barbeiroEscolhido?.foto || 'poste'}
                rotulo="Profissional"
                valor={barbeiroEscolhido?.apelido || barbeiroEscolhido?.nome || '—'}
              />
              <Linha traco="calendario" rotulo="Data" valor={dataExtenso(escolha.data)} extra={`às ${escolha.hora}`} />
              {itensCortesia.length > 0 && (
                <Linha
                  traco="refri"
                  rotulo="Cortesias"
                  valor={itensCortesia.map((i) => `${i.quantidade}× ${i.produto.nome}`).join(', ')}
                  extra={totalCortesias > 0 ? `+ ${dinheiro(totalCortesias)}` : 'grátis'}
                />
              )}
            </Cartao>

            <textarea
              value={escolha.observacoes}
              onChange={(e) => alterar({ observacoes: e.target.value })}
              placeholder="Alguma observação para o barbeiro? (opcional)"
              className="mt-3 w-full rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-ouro-500 focus:outline-none"
              rows={2}
            />

            <div className="mt-4 rounded-2xl border border-ouro-500/40 bg-ouro-500/[0.07] p-4">
              <div className="flex items-center justify-between text-sm text-zinc-400">
                <span>Serviço</span><span>{dinheiro(precoServico)}</span>
              </div>
              {totalCortesias > 0 && (
                <div className="mt-1 flex items-center justify-between text-sm text-zinc-400">
                  <span>Cortesias</span><span>{dinheiro(totalCortesias)}</span>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-ouro-500/20 pt-3">
                <span className="font-medium text-zinc-200">Total a pagar no salão</span>
                <span className="text-xl font-bold text-ouro-400">{dinheiro(precoServico + totalCortesias)}</span>
              </div>
            </div>

            {!usuario && (
              <div className="mt-4">
                <Aviso tipo="info">Falta só entrar na sua conta para confirmar. Suas escolhas ficam guardadas.</Aviso>
              </div>
            )}

            {config && (
              <p className="mt-3 text-center text-xs text-zinc-600">
                Cancelamento gratuito pelo app até {config.cancelamento_horas}h antes do horário.
              </p>
            )}
          </section>
        )}
      </div>

      {/* Navegacao entre passos */}
      <div className="sticky bottom-20 mt-6 flex gap-3 md:bottom-4">
        {passo > 0 && (
          <Botao variante="contorno" tamanho="lg" onClick={() => setPasso(passo - 1)}>Voltar</Botao>
        )}
        {passo < 4 ? (
          <Botao variante="ouro" tamanho="lg" blocos disabled={!podeAvancar} onClick={() => setPasso(passo + 1)}>
            Continuar
          </Botao>
        ) : (
          <Botao variante="ouro" tamanho="lg" blocos carregando={enviando} onClick={confirmar}>
            {usuario ? 'Confirmar agendamento' : 'Entrar e confirmar'}
          </Botao>
        )}
      </div>
    </div>
  );
}

function Linha({ traco, rotulo, valor, extra }: { traco: string; rotulo: string; valor: string; extra?: string }) {
  return (
    <div className="flex items-center gap-3.5 px-4 py-3.5">
      <Icone nome={traco} tam={20} className="shrink-0 text-aco-400" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] uppercase tracking-wide text-zinc-500">{rotulo}</p>
        <p className="font-medium text-zinc-100">{valor}</p>
      </div>
      {extra && <span className="shrink-0 text-sm text-zinc-400">{extra}</span>}
    </div>
  );
}

/** Tira horizontal de dias com contagem de vagas — leitura imediata do que está livre. */
function CalendarioTiras({ dias, selecionado, aoEscolher }: {
  dias: Array<{ data: string; vagas: number }>;
  selecionado: string | null;
  aoEscolher: (data: string) => void;
}) {
  const hoje = hojeISO();
  const amanha = somarDias(hoje, 1);

  if (dias.length === 0) return <Carregando texto="Montando o calendário..." />;

  return (
    <div className="rolagem-fina -mx-4 flex gap-2 overflow-x-auto px-4 pb-2">
      {dias.map((d) => {
        const ativo = selecionado === d.data;
        const cheio = d.vagas === 0;
        return (
          <button
            key={d.data}
            disabled={cheio}
            onClick={() => aoEscolher(d.data)}
            className={cx(
              'w-[86px] shrink-0 rounded-2xl border px-2 py-3 text-center transition-colors',
              ativo ? 'border-ouro-500 bg-ouro-500 text-carvao-950'
                : cheio ? 'cursor-not-allowed border-white/8 bg-black/25 text-zinc-700'
                : 'border-white/10 bg-white/[.04] backdrop-blur-md text-zinc-200 hover:border-ouro-500/60'
            )}
          >
            <span className="block text-[11px] uppercase tracking-wide opacity-70">
              {d.data === hoje ? 'Hoje' : d.data === amanha ? 'Amanhã' : dataCurta(d.data).split(' ')[0]}
            </span>
            <span className="mt-0.5 block text-lg font-bold">{d.data.slice(8)}</span>
            <span className={cx('mt-0.5 block text-[11px]', ativo ? 'opacity-80' : cheio ? '' : 'text-emerald-400')}>
              {cheio ? 'lotado' : `${d.vagas} vagas`}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function Comprovante({ agendamento, aoFinalizar }: { agendamento: Agendamento; aoFinalizar: () => void }) {
  const [data, hora] = agendamento.inicio.split('T');
  return (
    <div className="mx-auto max-w-md py-8 text-center">
      <div className="vidro-latao surgir mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full text-ouro-400">
        <Icone nome="confere" tam={34} strokeWidth={1.6} />
      </div>
      <h1 className="text-2xl font-bold text-zinc-50">Horário confirmado!</h1>
      <p className="mt-2 text-sm text-zinc-400">Te esperamos na barbearia. Chegue com 5 minutos de antecedência.</p>

      <Cartao className="mt-6 divide-y divide-white/8 text-left">
        <Linha traco={agendamento.servico.icone} rotulo="Serviço" valor={agendamento.servico.nome} />
        <Linha traco={agendamento.barbeiro.foto || 'poste'} rotulo="Profissional"
          valor={agendamento.barbeiro.apelido || agendamento.barbeiro.nome} />
        <Linha traco="calendario" rotulo="Quando" valor={dataExtenso(data)} extra={`às ${hora}`} />
        {agendamento.cortesias.length > 0 && (
          <Linha traco="refri" rotulo="Separamos para você"
            valor={agendamento.cortesias.map((c) => `${c.quantidade}× ${c.nome}`).join(', ')} />
        )}
        <div className="flex items-center justify-between px-4 py-3.5">
          <span className="font-medium text-zinc-200">Total no salão</span>
          <span className="text-xl font-bold text-ouro-400">{dinheiro(agendamento.total)}</span>
        </div>
      </Cartao>

      <div className="mt-6 flex flex-col gap-2.5">
        <Botao variante="ouro" tamanho="lg" blocos onClick={aoFinalizar}>Ver meus agendamentos</Botao>
        <Etiqueta className="mx-auto border-white/10 text-zinc-500">
          Código do agendamento: #{agendamento.id}
        </Etiqueta>
      </div>
    </div>
  );
}
