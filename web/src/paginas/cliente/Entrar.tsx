import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { Aviso, Botao, Campo, cx } from '../../componentes/ui';
import { Poste } from '../../componentes/Icone';
import { telefoneBR } from '../../lib/formato';

export function Entrar() {
  const { entrar, cadastrar, usuario } = useAuth();
  const navegar = useNavigate();
  const local = useLocation();
  const destino = (local.state as { de?: string } | null)?.de || '/';

  const [modo, setModo] = useState<'entrar' | 'criar'>('entrar');
  const [form, setForm] = useState({ nome: '', telefone: '', email: '', senha: '' });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) {
    navegar(destino, { replace: true });
    return null;
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      const u = modo === 'entrar'
        ? await entrar(form.telefone, form.senha)
        : await cadastrar({
            nome: form.nome,
            telefone: form.telefone,
            email: form.email || undefined,
            senha: form.senha
          });
      navegar(u.papel === 'CLIENTE' ? destino : '/gestao', { replace: true });
    } catch (e: any) {
      setErro(e?.message ?? 'Não foi possível continuar.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="mb-7 text-center">
        <Poste vertical className="mx-auto h-16 w-3.5" />
        <h1 className="mt-3 text-2xl font-bold text-zinc-50">
          {modo === 'entrar' ? 'Bem-vindo de volta' : 'Criar minha conta'}
        </h1>
        <p className="mt-1 text-sm text-zinc-400">
          {modo === 'entrar'
            ? 'Entre para agendar seu horário e acompanhar seus cortes.'
            : 'Leva menos de um minuto. Depois é só escolher o horário.'}
        </p>
      </div>

      <div className="mb-5 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[.04] backdrop-blur-md p-1">
        {(['entrar', 'criar'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => { setModo(m); setErro(''); }}
            className={cx(
              'rounded-lg py-2 text-sm font-medium transition-colors',
              modo === m ? 'bg-ouro-500 text-carvao-950' : 'text-zinc-400 hover:text-zinc-100'
            )}
          >
            {m === 'entrar' ? 'Já tenho conta' : 'Sou novo aqui'}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} className="space-y-4">
        {modo === 'criar' && (
          <Campo
            rotulo="Seu nome"
            required
            autoComplete="name"
            placeholder="Como podemos te chamar?"
            value={form.nome}
            onChange={(e) => setForm({ ...form, nome: e.target.value })}
          />
        )}

        <Campo
          rotulo={modo === 'entrar' ? 'Telefone ou e-mail' : 'Celular com DDD'}
          required
          inputMode={modo === 'entrar' ? 'text' : 'tel'}
          autoComplete="tel"
          placeholder={modo === 'entrar' ? '(11) 99999-0000' : '(11) 99999-0000'}
          value={modo === 'criar' ? telefoneBR(form.telefone) : form.telefone}
          onChange={(e) => setForm({ ...form, telefone: e.target.value })}
        />

        {modo === 'criar' && (
          <Campo
            rotulo="E-mail (opcional)"
            type="email"
            autoComplete="email"
            placeholder="voce@email.com"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        )}

        <Campo
          rotulo="Senha"
          required
          type="password"
          autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'}
          placeholder="••••••"
          dica={modo === 'criar' ? 'Mínimo de 4 caracteres.' : undefined}
          value={form.senha}
          onChange={(e) => setForm({ ...form, senha: e.target.value })}
        />

        <Aviso>{erro}</Aviso>

        <Botao type="submit" variante="ouro" tamanho="lg" blocos carregando={enviando}>
          {modo === 'entrar' ? 'Entrar' : 'Criar conta e agendar'}
        </Botao>
      </form>

      <div className="mt-8 rounded-2xl border border-white/10 bg-white/[.04] backdrop-blur-md p-4 text-xs text-zinc-500">
        <p className="mb-2 font-medium uppercase tracking-wide text-zinc-400">Acessos de demonstração</p>
        <ul className="space-y-1">
          <li><b className="text-zinc-300">Dono:</b> 11999990000 · admin123</li>
          <li><b className="text-zinc-300">Barbeiro:</b> 11988880002 · barbeiro123</li>
          <li><b className="text-zinc-300">Cliente:</b> 11977770000 · cliente123</li>
        </ul>
      </div>
    </div>
  );
}
