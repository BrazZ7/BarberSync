import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { invalidarConfig, useConfig } from '../../lib/useConfig';
import { DIAS_SEMANA } from '../../lib/formato';
import { Aviso, Botao, Campo, Cartao, Carregando, Selecao, Titulo, cx } from '../../componentes/ui';
import type { Config, DiaExpediente } from '../../lib/tipos';

export function Ajustes() {
  const config = useConfig();
  const [form, setForm] = useState<any>(null);
  const [expediente, setExpediente] = useState<DiaExpediente[]>([]);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!config) return;
    setForm({ ...config });
    setExpediente(
      config.expediente?.length
        ? config.expediente
        : Array.from({ length: 7 }, (_, d) => ({
            dia_semana: d, abre: '09:00', fecha: '19:00',
            pausa_inicio: null, pausa_fim: null, aberto: d !== 0
          }))
    );
  }, [config]);

  if (!form) return <Carregando />;

  async function salvarDados(e: React.FormEvent) {
    e.preventDefault();
    setErro(''); setOk(''); setSalvando(true);
    try {
      await api.put<Config>('/config', {
        nome: form.nome,
        logo: form.logo ?? '',
        slogan: form.slogan,
        endereco: form.endereco,
        telefone: form.telefone,
        instagram: form.instagram,
        intervalo_slot_min: Number(form.intervalo_slot_min),
        antecedencia_min_horas: Number(form.antecedencia_min_horas),
        antecedencia_max_dias: Number(form.antecedencia_max_dias),
        cancelamento_horas: Number(form.cancelamento_horas),
        intervalo_entre_cortes_min: Number(form.intervalo_entre_cortes_min),
        cortesia_gratis_limite: Number(form.cortesia_gratis_limite),
        pontos_por_real: Number(form.pontos_por_real)
      });
      invalidarConfig();
      setOk('Ajustes salvos. As mudanças já valem para novos agendamentos.');
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  async function salvarExpediente() {
    setErro(''); setOk(''); setSalvando(true);
    try {
      await api.put('/config/expediente', {
        expediente: expediente.map((e) => ({
          dia_semana: e.dia_semana, abre: e.abre, fecha: e.fecha,
          pausa_inicio: e.pausa_inicio || null, pausa_fim: e.pausa_fim || null, aberto: e.aberto
        }))
      });
      invalidarConfig();
      setOk('Horário de funcionamento atualizado.');
    } catch (e: any) {
      setErro(e.message);
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="max-w-3xl">
      <Titulo descricao="As regras da casa. Tudo aqui muda o comportamento do app do cliente.">
        Ajustes da barbearia
      </Titulo>

      <Aviso>{erro}</Aviso>
      {ok && <div className="mb-4"><Aviso tipo="sucesso">{ok}</Aviso></div>}

      <form onSubmit={salvarDados} className="space-y-8">
        <section>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ouro-500">Identidade</h2>
          <div className="space-y-4">
            <Campo rotulo="Nome da barbearia" required value={form.nome}
              onChange={(e) => setForm({ ...form, nome: e.target.value })} />

            <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <Campo
                rotulo="Logo da barbearia"
                placeholder="https://.../logo.png"
                dica="Endereço de uma imagem. Ela ocupa o espaço reservado na tela inicial do cliente."
                value={form.logo ?? ''}
                onChange={(e) => setForm({ ...form, logo: e.target.value })}
              />
              <div className="vidro-leve flex h-24 w-40 items-center justify-center overflow-hidden rounded-2xl p-3">
                {form.logo
                  ? <img src={form.logo} alt="Prévia da logo" className="max-h-full max-w-full object-contain" />
                  : <span className="text-center text-[11px] leading-snug text-zinc-600">Sem logo<br />definida</span>}
              </div>
            </div>
            <Campo rotulo="Frase de apresentação" value={form.slogan}
              dica="Aparece na tela inicial do cliente."
              onChange={(e) => setForm({ ...form, slogan: e.target.value })} />
            <Campo rotulo="Endereço" value={form.endereco}
              onChange={(e) => setForm({ ...form, endereco: e.target.value })} />
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Telefone" value={form.telefone}
                onChange={(e) => setForm({ ...form, telefone: e.target.value })} />
              <Campo rotulo="Instagram" value={form.instagram}
                onChange={(e) => setForm({ ...form, instagram: e.target.value })} />
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-ouro-500">Regras da agenda</h2>
          <p className="mb-3 text-sm text-zinc-500">
            Definem quais horários o cliente enxerga e até quando ele pode mexer no agendamento.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Selecao
              rotulo="De quanto em quanto tempo abrir horários"
              dica="Intervalo entre um horário e o próximo na tela do cliente."
              value={form.intervalo_slot_min}
              onChange={(e) => setForm({ ...form, intervalo_slot_min: e.target.value })}
            >
              {[10, 15, 20, 30, 60].map((m) => <option key={m} value={m}>a cada {m} minutos</option>)}
            </Selecao>

            <Campo rotulo="Folga entre um corte e outro" type="number" min="0" max="60" step="5"
              dica="Minutos para limpar a cadeira e receber o próximo."
              value={form.intervalo_entre_cortes_min}
              onChange={(e) => setForm({ ...form, intervalo_entre_cortes_min: e.target.value })} />

            <Campo rotulo="Antecedência mínima (horas)" type="number" min="0" max="72" step="0.5"
              dica="Evita agendamento em cima da hora."
              value={form.antecedencia_min_horas}
              onChange={(e) => setForm({ ...form, antecedencia_min_horas: e.target.value })} />

            <Campo rotulo="Agenda aberta por (dias)" type="number" min="1" max="180" step="1"
              dica="Até quantos dias à frente o cliente pode marcar."
              value={form.antecedencia_max_dias}
              onChange={(e) => setForm({ ...form, antecedencia_max_dias: e.target.value })} />

            <Campo rotulo="Cancelamento livre até (horas antes)" type="number" min="0" max="72" step="0.5"
              dica="Depois disso ele precisa ligar para a barbearia."
              value={form.cancelamento_horas}
              onChange={(e) => setForm({ ...form, cancelamento_horas: e.target.value })} />
          </div>
        </section>

        <section>
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-ouro-500">Cortesias e fidelidade</h2>
          <p className="mb-3 text-sm text-zinc-500">
            Marque quais produtos podem ser cortesia na tela <b>Produtos</b>.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <Campo rotulo="Cortesias grátis por atendimento" type="number" min="0" max="10" step="1"
              dica="Quantos itens de preço zero o cliente pode escolher."
              value={form.cortesia_gratis_limite}
              onChange={(e) => setForm({ ...form, cortesia_gratis_limite: e.target.value })} />
            <Campo rotulo="Pontos de fidelidade por real gasto" type="number" min="0" max="100" step="0.1"
              dica="Ex.: 1 = R$ 50 viram 50 pontos."
              value={form.pontos_por_real}
              onChange={(e) => setForm({ ...form, pontos_por_real: e.target.value })} />
          </div>
        </section>

        <Botao type="submit" variante="ouro" blocos carregando={salvando}>Salvar ajustes</Botao>
      </form>

      <section className="mt-10">
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-ouro-500">
          Horário de funcionamento
        </h2>
        <p className="mb-3 text-sm text-zinc-500">
          Este é o padrão da casa. Cada barbeiro pode ter o seu próprio, definido na tela <b>Barbeiros</b>.
        </p>

        <div className="space-y-3">
          {expediente.map((dia, i) => (
            <Cartao key={dia.dia_semana} className={cx('p-3', !dia.aberto && 'opacity-60')}>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={dia.aberto}
                  onChange={(e) => {
                    const c = [...expediente];
                    c[i] = { ...dia, aberto: e.target.checked };
                    setExpediente(c);
                  }}
                  className="h-4 w-4 accent-[#d4a537]"
                />
                <span className={cx('flex-1 text-sm font-medium', dia.aberto ? 'text-zinc-100' : 'text-zinc-600')}>
                  {DIAS_SEMANA[dia.dia_semana]}
                </span>
                {!dia.aberto && <span className="text-xs text-zinc-600">fechado</span>}
              </label>

              {dia.aberto && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <Campo rotulo="Abre" type="time" value={dia.abre}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, abre: e.target.value }; setExpediente(c); }} />
                  <Campo rotulo="Fecha" type="time" value={dia.fecha}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, fecha: e.target.value }; setExpediente(c); }} />
                  <Campo rotulo="Almoço de" type="time" value={dia.pausa_inicio ?? ''}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, pausa_inicio: e.target.value || null }; setExpediente(c); }} />
                  <Campo rotulo="Almoço até" type="time" value={dia.pausa_fim ?? ''}
                    onChange={(e) => { const c = [...expediente]; c[i] = { ...dia, pausa_fim: e.target.value || null }; setExpediente(c); }} />
                </div>
              )}
            </Cartao>
          ))}
        </div>

        <Botao variante="ouro" blocos className="mt-4" carregando={salvando} onClick={salvarExpediente}>
          Salvar horário de funcionamento
        </Botao>
      </section>
    </div>
  );
}
