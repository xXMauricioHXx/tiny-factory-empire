// Every word the interface shows. The names of machines, sectors, workers and managers are in data/.
import type { GameData, Goal, Manager, Rarity, Sector, Worker } from '../game/data';
import { fmt, percent, span } from '../game/format';

export const RARITY: Record<Rarity, string> = { common: 'Comum', rare: 'Raro', epic: 'Épico', legendary: 'Lendário' };

export const T = {
  title: ['TINY FACTORY', 'EMPIRE'],
  pitch: ['Cada máquina fabrica a máquina de baixo.', 'Comprar a de cima gasta as de baixo.'],
  help: ['Toque ou clique em tudo', 'Espaço: prensar · B: quantidade · 1 e 2: comprar', 'Q W E R: abas · Setas: setores · P: pausa · M: som'],
  start: 'COMEÇAR', resume: 'CONTINUAR', fresh: 'NOVA FÁBRICA', orEnter: 'ou aperte Enter',
  tabs: ['PRODUÇÃO', 'EQUIPE', 'GERENTES', 'SETORES'],
  modes: ['x1', 'x10', 'MAX'],
  buyEach: 'Por vez', buy: (n: number) => `COMPRAR ${fmt(n)}`,
  coinsRate: (v: number) => `+${fmt(v, true)} moedas/s`,
  each: (v: number) => `${fmt(v, true)}/s`,
  milestone: (total: number, next: number, mult: number) => `Marco: ${fmt(total)} / ${fmt(next)} obtidas → ×${short(mult)}`,
  allMilestones: 'Todos os marcos',
  effectSales: (a: number, b: number) => `Vendas ${fmt(a, true)} → ${fmt(b, true)}/s`,
  effectMade: (what: string, a: number, b: number) => `${what} ${fmt(a, true)} → ${fmt(b, true)}/s`,
  refill: (s: number) => `repõe em ${span(s)}`,
  need: (n: number, what: string) => `Obtenha ${fmt(n)} ${what} no total`,
  opensWith: (sector: string) => `Abre com: ${sector}`,
  finishFirst: 'Complete as 3 missões do setor atual',
  sale: ['Venda', 'automática'], tapHere: 'TOQUE AQUI', critical: 'CRÍTICO!',
  sectorN: (n: number) => `Setor ${n}`, sectorReady: 'Missões completas! Abra o próximo setor da cadeia:',
  open: 'LIBERAR', allDone: 'Todos os setores completos. A fábrica é sua!',
  missionDone: 'Completa', of: (a: number, b: number) => `${fmt(Math.min(a, b))} / ${fmt(b)}`,
  complete: 'COMPLETO', current: 'EM ANDAMENTO', locked: 'BLOQUEADO',
  hire: 'CONTRATAR', free: (free: number, all: number) => `${free} livres de ${all}`,
  finish: (s: string) => `Complete primeiro: ${s}`, feeds: (m: string) => `Abastece: ${m}`, have: (n: number) => `${fmt(n)} em uso`,
  noManager: 'Sem gerente', managerIs: (n: string) => `Gerente: ${n}`, critChance: (v: string) => `Chance de crítico: ${v}`,
  lockedYet: 'Ainda bloqueada',
  managersTitle: 'GERENTES', managersCount: (a: number, b: number) => `${a} de ${b}`,
  managersHelp: ['Cada um é único: vem de um setor ou de uma meta, nunca de sorteio.', 'Toque em um gerente para escolher a máquina dele.'],
  worksAt: (m: string) => `Em: ${m}`, idle: 'Sem máquina: toque para alocar',
  choose: (m: string) => `Onde ${m} trabalha?`, remove: 'TIRAR', cancel: 'VOLTAR',
  pause: 'PAUSA', back: 'VOLTAR', restart: 'RECOMEÇAR',
  eraseTitle: 'Começar do zero?', eraseLines: ['A fábrica atual será apagada.', 'Isso não pode ser desfeito.'], erase: 'APAGAR', keep: 'CANCELAR',
  awayTitle: 'A fábrica não parou', awayLines: (s: number, c: number) => [`Você ficou fora por ${span(s)}.`, `Os parafusos renderam ${fmt(c)} moedas.`], collect: 'RECOLHER',
  wonTitle: 'IMPÉRIO DE PÉ!', wonLine: 'Os seis setores estão completos.', goOn: 'CONTINUAR JOGANDO',
  stats: ['Tempo', 'Parafusos vendidos', 'Vendas por segundo', 'Gerentes'],
  sayMilestone: (what: string, mult: number) => `MARCO! ${what} produzem ×${short(mult)}`,
  sayUnlock: (m: string, below: string) => `${m}: a primeira é grátis e já faz ${below}!`,
  saySector: (s: string) => `${s} completo!`, saySectorOpen: (s: string) => `${s} liberado!`,
  sayManager: (n: string, r: Rarity) => `Novo gerente ${RARITY[r].toLowerCase()}: ${n}`,
};

function short(v: number): string { return String(v).replace('.', ','); }

/** What a sector gives once complete. */
export function bonusText(b: Sector['bonus']): string {
  const main = { sector_output: `+${percent(b.value)} de produção no setor`, global_output: `+${percent(b.value)} de produção em tudo`, away: `+${percent(b.value)} de ganho com o jogo fechado` }[b.kind];
  return [main, b.crit && `+${percent(b.crit)} de crítico`, b.speed && `+${percent(b.speed)} de velocidade`].filter(Boolean).join(' · ');
}
/** What one worker of this kind gives its machine. */
export function workerText(w: Worker): string {
  return [w.output && `+${percent(w.output)} produção`, w.speed && `+${percent(w.speed)} velocidade`, w.crit && `+${percent(w.crit)} crítico`, w.discount && `−${percent(w.discount)} custo`].filter(Boolean).join(', ');
}
/** What a manager does, in two lines at most. */
export function managerText(m: Manager): string {
  const v = percent(m.effect.value);
  return ({
    machine_output: `+${v} de produção na máquina`, sector_output: `+${v} de produção nas 2 máquinas do setor`,
    sector_discount: `Comprar no setor gasta ${v} menos máquinas de baixo`, sector_crit: `+${v} de crítico nas 2 máquinas do setor`,
    cascade: `A máquina também faz ${v} da que está 2 abaixo`, auto_buy: `Compra a máquina sozinho, gastando até ${v} do que você tem`,
  } as Record<string, string>)[m.effect.kind] ?? '';
}
/** A mission or a manager's condition, in a few words. */
export function goalText(g: Goal, d: GameData): string {
  const what = d.machines.find(m => m.id === g.machine)?.plural ?? '';
  switch (g.type) {
    case 'sold': return 'Vender parafusos';
    case 'total': return `Obter ${what}`;
    case 'hired': return 'Contratar equipe';
    case 'taps': return 'Prensar à mão';
    case 'crits': return 'Ver críticos';
    default: return `Completar: ${d.sectors[g.goal - 1].name}`;
  }
}
