// Todas as datas sao tratadas como "hora local da barbearia" no formato
// YYYY-MM-DD e YYYY-MM-DDTHH:mm, o que mantem comparacoes simples (lexicograficas)
// e evita surpresas de fuso horario entre navegador e servidor.

export const DIAS = ['Domingo', 'Segunda', 'Terca', 'Quarta', 'Quinta', 'Sexta', 'Sabado'];

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function hojeISO(now = new Date()) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function agoraISO(now = new Date()) {
  return `${hojeISO(now)}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
}

/** "09:30" -> 570 */
export function hhmmParaMin(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + (m || 0);
}

/** 570 -> "09:30" */
export function minParaHhmm(min) {
  const m = ((min % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

export function comporISO(data, minutos) {
  return `${data}T${minParaHhmm(minutos)}`;
}

export function partesISO(iso) {
  const [data, hora = '00:00'] = String(iso).split('T');
  return { data, hora, minutos: hhmmParaMin(hora) };
}

/** Dia da semana (0=domingo) de uma data YYYY-MM-DD, sem efeito de fuso. */
export function diaSemana(data) {
  const [y, m, d] = data.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function somarDias(data, dias) {
  const [y, m, d] = data.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + dias);
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

export function diffDias(a, b) {
  const p = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((p(b) - p(a)) / 86400000);
}

/** Verifica sobreposicao de dois intervalos [aIni, aFim) e [bIni, bFim). */
export function sobrepoe(aIni, aFim, bIni, bFim) {
  return aIni < bFim && bIni < aFim;
}

export function formatarDataBR(data) {
  const [y, m, d] = data.split('-');
  return `${d}/${m}/${y}`;
}
