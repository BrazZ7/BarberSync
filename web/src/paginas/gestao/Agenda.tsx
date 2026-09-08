import { useCallback, useEffect, useMemo, useState } from 'react';
import { api, qs } from '../../lib/api';
import { dataExtenso, dinheiro, duracaoTexto, hojeISO, partes, somarDias } from '../../lib/formato';
import { PAGAMENTOS, STATUS_AGENDAMENTO, Icone } from '../../lib/icones';
import {
  Alternar, Avatar, Aviso, Botao, Campo, Cartao, Carregando, Etiqueta,
  Modal, Selecao, Titulo, Vazio, cx
} from '../../componentes/ui';
import type { Agendamento, Barbeiro, OpcaoHorario, Servico, StatusAgendamento } from '../../lib/tipos';

interface Bloqueio {
  id: number; barbeiro_id: number | null; inicio: string; fim: string;
  motivo: string | null; barbeiro_nome: string | null;
}

export function Agenda() {
  const [data, setData] = useState(hojeISO());
  const [barbeiroFiltro, setBarbeiroFiltro] = useState<string>('');
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [bloqueios, setBloqueios] = useState<Bloqueio[]>([]);
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [detalhe, setDetalhe] = useState<Agendamento | null>(null);
  const [novoAberto, setNovoAberto] = useState(false);
  const [bloqueioAberto, setBloqueioAberto] = useState(false);

  useEffect(() => {
    Promise.all([api.get<Barbeiro[]>('/barbeiros'), api.get<Servico[]>('/servicos')])
      .then(([b, s]) => { setBarbeiros(b); setServicos(s); })
      .catch((e) => setErro(e.message));
  }, []);

  const carregar = useCallback(() => {
    setCarregando(true);
    Promise.all([
      api.get<Agendamento[]>(`/agendamentos${qs({ de: data, ate: data, barbeiro_id: barbeiroFiltro })}`),
      api.get<Bloqueio[]>(`/agendamentos/bloqueios/lista${qs({ de: data, ate: data })}`)
    ])
      .then(([a, b]) => { setAgendamentos(a); setBloqueios(b); })
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, [data, barbeiroFiltro]);

  useEffect(carregar, [carregar]);

  const visiveis = barbeiroFiltro
    ? barbeiros.filter((b) => b.id === Number(barbeiroFiltro))
    : barbeiros;

  const totalDia = agendamentos
    .filter((a) => a.status === 'CONCLUIDO')
    .reduce((s, a) => s + a.total, 0);
  const previsto = agendamentos
    .filter((a) => !['CANCELADO', 'FALTOU'].includes(a.status))
    .reduce((s, a) => s + a.total, 0);

  async function mudarStatus(a: Agendamento, status: StatusAgendamento, pagamento?: string) {
    setErro('');
    try {
      await api.patch(`/agendamentos/${a.id}/status`, { status, pagamento });
      setDetalhe(null);
      carregar();
    } catch (e: any) {
      setErro(e.message);
    }
  }

  return (
    <div>
      <Titulo
        descricao={dataExtenso(data)}
        acao={
          <div className="flex flex-wrap gap-2">
            <Botao variante="contorno" onClick={() => setBloqueioAberto(true)}><Icone nome="bloqueio" tam={15} /> Bloquear horário</Botao>
            <Botao variante="ouro" onClick={() => setNovoAberto(true)}>+ Encaixar cliente</Botao>
          </div>
        }
      >
        Agenda
      </Titulo>

      {/* Navegacao de datas */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Botao variante="contorno" tamanho="sm" onClick={() => setData(somarDias(data, -1))} aria-label="Dia anterior"><Icone nome="esquerda" tam={15} /></Botao>
        <input
          type="date"
          value={data}
          onChange={(e) => setData(e.target.value || hojeISO())}
          className="rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md px-3 py-2 text-sm text-zinc-100 focus:border-ouro-500 focus:outline-none"
        />
        <Botao variante="contorno" tamanho="sm" onClick={() => setData(somarDias(data, 1))} aria-label="Próximo dia"><Icone nome="direita" tam={15} /></Botao>
        <Botao variante={data === hojeISO() ? 'ouro' : 'contorno'} tamanho="sm" onClick={() => setData(hojeISO())}>
          Hoje
        </Botao>

        <Selecao value={barbeiroFiltro} onChange={(e) => setBarbeiroFiltro(e.target.value)} className="ml-auto w-48">
          <option value="">Todos os barbeiros</option>
          {barbeiros.map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
        </Selecao>
      </div>

      {/* Resumo do dia */}
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Agendamentos</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{agendamentos.length}</p>
        </Cartao>
        <Cartao className="p-3.5">
          <p className="text-xs uppercase tracking-wide text-zinc-500">Previsto no dia</p>
          <p className="mt-1 text-xl font-bold text-zinc-50">{dinheiro(previsto)}</p>
        </Cartao>
        <Cartao className="border-ouro-500/40 bg-ouro-500/[0.07] p-3.5">
          <p className="text-xs uppercase tracking-wide text-ouro-500">Já concluído</p>
          <p className="mt-1 text-xl font-bold text-ouro-400">{dinheiro(totalDia)}</p>
        </Cartao>
      </div>

      <Aviso>{erro}</Aviso>

      {bloqueios.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {bloqueios.map((b) => (
            <Etiqueta key={b.id} className="border-rose-500/30 bg-rose-500/10 text-rose-300">
              <Icone nome="bloqueio" tam={13} /> {b.barbeiro_nome ?? 'Toda a barbearia'} · {partes(b.inicio).hora}–{partes(b.fim).hora}
              {b.motivo && ` · ${b.motivo}`}
              <button
                onClick={async () => { await api.delete(`/agendamentos/bloqueios/${b.id}`); carregar(); }}
                className="ml-1 text-rose-400 hover:text-rose-200"
                aria-label="Remover bloqueio"
              >×</button>
            </Etiqueta>
          ))}
        </div>
      )}

      {carregando ? (
        <Carregando />
      ) : agendamentos.length === 0 ? (
        <Vazio traco="calendario" titulo="Nenhum horário marcado neste dia"
          acao={<Botao variante="ouro" onClick={() => setNovoAberto(true)}>Encaixar cliente</Botao>} />
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {visiveis.map((b) => {
            const dele = agendamentos.filter((a) => a.barbeiro_id === b.id);
            return (
              <section key={b.id}>
                <div className="mb-2 flex items-center gap-2">
                  <Avatar nome={b.nome} foto={b.foto} cor={b.cor} tamanho="sm" />
                  <h2 className="flex-1 truncate text-sm font-semibold text-zinc-100">{b.apelido || b.nome}</h2>
                  <span className="text-xs text-zinc-500">{dele.length} horário(s)</span>
                </div>
                {dele.length === 0 ? (
                  <Cartao className="px-4 py-6 text-center text-xs text-zinc-600">Agenda livre</Cartao>
                ) : (
                  <div className="space-y-2">
                    {dele.map((a) => {
                      const st = STATUS_AGENDAMENTO[a.status];
                      return (
                        <Cartao key={a.id} aoClicar={() => setDetalhe(a)} className="p-3">
                          <div className="flex items-center gap-3">
                            <span className="w-11 shrink-0 text-sm font-bold text-ouro-400">{partes(a.inicio).hora}</span>
                            <Icone nome={a.servico.icone} tam={20} className="shrink-0 text-ouro-400" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-zinc-100">{a.cliente_nome}</p>
                              <p className="truncate text-xs text-zinc-500">
                                {a.servico.nome} · {duracaoTexto(a.servico.duracao_min)}
                                {a.cortesias.length > 0 && <Icone nome="refri" tam={12} className="ml-1.5 inline-block align-[-1px] text-ouro-500" />}
                              </p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="text-sm font-semibold text-zinc-200">{dinheiro(a.total)}</p>
                              <Etiqueta className={cx('mt-0.5', st.classe)} title={st.rotulo}><span className={cx('h-1.5 w-1.5 rounded-full', st.ponto)} /> {st.rotulo}</Etiqueta>
                            </div>
                          </div>
                        </Cartao>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <ModalDetalhe
        agendamento={detalhe}
        aoFechar={() => setDetalhe(null)}
        aoMudarStatus={mudarStatus}
      />

      <ModalNovo
        aberto={novoAberto}
        aoFechar={() => setNovoAberto(false)}
        data={data}
        barbeiros={barbeiros}
        servicos={servicos}
        aoCriar={() => { setNovoAberto(false); carregar(); }}
      />

      <ModalBloqueio
        aberto={bloqueioAberto}
        aoFechar={() => setBloqueioAberto(false)}
        data={data}
        barbeiros={barbeiros}
        aoCriar={() => { setBloqueioAberto(false); carregar(); }}
      />
    </div>
  );
}

// ------------------------------------------------------------------ detalhe

function ModalDetalhe({ agendamento, aoFechar, aoMudarStatus }: {
  agendamento: Agendamento | null;
  aoFechar: () => void;
  aoMudarStatus: (a: Agendamento, s: StatusAgendamento, pagamento?: string) => void;
}) {
  const [pagamento, setPagamento] = useState('DINHEIRO');
  if (!agendamento) return null;
  const a = agendamento;
  const st = STATUS_AGENDAMENTO[a.status];
  const encerrado = ['CONCLUIDO', 'CANCELADO', 'FALTOU'].includes(a.status);

  return (
    <Modal aberto aoFechar={aoFechar} titulo={`${partes(a.inicio).hora} · ${a.cliente_nome}`}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <Etiqueta className={st.classe}><span className={`h-1.5 w-1.5 rounded-full ${st.ponto}`} /> {st.rotulo}</Etiqueta>
          <Etiqueta className="border-white/10 text-zinc-500">
            {a.origem === 'CLIENTE' ? 'Pelo app' : 'Balcão'}
          </Etiqueta>
        </div>

        <Cartao className="divide-y divide-white/8">
          <Info rotulo="Serviço" valor={a.servico.nome} traco={a.servico.icone}
            extra={duracaoTexto(a.servico.duracao_min)} />
          <Info rotulo="Profissional" valor={a.barbeiro.apelido || a.barbeiro.nome} traco={a.barbeiro.foto || 'poste'} />
          <Info traco="calendario" rotulo="Horário" valor={`${partes(a.inicio).hora} – ${partes(a.fim).hora}`}
            extra={dataExtenso(partes(a.inicio).data)} />
          {a.cliente_tel && <Info traco="telefone" rotulo="Contato" valor={a.cliente_tel} />}
          {a.observacoes && <Info traco="nota" rotulo="Observações" valor={a.observacoes} />}
        </Cartao>

        {a.cortesias.length > 0 && (
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-400">Cortesias a entregar</p>
            <Cartao className="divide-y divide-white/8">
              {a.cortesias.map((c) => (
                <div key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                  <Icone nome={c.icone} tam={20} className="shrink-0 text-ouro-400" />
                  <span className="flex-1 text-sm text-zinc-200">{c.quantidade}× {c.nome}</span>
                  <span className="text-xs text-zinc-500">{c.preco === 0 ? 'grátis' : dinheiro(c.preco)}</span>
                  {c.entregue && <Etiqueta className="border-emerald-500/30 bg-emerald-500/10 text-emerald-300">entregue</Etiqueta>}
                </div>
              ))}
            </Cartao>
          </div>
        )}

        <div className="flex items-center justify-between rounded-xl border border-ouro-500/40 bg-ouro-500/[0.07] px-4 py-3">
          <span className="text-sm text-zinc-300">Total do atendimento</span>
          <span className="text-xl font-bold text-ouro-400">{dinheiro(a.total)}</span>
        </div>

        {!encerrado && (
          <div className="space-y-3 border-t border-white/8 pt-4">
            {a.status === 'CONFIRMADO' && (
              <Botao variante="escuro" blocos onClick={() => aoMudarStatus(a, 'EM_ATENDIMENTO')}>
                <Icone nome="poste" tam={16} /> Iniciar atendimento
              </Botao>
            )}

            <Selecao rotulo="Forma de pagamento" value={pagamento} onChange={(e) => setPagamento(e.target.value)}>
              {PAGAMENTOS.filter((p) => p.valor !== 'NA_RETIRADA').map((p) => (
                <option key={p.valor} value={p.valor}>{p.rotulo}</option>
              ))}
            </Selecao>

            <Botao variante="sucesso" blocos onClick={() => aoMudarStatus(a, 'CONCLUIDO', pagamento)}>
              <Icone nome="confere" tam={16} /> Concluir e registrar no caixa
            </Botao>

            <div className="flex gap-2">
              <Botao variante="contorno" blocos onClick={() => aoMudarStatus(a, 'FALTOU')}><Icone nome="bloqueio" tam={14} /> Não veio</Botao>
              <Botao variante="perigo" blocos onClick={() => aoMudarStatus(a, 'CANCELADO')}>Cancelar</Botao>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

function Info({ rotulo, valor, extra, traco }: { rotulo: string; valor: string; extra?: string; traco?: string }) {
  return (
    <div className="flex items-center justify-between gap-3 px-4 py-2.5">
      <span className="versal flex items-center gap-2 text-zinc-500">
        {traco && <Icone nome={traco} tam={15} />}{rotulo}
      </span>
      <span className="min-w-0 text-right">
        <span className="block truncate text-sm text-zinc-100">{valor}</span>
        {extra && <span className="block text-xs text-zinc-500">{extra}</span>}
      </span>
    </div>
  );
}

// ----------------------------------------------------------- novo encaixe

function ModalNovo({ aberto, aoFechar, data, barbeiros, servicos, aoCriar }: {
  aberto: boolean; aoFechar: () => void; data: string;
  barbeiros: Barbeiro[]; servicos: Servico[]; aoCriar: () => void;
}) {
  const [form, setForm] = useState({
    servico_id: '', barbeiro_id: '', data, hora: '', cliente_nome: '', cliente_tel: '', observacoes: ''
  });
  const [sugestoes, setSugestoes] = useState<string[]>([]);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { setForm((f) => ({ ...f, data })); }, [data, aberto]);

  // Mostra os horarios livres, mas o balcao pode digitar qualquer horario (encaixe).
  useEffect(() => {
    if (!form.servico_id || !form.data || !form.barbeiro_id) { setSugestoes([]); return; }
    api.get<{ opcoes: OpcaoHorario[] }>(
      `/agendamentos/disponibilidade${qs({ servico_id: form.servico_id, data: form.data, barbeiro_id: form.barbeiro_id })}`
    )
      .then((r) => setSugestoes(r.opcoes[0]?.horarios ?? []))
      .catch(() => setSugestoes([]));
  }, [form.servico_id, form.data, form.barbeiro_id]);

  const barbeirosAptos = useMemo(() => {
    if (!form.servico_id) return barbeiros;
    return barbeiros.filter((b) => b.servicos.some((s) => s.id === Number(form.servico_id)));
  }, [barbeiros, form.servico_id]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setEnviando(true);
    try {
      await api.post('/agendamentos', {
        servico_id: Number(form.servico_id),
        barbeiro_id: Number(form.barbeiro_id),
        data: form.data,
        hora: form.hora,
        cliente_nome: form.cliente_nome,
        cliente_tel: form.cliente_tel,
        observacoes: form.observacoes || null
      });
      setForm({ servico_id: '', barbeiro_id: '', data, hora: '', cliente_nome: '', cliente_tel: '', observacoes: '' });
      aoCriar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Encaixar cliente">
      <form onSubmit={enviar} className="space-y-4">
        <Campo rotulo="Nome do cliente" required placeholder="Quem vai ser atendido?"
          value={form.cliente_nome} onChange={(e) => setForm({ ...form, cliente_nome: e.target.value })} />
        <Campo rotulo="Telefone (opcional)" inputMode="tel" placeholder="(11) 99999-0000"
          value={form.cliente_tel} onChange={(e) => setForm({ ...form, cliente_tel: e.target.value })} />

        <Selecao rotulo="Serviço" required value={form.servico_id}
          onChange={(e) => setForm({ ...form, servico_id: e.target.value, barbeiro_id: '', hora: '' })}>
          <option value="">Selecione...</option>
          {servicos.map((s) => (
            <option key={s.id} value={s.id}>{s.nome} — {dinheiro(s.preco)} ({s.duracao_min}min)</option>
          ))}
        </Selecao>

        <Selecao rotulo="Barbeiro" required value={form.barbeiro_id}
          onChange={(e) => setForm({ ...form, barbeiro_id: e.target.value, hora: '' })}>
          <option value="">Selecione...</option>
          {barbeirosAptos.map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
        </Selecao>

        <div className="grid grid-cols-2 gap-3">
          <Campo rotulo="Data" type="date" required value={form.data}
            onChange={(e) => setForm({ ...form, data: e.target.value })} />
          <Campo rotulo="Hora" type="time" required value={form.hora}
            onChange={(e) => setForm({ ...form, hora: e.target.value })} />
        </div>

        {sugestoes.length > 0 && (
          <div>
            <p className="mb-2 text-xs uppercase tracking-wide text-zinc-500">Horários livres</p>
            <div className="rolagem-fina flex max-h-24 flex-wrap gap-1.5 overflow-y-auto">
              {sugestoes.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setForm({ ...form, hora: h })}
                  className={cx(
                    'rounded-lg border px-2.5 py-1 text-xs transition-colors',
                    form.hora === h ? 'border-ouro-500 bg-ouro-500 text-carvao-950' : 'border-white/10 text-zinc-300'
                  )}
                >
                  {h}
                </button>
              ))}
            </div>
          </div>
        )}

        <Campo rotulo="Observações" placeholder="Preferência, alergia, detalhe do corte..."
          value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} />

        <Aviso>{erro}</Aviso>
        <Botao type="submit" variante="ouro" blocos carregando={enviando}>Confirmar encaixe</Botao>
      </form>
    </Modal>
  );
}

// ------------------------------------------------------------------ bloqueio

function ModalBloqueio({ aberto, aoFechar, data, barbeiros, aoCriar }: {
  aberto: boolean; aoFechar: () => void; data: string; barbeiros: Barbeiro[]; aoCriar: () => void;
}) {
  const [form, setForm] = useState({ barbeiro_id: '', data, inicio: '12:00', fim: '13:00', motivo: '', diaTodo: false });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { setForm((f) => ({ ...f, data })); }, [data, aberto]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setEnviando(true);
    try {
      await api.post('/agendamentos/bloqueios', {
        barbeiro_id: form.barbeiro_id ? Number(form.barbeiro_id) : null,
        inicio: `${form.data}T${form.diaTodo ? '00:00' : form.inicio}`,
        fim: `${form.data}T${form.diaTodo ? '23:59' : form.fim}`,
        motivo: form.motivo || null
      });
      aoCriar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal aberto={aberto} aoFechar={aoFechar} titulo="Bloquear horário">
      <form onSubmit={enviar} className="space-y-4">
        <p className="text-sm text-zinc-400">
          Use para folgas, feriados, almoço extra ou manutenção. O período fica indisponível para agendamento.
        </p>

        <Selecao rotulo="Quem fica indisponível" value={form.barbeiro_id}
          onChange={(e) => setForm({ ...form, barbeiro_id: e.target.value })}>
          <option value="">Toda a barbearia</option>
          {barbeiros.map((b) => <option key={b.id} value={b.id}>{b.nome}</option>)}
        </Selecao>

        <Campo rotulo="Data" type="date" required value={form.data}
          onChange={(e) => setForm({ ...form, data: e.target.value })} />

        <Alternar
          ativo={form.diaTodo}
          aoMudar={(v) => setForm({ ...form, diaTodo: v })}
          rotulo="Dia inteiro"
          descricao="Bloqueia das 00:00 às 23:59"
        />

        {!form.diaTodo && (
          <div className="grid grid-cols-2 gap-3">
            <Campo rotulo="Das" type="time" required value={form.inicio}
              onChange={(e) => setForm({ ...form, inicio: e.target.value })} />
            <Campo rotulo="Até" type="time" required value={form.fim}
              onChange={(e) => setForm({ ...form, fim: e.target.value })} />
          </div>
        )}

        <Campo rotulo="Motivo (opcional)" placeholder="Folga, feriado, consulta..."
          value={form.motivo} onChange={(e) => setForm({ ...form, motivo: e.target.value })} />

        <Aviso>{erro}</Aviso>
        <Botao type="submit" variante="ouro" blocos carregando={enviando}>Bloquear</Botao>
      </form>
    </Modal>
  );
}
