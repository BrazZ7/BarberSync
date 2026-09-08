import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { useConfig } from '../../lib/useConfig';
import { dinheiro, duracaoTexto, DIAS_SEMANA, partes } from '../../lib/formato';
import { CATEGORIAS_SERVICO, Icone } from '../../lib/icones';
import { Avatar, Botao, Cartao, Carregando, Etiqueta, cx } from '../../componentes/ui';
import { Poste } from '../../componentes/Icone';
import type { Agendamento, Barbeiro, Produto, Servico } from '../../lib/tipos';

export function Home() {
  const { usuario } = useAuth();
  const config = useConfig();
  const navegar = useNavigate();

  const [servicos, setServicos] = useState<Servico[]>([]);
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [proximo, setProximo] = useState<Agendamento | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<Servico[]>('/servicos'),
      api.get<Barbeiro[]>('/barbeiros'),
      api.get<Produto[]>('/produtos?loja=1')
    ])
      .then(([s, b, p]) => { setServicos(s); setBarbeiros(b); setProdutos(p); })
      .catch(() => { /* a home continua utilizavel mesmo sem catalogo */ })
      .finally(() => setCarregando(false));
  }, []);

  useEffect(() => {
    if (!usuario) { setProximo(null); return; }
    api.get<Agendamento[]>('/agendamentos/meus')
      .then((lista) => {
        const futuros = lista
          .filter((a) => a.futuro && ['CONFIRMADO', 'EM_ATENDIMENTO'].includes(a.status))
          .sort((a, b) => a.inicio.localeCompare(b.inicio));
        setProximo(futuros[0] ?? null);
      })
      .catch(() => setProximo(null));
  }, [usuario]);

  const destaques = servicos.filter((s) => s.destaque).slice(0, 4);
  // A vitrine é de revenda: bebida se consome no salão, não se leva para casa.
  const vitrine = produtos.filter((p) => !p.esgotado && p.categoria !== 'BEBIDA').slice(0, 6);
  const hoje = new Date().getDay();
  const expedienteHoje = config?.expediente?.find((e) => e.dia_semana === hoje);

  if (carregando) return <Carregando texto="Preparando a barbearia..." />;

  return (
    <div className="space-y-10">
      {/* Chamada principal */}
      <section className="vidro relative overflow-hidden rounded-3xl">
        <div className="vapor" aria-hidden><span /><span /><span /></div>

        {/* Vitrine da logo: o lado direito da abertura é da barbearia.
            Sem logo definida, o espaço se anuncia em vez de ficar vazio. */}
        <div className="pointer-events-none absolute inset-y-8 right-8 hidden items-center gap-6 lg:flex">
          <div className="flex h-44 w-52 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[.04] p-6 backdrop-blur-md">
            {config?.logo ? (
              <img src={config.logo} alt={`Logo ${config.nome}`} className="max-h-full max-w-full object-contain" />
            ) : (
              <span className="text-center text-[11px] leading-relaxed text-zinc-600">
                Espaço reservado<br />para a logo da barbearia
              </span>
            )}
          </div>
          <span className="h-44 w-4" style={{ filter: 'drop-shadow(0 0 22px rgba(201,162,74,.45))' }} aria-hidden>
            <Poste vertical className="h-full w-full" />
          </span>
        </div>

        <div className="relative px-6 py-10 sm:px-10 sm:py-14 lg:max-w-[calc(100%-20rem)]">
          <Etiqueta className="border-ouro-500/30 bg-ouro-500/10 text-ouro-400">
            <span className={cx('h-1.5 w-1.5 rounded-full', expedienteHoje?.aberto ? 'bg-emerald-400' : 'bg-rose-400')} />
            {expedienteHoje?.aberto
              ? `Hoje aberto das ${expedienteHoje.abre} às ${expedienteHoje.fecha}`
              : 'Hoje fechado'}
          </Etiqueta>

          <h1 className="serifa mt-5 max-w-xl text-5xl leading-[1.05] tracking-tight text-zinc-50 sm:text-6xl">
            {usuario ? `E aí, ${usuario.nome.split(' ')[0]}` : config?.slogan ?? 'Seu corte, do seu jeito'}
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-zinc-400">
            Escolha o corte, o barbeiro, o horário e já deixe sua cortesia reservada para quando chegar.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Botao variante="ouro" tamanho="lg" onClick={() => navegar('/agendar')}>
              Agendar horário
            </Botao>
            <Botao variante="contorno" tamanho="lg" onClick={() => navegar('/loja')}>
              Ver a loja
            </Botao>
          </div>
        </div>
      </section>

      {/* Proximo atendimento do cliente */}
      {proximo && (
        <Cartao destaque className="revela p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Icone nome={proximo.servico.icone} tam={28} className="mt-0.5 shrink-0 text-ouro-400" />
              <div>
                <p className="text-[11px] uppercase tracking-wide text-ouro-500">Seu próximo horário</p>
                <p className="font-semibold text-zinc-50">{proximo.servico.nome}</p>
                <p className="text-sm text-zinc-400">
                  {DIAS_SEMANA[new Date(partes(proximo.inicio).data + 'T12:00').getDay()]}
                  {' · '}{partes(proximo.inicio).data.split('-').reverse().join('/')}
                  {' às '}{partes(proximo.inicio).hora} · com {proximo.barbeiro.apelido || proximo.barbeiro.nome}
                </p>
              </div>
            </div>
            <Link to="/meus-agendamentos" className="text-sm font-medium text-ouro-400 hover:underline">
              Ver detalhes
            </Link>
          </div>
        </Cartao>
      )}

      {/* Servicos em destaque */}
      <section className="revela">
        <div className="mb-5 flex items-end justify-between">
          <h2 className="serifa text-3xl text-zinc-50">Os mais pedidos</h2>
          <Link to="/agendar" className="text-sm text-ouro-400 hover:underline">Ver todos os cortes</Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {destaques.map((s) => {
            const cat = CATEGORIAS_SERVICO.find((c) => c.valor === s.categoria);
            return (
              <Cartao key={s.id} aoClicar={() => navegar(`/agendar?servico=${s.id}`)} className="p-4">
                <div className="flex items-start gap-4">
                  <Icone nome={s.icone} tam={28} className="mt-0.5 shrink-0 text-ouro-400" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-zinc-50">{s.nome}</h3>
                      {cat && <Etiqueta className={cat.cor}>{cat.rotulo}</Etiqueta>}
                    </div>
                    <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{s.descricao}</p>
                    <p className="mt-2 text-sm">
                      <span className="font-semibold text-ouro-400">a partir de {dinheiro(
                        Math.min(...(s.barbeiros.length ? s.barbeiros.map((b) => b.preco ?? s.preco) : [s.preco]))
                      )}</span>
                      <span className="text-zinc-600"> · {duracaoTexto(s.duracao_min)}</span>
                    </p>
                  </div>
                </div>
              </Cartao>
            );
          })}
        </div>
      </section>

      {/* Equipe */}
      <section className="revela">
        <hr className="fio desliza-lam mb-8" />
        <h2 className="serifa mb-5 text-3xl text-zinc-50">Nossa equipe</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {barbeiros.map((b) => (
            <Cartao key={b.id} aoClicar={() => navegar(`/agendar?barbeiro=${b.id}`)} className="p-4 text-center">
              <div className="flex justify-center"><Avatar nome={b.nome} foto={b.foto} cor={b.cor} tamanho="lg" /></div>
              <h3 className="mt-3 font-semibold text-zinc-50">{b.apelido || b.nome}</h3>
              <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{b.bio}</p>
              <p className="mt-2 text-xs text-zinc-600">{b.servicos.length} serviços</p>
            </Cartao>
          ))}
        </div>
      </section>

      {/* Vitrine da loja */}
      {vitrine.length > 0 && (
        <section className="revela">
          <hr className="fio desliza-lam mb-8" />
          <div className="mb-5 flex items-end justify-between">
            <h2 className="serifa text-3xl text-zinc-50">Leve para casa</h2>
            <Link to="/loja" className="text-sm text-ouro-400 hover:underline">Ver a loja</Link>
          </div>
          <div className="rolagem-fina -mx-4 flex gap-3 overflow-x-auto px-4 pb-2">
            {vitrine.map((p) => (
              // O involucro fixa a largura: o cartao clicavel ocupa 100% do espaco que recebe.
              <div key={p.id} className="w-40 shrink-0">
                <Cartao aoClicar={() => navegar('/loja')} className="h-full p-4 text-center">
                  <Icone nome={p.icone} tam={28} className="mt-0.5 shrink-0 text-ouro-400" />
                  <h3 className="mt-2 line-clamp-2 text-sm font-medium text-zinc-100">{p.nome}</h3>
                  <p className="mt-1 text-sm font-semibold text-ouro-400">{dinheiro(p.preco)}</p>
                </Cartao>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Horario de funcionamento */}
      {config?.expediente && (
        <section className="revela">
          <hr className="fio desliza-lam mb-8" />
          <h2 className="serifa mb-5 text-3xl text-zinc-50">Horário de funcionamento</h2>
          <Cartao className="divide-y divide-white/8">
            {config.expediente.map((e) => (
              <div key={e.dia_semana} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span className={e.dia_semana === hoje ? 'font-semibold text-ouro-400' : 'text-zinc-400'}>
                  {DIAS_SEMANA[e.dia_semana]}
                </span>
                <span className={e.aberto ? 'text-zinc-200' : 'text-zinc-600'}>
                  {e.aberto ? `${e.abre} – ${e.fecha}` : 'Fechado'}
                  {e.aberto && e.pausa_inicio && (
                    <span className="ml-2 text-xs text-zinc-600">(almoço {e.pausa_inicio}–{e.pausa_fim})</span>
                  )}
                </span>
              </div>
            ))}
          </Cartao>
          <p className="mt-3 text-center text-xs text-zinc-600">
            {config.endereco} · {config.telefone}
          </p>
        </section>
      )}
    </div>
  );
}
