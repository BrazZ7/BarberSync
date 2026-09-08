import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { dataExtenso, dinheiro, duracaoTexto, partes } from '../../lib/formato';
import { STATUS_AGENDAMENTO, Icone } from '../../lib/icones';
import { Avatar, Aviso, Botao, Cartao, Carregando, Etiqueta, Modal, Vazio, cx } from '../../componentes/ui';
import type { Agendamento, Pedido } from '../../lib/tipos';

export function MeusAgendamentos() {
  const [agendamentos, setAgendamentos] = useState<Agendamento[]>([]);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [aba, setAba] = useState<'horarios' | 'compras'>('horarios');
  const [cancelando, setCancelando] = useState<Agendamento | null>(null);
  const [avaliando, setAvaliando] = useState<Agendamento | null>(null);

  const carregar = useCallback(() => {
    setCarregando(true);
    Promise.all([api.get<Agendamento[]>('/agendamentos/meus'), api.get<Pedido[]>('/pedidos/meus')])
      .then(([a, p]) => { setAgendamentos(a); setPedidos(p); })
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(carregar, [carregar]);

  async function cancelar(a: Agendamento) {
    setErro('');
    try {
      await api.delete(`/agendamentos/${a.id}`);
      setCancelando(null);
      carregar();
    } catch (e: any) {
      setErro(e.message);
      setCancelando(null);
    }
  }

  if (carregando) return <Carregando />;

  const futuros = agendamentos.filter((a) => a.futuro && ['CONFIRMADO', 'EM_ATENDIMENTO'].includes(a.status));
  const passados = agendamentos.filter((a) => !futuros.includes(a));

  return (
    <div>
      <h1 className="mb-5 text-2xl font-bold text-zinc-50">Meus agendamentos</h1>

      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md p-1">
        {([['horarios', `Horários (${agendamentos.length})`], ['compras', `Compras (${pedidos.length})`]] as const).map(([v, r]) => (
          <button
            key={v}
            onClick={() => setAba(v)}
            className={cx(
              'rounded-lg py-2 text-sm font-medium transition-colors',
              aba === v ? 'bg-ouro-500 text-carvao-950' : 'text-zinc-400 hover:text-zinc-100'
            )}
          >
            {r}
          </button>
        ))}
      </div>

      <Aviso>{erro}</Aviso>

      {aba === 'horarios' ? (
        agendamentos.length === 0 ? (
          <Vazio
            traco="calendario"
            titulo="Você ainda não tem agendamentos"
            descricao="Escolha um corte e reserve seu horário em poucos toques."
            acao={<Link to="/agendar"><Botao variante="ouro">Agendar agora</Botao></Link>}
          />
        ) : (
          <div className="space-y-6">
            {futuros.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ouro-500">Próximos</h2>
                <div className="space-y-3">
                  {futuros.map((a) => (
                    <CartaoAgendamento key={a.id} a={a} destaque aoCancelar={() => setCancelando(a)} />
                  ))}
                </div>
              </section>
            )}
            {passados.length > 0 && (
              <section>
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-zinc-500">Histórico</h2>
                <div className="space-y-3">
                  {passados.map((a) => (
                    <CartaoAgendamento key={a.id} a={a} aoAvaliar={() => setAvaliando(a)} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )
      ) : pedidos.length === 0 ? (
        <Vazio
          traco="sacola"
          titulo="Nenhuma compra ainda"
          descricao="Confira as pomadas, shampoos e perfumes da casa."
          acao={<Link to="/loja"><Botao variante="ouro">Ir para a loja</Botao></Link>}
        />
      ) : (
        <div className="space-y-3">
          {pedidos.map((p) => (
            <Cartao key={p.id} className="p-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-semibold text-zinc-50">Pedido #{p.id}</p>
                  <p className="text-xs text-zinc-500">
                    {new Date(p.criado_em.replace(' ', 'T')).toLocaleDateString('pt-BR')} · {p.pagamento}
                  </p>
                  <ul className="mt-2 space-y-0.5 text-sm text-zinc-400">
                    {p.itens.map((i) => (
                      <li key={i.id}>{i.quantidade}× {i.nome} — {dinheiro(i.preco_unit * i.quantidade)}</li>
                    ))}
                  </ul>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-bold text-ouro-400">{dinheiro(p.total)}</p>
                  <Etiqueta className={cx(
                    'mt-1',
                    p.status === 'ENTREGUE' ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
                      : p.status === 'CANCELADO' ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                      : 'border-sky-500/30 bg-sky-500/10 text-sky-300'
                  )}>
                    {p.status === 'AGUARDANDO' ? 'Aguardando retirada' : p.status.toLowerCase()}
                  </Etiqueta>
                </div>
              </div>
            </Cartao>
          ))}
        </div>
      )}

      {/* Confirmacao de cancelamento */}
      <Modal aberto={!!cancelando} aoFechar={() => setCancelando(null)} titulo="Cancelar agendamento">
        {cancelando && (
          <div>
            <p className="text-sm text-zinc-300">
              Tem certeza que quer cancelar <b className="text-zinc-50">{cancelando.servico.nome}</b> em{' '}
              {dataExtenso(partes(cancelando.inicio).data)} às {partes(cancelando.inicio).hora}?
            </p>
            <p className="mt-2 text-xs text-zinc-500">O horário volta a ficar disponível para outros clientes.</p>
            <div className="mt-6 flex gap-3">
              <Botao variante="contorno" blocos onClick={() => setCancelando(null)}>Manter horário</Botao>
              <Botao variante="perigo" blocos onClick={() => cancelar(cancelando)}>Sim, cancelar</Botao>
            </div>
          </div>
        )}
      </Modal>

      <ModalAvaliacao
        agendamento={avaliando}
        aoFechar={() => setAvaliando(null)}
        aoEnviar={() => { setAvaliando(null); carregar(); }}
      />
    </div>
  );
}

function CartaoAgendamento({ a, destaque, aoCancelar, aoAvaliar }: {
  a: Agendamento; destaque?: boolean; aoCancelar?: () => void; aoAvaliar?: () => void;
}) {
  const { data, hora } = partes(a.inicio);
  const st = STATUS_AGENDAMENTO[a.status];

  return (
    <Cartao className={cx('p-4', destaque && 'border-ouro-500/40 bg-ouro-500/[0.06]')}>
      <div className="flex items-start gap-4">
        <Icone nome={a.servico.icone} tam={28} className="mt-0.5 shrink-0 text-ouro-400" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-zinc-50">{a.servico.nome}</h3>
            <Etiqueta className={st.classe}><span className={`h-1.5 w-1.5 rounded-full ${st.ponto}`} /> {st.rotulo}</Etiqueta>
          </div>
          <p className="mt-1 text-sm text-zinc-400">
            {dataExtenso(data)} · <b className="text-zinc-200">{hora}</b> · {duracaoTexto(a.servico.duracao_min)}
          </p>
          <div className="mt-2 flex items-center gap-2">
            <Avatar nome={a.barbeiro.nome} foto={a.barbeiro.foto} cor={a.barbeiro.cor} tamanho="sm" />
            <span className="text-sm text-zinc-400">com {a.barbeiro.apelido || a.barbeiro.nome}</span>
          </div>

          {a.cortesias.length > 0 && (
            <p className="mt-2 rounded-lg bg-black/25 px-3 py-2 text-xs text-zinc-400">
              <Icone nome="refri" tam={14} className="mr-1.5 inline-block align-[-2px] text-ouro-500" />
              Separado para você: {a.cortesias.map((c) => `${c.quantidade}× ${c.nome}`).join(', ')}
            </p>
          )}

          {a.avaliacao && (
            <p className="mt-2 text-xs text-amber-300">
              {[1, 2, 3, 4, 5].map((n) => (
                <Icone key={n} nome="combo" tam={13} preenchido={n <= a.avaliacao!.nota}
                  className={cx('inline-block align-[-1px]', n <= a.avaliacao!.nota ? 'text-amber-300' : 'text-carvao-600')} />
              ))}
              {a.avaliacao.comentario && <span className="ml-2 text-zinc-500">"{a.avaliacao.comentario}"</span>}
            </p>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-lg font-bold text-ouro-400">{dinheiro(a.total)}</span>
            {a.pode_cancelar && aoCancelar && (
              <Botao variante="fantasma" tamanho="sm" onClick={aoCancelar}>Cancelar</Botao>
            )}
            {a.pode_avaliar && aoAvaliar && (
              <Botao variante="contorno" tamanho="sm" onClick={aoAvaliar}><Icone nome="combo" tam={14} /> Avaliar</Botao>
            )}
          </div>
        </div>
      </div>
    </Cartao>
  );
}

function ModalAvaliacao({ agendamento, aoFechar, aoEnviar }: {
  agendamento: Agendamento | null; aoFechar: () => void; aoEnviar: () => void;
}) {
  const [nota, setNota] = useState(5);
  const [comentario, setComentario] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  useEffect(() => { setNota(5); setComentario(''); setErro(''); }, [agendamento?.id]);

  async function enviar() {
    if (!agendamento) return;
    setEnviando(true);
    setErro('');
    try {
      await api.post(`/agendamentos/${agendamento.id}/avaliar`, { nota, comentario });
      aoEnviar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Modal aberto={!!agendamento} aoFechar={aoFechar} titulo="Como foi o atendimento?">
      {agendamento && (
        <div className="space-y-4">
          <p className="text-sm text-zinc-400">
            {agendamento.servico.nome} com {agendamento.barbeiro.apelido || agendamento.barbeiro.nome}
          </p>
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setNota(n)}
                aria-label={`${n} estrelas`}
                className={cx('transition-transform hover:scale-110', n <= nota ? 'text-amber-400' : 'text-carvao-600')}
              >
                <Icone nome="combo" tam={34} preenchido={n <= nota} />
              </button>
            ))}
          </div>
          <textarea
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
            placeholder="Quer deixar um comentário? (opcional)"
            rows={3}
            className="w-full rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md px-3.5 py-2.5 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-ouro-500 focus:outline-none"
          />
          <Aviso>{erro}</Aviso>
          <Botao variante="ouro" blocos carregando={enviando} onClick={enviar}>Enviar avaliação</Botao>
        </div>
      )}
    </Modal>
  );
}
