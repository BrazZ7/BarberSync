import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { useAuth } from '../../lib/auth';
import { DIAS_SEMANA, dinheiro } from '../../lib/formato';
import { Icone, TRACOS_BARBEIRO } from '../../lib/icones';
import {
  Alternar, Avatar, Aviso, Botao, Campo, Cartao, Carregando, Etiqueta,
  Modal, Titulo, cx
} from '../../componentes/ui';
import type { Barbeiro, DiaExpediente, Servico } from '../../lib/tipos';

const CORES = ['#c9a227', '#38bdf8', '#f97316', '#a78bfa', '#34d399', '#f472b6', '#facc15', '#60a5fa'];

export function Barbeiros() {
  const { usuario } = useAuth();
  const [barbeiros, setBarbeiros] = useState<Barbeiro[]>([]);
  const [servicos, setServicos] = useState<Servico[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [editando, setEditando] = useState<Barbeiro | null>(null);
  const [criando, setCriando] = useState(false);
  const [aba, setAba] = useState<'perfil' | 'servicos' | 'horarios'>('perfil');

  const carregar = useCallback(() => {
    setCarregando(true);
    Promise.all([api.get<Barbeiro[]>('/barbeiros?todos=1'), api.get<Servico[]>('/servicos')])
      .then(([b, s]) => { setBarbeiros(b); setServicos(s); })
      .catch((e) => setErro(e.message))
      .finally(() => setCarregando(false));
  }, []);

  useEffect(carregar, [carregar]);

  function abrir(b: Barbeiro | null, abaInicial: typeof aba = 'perfil') {
    setAba(abaInicial);
    if (b) setEditando(b); else setCriando(true);
  }

  return (
    <div>
      <Titulo
        descricao="Equipe, serviços que cada um faz e o horário de trabalho da semana."
        acao={usuario?.papel === 'ADMIN' && <Botao variante="ouro" onClick={() => abrir(null)}>+ Novo barbeiro</Botao>}
      >
        Barbeiros
      </Titulo>

      <Aviso>{erro}</Aviso>

      {carregando ? (
        <Carregando />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {barbeiros.map((b) => {
            const diasAbertos = b.expediente.filter((e) => e.aberto);
            return (
              <Cartao key={b.id} className={cx('p-4', !b.ativo && 'opacity-50')}>
                <div className="flex items-start gap-3">
                  <Avatar nome={b.nome} foto={b.foto} cor={b.cor} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-semibold text-zinc-50">{b.apelido || b.nome}</h3>
                      {!b.ativo && <Etiqueta className="border-zinc-600 text-zinc-500">inativo</Etiqueta>}
                    </div>
                    {b.bio && <p className="mt-1 line-clamp-2 text-xs text-zinc-500">{b.bio}</p>}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <Etiqueta className="border-white/15 text-zinc-400"><Icone nome="tesoura" tam={12} /> {b.servicos.length} serviços</Etiqueta>
                      <Etiqueta className="border-white/15 text-zinc-400"><Icone nome="calendario" tam={12} /> {diasAbertos.length} dias/semana</Etiqueta>
                      <Etiqueta className="border-white/15 text-zinc-400"><Icone nome="moeda" tam={12} /> {b.comissao_pct}% comissão</Etiqueta>
                    </div>
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  <Botao variante="contorno" tamanho="sm" blocos onClick={() => abrir(b, 'perfil')}>Perfil</Botao>
                  <Botao variante="contorno" tamanho="sm" blocos onClick={() => abrir(b, 'servicos')}>Serviços</Botao>
                  <Botao variante="contorno" tamanho="sm" blocos onClick={() => abrir(b, 'horarios')}>Horários</Botao>
                </div>
              </Cartao>
            );
          })}
        </div>
      )}

      <ModalBarbeiro
        barbeiro={criando ? null : editando}
        aberto={criando || !!editando}
        aba={aba}
        setAba={setAba}
        servicos={servicos}
        aoFechar={() => { setCriando(false); setEditando(null); }}
        aoSalvar={() => { setCriando(false); setEditando(null); carregar(); }}
      />
    </div>
  );
}

function ModalBarbeiro({ barbeiro, aberto, aba, setAba, servicos, aoFechar, aoSalvar }: {
  barbeiro: Barbeiro | null;
  aberto: boolean;
  aba: 'perfil' | 'servicos' | 'horarios';
  setAba: (a: 'perfil' | 'servicos' | 'horarios') => void;
  servicos: Servico[];
  aoFechar: () => void;
  aoSalvar: () => void;
}) {
  const [form, setForm] = useState<any>({});
  const [selecionados, setSelecionados] = useState<Record<number, { preco: string; duracao: string }>>({});
  const [expediente, setExpediente] = useState<DiaExpediente[]>([]);
  const [erro, setErro] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!aberto) return;
    setErro('');
    setForm(barbeiro
      ? { ...barbeiro, apelido: barbeiro.apelido ?? '', bio: barbeiro.bio ?? '' }
      : { nome: '', apelido: '', bio: '', foto: 'poste', cor: CORES[0], comissao_pct: 50, ativo: true, telefone: '', senha: '' });

    const mapa: Record<number, { preco: string; duracao: string }> = {};
    for (const s of barbeiro?.servicos ?? []) {
      mapa[s.id] = {
        preco: s.preco_personalizado != null ? String(s.preco_personalizado) : '',
        duracao: s.duracao_personalizada != null ? String(s.duracao_personalizada) : ''
      };
    }
    setSelecionados(mapa);

    setExpediente(
      barbeiro?.expediente.length
        ? barbeiro.expediente
        : Array.from({ length: 7 }, (_, d) => ({
            dia_semana: d, abre: '09:00', fecha: '19:00',
            pausa_inicio: null, pausa_fim: null, aberto: d !== 0
          }))
    );
  }, [barbeiro, aberto]);

  async function salvarPerfil(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setSalvando(true);
    try {
      const corpo = {
        nome: form.nome, apelido: form.apelido || null, bio: form.bio || null,
        foto: form.foto, cor: form.cor, comissao_pct: Number(form.comissao_pct), ativo: !!form.ativo
      };
      if (barbeiro) await api.put(`/barbeiros/${barbeiro.id}`, corpo);
      else await api.post('/barbeiros', { ...corpo, telefone: form.telefone || undefined, senha: form.senha || undefined });
      aoSalvar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function salvarServicos() {
    if (!barbeiro) return;
    setErro(''); setSalvando(true);
    try {
      await api.put(`/barbeiros/${barbeiro.id}/servicos`, {
        servicos: Object.entries(selecionados).map(([id, v]) => ({
          servico_id: Number(id),
          preco: v.preco === '' ? null : Number(v.preco),
          duracao_min: v.duracao === '' ? null : Number(v.duracao)
        }))
      });
      aoSalvar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function salvarExpediente() {
    if (!barbeiro) return;
    setErro(''); setSalvando(true);
    try {
      await api.put(`/barbeiros/${barbeiro.id}/expediente`, {
        expediente: expediente.map((e) => ({
          dia_semana: e.dia_semana, abre: e.abre, fecha: e.fecha,
          pausa_inicio: e.pausa_inicio || null, pausa_fim: e.pausa_fim || null, aberto: e.aberto
        }))
      });
      aoSalvar();
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  const abas = barbeiro
    ? [['perfil', 'Perfil'], ['servicos', 'Serviços'], ['horarios', 'Horários']] as const
    : [['perfil', 'Perfil']] as const;

  return (
    <Modal
      aberto={aberto}
      aoFechar={aoFechar}
      titulo={barbeiro ? (barbeiro.apelido || barbeiro.nome) : 'Novo barbeiro'}
      largura="max-w-2xl"
    >
      {abas.length > 1 && (
        <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md p-1">
          {abas.map(([v, r]) => (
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
      )}

      <Aviso>{erro}</Aviso>

      {aba === 'perfil' && (
        <form onSubmit={salvarPerfil} className="mt-4 space-y-4">
          <Campo rotulo="Nome completo" required value={form.nome ?? ''}
            onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          <Campo rotulo="Como aparece para o cliente" placeholder="Apelido"
            value={form.apelido ?? ''} onChange={(e) => setForm({ ...form, apelido: e.target.value })} />
          <Campo rotulo="Especialidade" placeholder="Ex.: degradê, navalha, química"
            value={form.bio ?? ''} onChange={(e) => setForm({ ...form, bio: e.target.value })} />

          <div>
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400">Ícone</span>
            <div className="flex flex-wrap gap-2">
              {TRACOS_BARBEIRO.map((f) => (
                <button key={f} type="button" onClick={() => setForm({ ...form, foto: f })}
                  className={cx(
                    'h-11 w-11 rounded-xl border text-xl transition-colors',
                    form.foto === f ? 'border-ouro-500 bg-ouro-500/15' : 'border-white/10 hover:border-white/18'
                  )}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-2 block text-xs font-medium uppercase tracking-wide text-zinc-400">
              Cor na agenda
            </span>
            <div className="flex flex-wrap gap-2">
              {CORES.map((c) => (
                <button key={c} type="button" onClick={() => setForm({ ...form, cor: c })}
                  aria-label={`Cor ${c}`}
                  className={cx('h-9 w-9 rounded-full border-2 transition-transform', form.cor === c ? 'scale-110 border-white' : 'border-transparent')}
                  style={{ background: c }} />
              ))}
            </div>
          </div>

          <Campo rotulo="Comissão (%)" type="number" min="0" max="100" step="1"
            dica="Usada no cálculo do painel."
            value={form.comissao_pct ?? 50} onChange={(e) => setForm({ ...form, comissao_pct: e.target.value })} />

          {!barbeiro && (
            <div className="space-y-4 rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md p-4">
              <p className="text-sm text-zinc-300">Criar login para ele acessar a própria agenda (opcional)</p>
              <Campo rotulo="Telefone" inputMode="tel" placeholder="(11) 99999-0000"
                value={form.telefone ?? ''} onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
              <Campo rotulo="Senha inicial" type="text" placeholder="Ele pode trocar depois"
                value={form.senha ?? ''} onChange={(e) => setForm({ ...form, senha: e.target.value })} />
            </div>
          )}

          <Alternar ativo={!!form.ativo} aoMudar={(v) => setForm({ ...form, ativo: v })}
            rotulo="Barbeiro ativo" descricao="Inativos somem da agenda e do app do cliente." />

          <Botao type="submit" variante="ouro" blocos carregando={salvando}>
            {barbeiro ? 'Salvar perfil' : 'Cadastrar barbeiro'}
          </Botao>
        </form>
      )}

      {aba === 'servicos' && barbeiro && (
        <div className="mt-4 space-y-4">
          <p className="text-sm text-zinc-400">
            Marque o que ele faz. Deixe preço e duração em branco para usar o valor padrão do serviço.
          </p>
          <div className="rolagem-fina max-h-96 space-y-2 overflow-y-auto pr-1">
            {servicos.map((s) => {
              const marcado = s.id in selecionados;
              return (
                <div key={s.id} className={cx(
                  'rounded-xl border p-3 transition-colors',
                  marcado ? 'border-ouro-500/50 bg-ouro-500/[0.07]' : 'border-white/10 bg-white/[.04] backdrop-blur-md'
                )}>
                  <label className="flex cursor-pointer items-center gap-3">
                    <input
                      type="checkbox"
                      checked={marcado}
                      onChange={(e) => {
                        setSelecionados((atual) => {
                          const copia = { ...atual };
                          if (e.target.checked) copia[s.id] = { preco: '', duracao: '' };
                          else delete copia[s.id];
                          return copia;
                        });
                      }}
                      className="h-4 w-4 accent-[#d4a537]"
                    />
                    <Icone nome={s.icone} tam={19} className="shrink-0 text-ouro-400" />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium text-zinc-100">{s.nome}</span>
                      <span className="block text-xs text-zinc-500">
                        padrão {dinheiro(s.preco)} · {s.duracao_min} min
                      </span>
                    </span>
                  </label>

                  {marcado && (
                    <div className="mt-3 grid grid-cols-2 gap-2 pl-7">
                      <Campo
                        placeholder={String(s.preco)}
                        prefixo="R$"
                        type="number" min="0" step="0.01"
                        value={selecionados[s.id].preco}
                        onChange={(e) => setSelecionados({ ...selecionados, [s.id]: { ...selecionados[s.id], preco: e.target.value } })}
                      />
                      <Campo
                        placeholder={`${s.duracao_min} min`}
                        type="number" min="5" step="5"
                        value={selecionados[s.id].duracao}
                        onChange={(e) => setSelecionados({ ...selecionados, [s.id]: { ...selecionados[s.id], duracao: e.target.value } })}
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          <Botao variante="ouro" blocos carregando={salvando} onClick={salvarServicos}>
            Salvar serviços ({Object.keys(selecionados).length})
          </Botao>
        </div>
      )}

      {aba === 'horarios' && barbeiro && (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-zinc-400">
            Defina o expediente da semana. Os horários livres do app saem exatamente daqui.
          </p>
          {expediente.map((dia, i) => (
            <div key={dia.dia_semana} className={cx(
              'rounded-xl border p-3',
              dia.aberto ? 'border-white/10 bg-white/[.04] backdrop-blur-md' : 'border-white/8 bg-black/25'
            )}>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={dia.aberto}
                  onChange={(e) => {
                    const copia = [...expediente];
                    copia[i] = { ...dia, aberto: e.target.checked };
                    setExpediente(copia);
                  }}
                  className="h-4 w-4 accent-[#d4a537]"
                />
                <span className={cx('flex-1 text-sm font-medium', dia.aberto ? 'text-zinc-100' : 'text-zinc-600')}>
                  {DIAS_SEMANA[dia.dia_semana]}
                </span>
                {!dia.aberto && <span className="text-xs text-zinc-600">folga</span>}
              </label>

              {dia.aberto && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Campo rotulo="Entra" type="time" value={dia.abre}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, abre: e.target.value }; setExpediente(c); }} />
                  <Campo rotulo="Sai" type="time" value={dia.fecha}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, fecha: e.target.value }; setExpediente(c); }} />
                  <Campo rotulo="Almoço de" type="time" value={dia.pausa_inicio ?? ''}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, pausa_inicio: e.target.value || null }; setExpediente(c); }} />
                  <Campo rotulo="Almoço até" type="time" value={dia.pausa_fim ?? ''}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, pausa_fim: e.target.value || null }; setExpediente(c); }} />
                </div>
              )}
            </div>
          ))}
          <Botao variante="ouro" blocos carregando={salvando} onClick={salvarExpediente}>Salvar horários</Botao>
        </div>
      )}
    </Modal>
  );
}
