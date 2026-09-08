const BASE = '/api';
const CHAVE_TOKEN = 'barbersync.token';

export function lerToken(): string | null {
  try { return localStorage.getItem(CHAVE_TOKEN); } catch { return null; }
}

export function gravarToken(token: string | null) {
  try {
    if (token) localStorage.setItem(CHAVE_TOKEN, token);
    else localStorage.removeItem(CHAVE_TOKEN);
  } catch { /* navegacao privada: seguimos apenas em memoria */ }
}

export class ErroApi extends Error {
  status: number;
  constructor(mensagem: string, status: number) {
    super(mensagem);
    this.status = status;
  }
}

async function requisicao<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const token = lerToken();
  const resposta = await fetch(`${BASE}${caminho}`, {
    ...opcoes,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opcoes.headers || {})
    }
  });

  if (resposta.status === 204) return undefined as T;

  let corpo: any = null;
  try { corpo = await resposta.json(); } catch { /* resposta sem corpo */ }

  if (!resposta.ok) {
    throw new ErroApi(corpo?.erro || 'Nao foi possivel completar a acao. Tente novamente.', resposta.status);
  }
  return corpo as T;
}

export const api = {
  get: <T,>(caminho: string) => requisicao<T>(caminho),
  post: <T,>(caminho: string, corpo?: unknown) =>
    requisicao<T>(caminho, { method: 'POST', body: JSON.stringify(corpo ?? {}) }),
  put: <T,>(caminho: string, corpo?: unknown) =>
    requisicao<T>(caminho, { method: 'PUT', body: JSON.stringify(corpo ?? {}) }),
  patch: <T,>(caminho: string, corpo?: unknown) =>
    requisicao<T>(caminho, { method: 'PATCH', body: JSON.stringify(corpo ?? {}) }),
  delete: <T,>(caminho: string) => requisicao<T>(caminho, { method: 'DELETE' })
};

/** Monta querystring ignorando valores vazios. */
export function qs(params: Record<string, string | number | null | undefined>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== null && v !== undefined && v !== '') p.set(k, String(v));
  }
  const s = p.toString();
  return s ? `?${s}` : '';
}
