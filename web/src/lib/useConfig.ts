import { useEffect, useState } from 'react';
import { api } from './api';
import type { Config } from './tipos';

let cache: Config | null = null;
const inscritos = new Set<(c: Config) => void>();

/** Config da barbearia e compartilhada por toda a aplicacao — buscamos uma vez so. */
export function useConfig() {
  const [config, setConfig] = useState<Config | null>(cache);

  useEffect(() => {
    inscritos.add(setConfig);
    if (!cache) {
      api.get<Config>('/config')
        .then((c) => { cache = c; inscritos.forEach((fn) => fn(c)); })
        .catch(() => { /* a interface segue com os rotulos padrao */ });
    }
    return () => { inscritos.delete(setConfig); };
  }, []);

  return config;
}

export function invalidarConfig() {
  cache = null;
  api.get<Config>('/config')
    .then((c) => { cache = c; inscritos.forEach((fn) => fn(c)); })
    .catch(() => { /* ignorado */ });
}
