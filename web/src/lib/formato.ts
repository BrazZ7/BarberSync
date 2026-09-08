export const DIAS_SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
export const DIAS_CURTOS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

export function dinheiro(valor: number) {
  return (valor ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function hojeISO(d = new Date()) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function agoraHHMM(d = new Date()) {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Converte YYYY-MM-DD em Date local, sem o deslocamento de fuso do construtor ISO. */
export function paraData(data: string) {
  const [y, m, d] = data.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function somarDias(data: string, dias: number) {
  const d = paraData(data);
  d.setDate(d.getDate() + dias);
  return hojeISO(d);
}

export function diaDaSemana(data: string) {
  return paraData(data).getDay();
}

export function dataBR(data: string) {
  const [y, m, d] = data.split('-');
  return `${d}/${m}/${y}`;
}

export function dataExtenso(data: string) {
  const d = paraData(data);
  return `${DIAS_SEMANA[d.getDay()]}, ${d.getDate()} de ${MESES[d.getMonth()]}`;
}

export function dataCurta(data: string) {
  const d = paraData(data);
  return `${DIAS_CURTOS[d.getDay()]} ${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
}

/** "2026-01-20T14:30" -> { data, hora } */
export function partes(iso: string) {
  const [data, hora = '00:00'] = iso.split('T');
  return { data, hora };
}

export function duracaoTexto(minutos: number) {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return m ? `${h}h${pad(m)}` : `${h}h`;
}

export function telefoneBR(valor: string) {
  const d = String(valor || '').replace(/\D/g, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

export function iniciais(nome: string) {
  return nome.trim().split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('');
}

export function tempoRelativo(iso: string) {
  const alvo = new Date(iso.replace(' ', 'T'));
  const dias = Math.round((Date.now() - alvo.getTime()) / 86400000);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'ontem';
  if (dias < 30) return `há ${dias} dias`;
  if (dias < 365) return `há ${Math.round(dias / 30)} meses`;
  return `há ${Math.round(dias / 365)} anos`;
}
