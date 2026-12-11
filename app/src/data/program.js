export const PROGRAM_WEEKS = 8;

export const PHASES = [
  { name: 'Adaptação', start: 1, end: 2, color: '#58e0a1', note: '3 séries · RIR 2–3', detail: 'Aprender o padrão de movimento e criar consistência.' },
  { name: 'Acúmulo', start: 3, end: 4, color: '#a6e02f', note: '+1 série nos compostos', detail: 'Subir volume e testar recordes na semana 4.' },
  { name: 'Intensificação', start: 5, end: 7, color: '#ffb454', note: 'progressões mais difíceis', detail: 'Menos reps, mais dificuldade e carga (mochila/colete).' },
  { name: 'Deload', start: 8, end: 8, color: '#8fa0b0', note: 'volume −40%', detail: 'Recuperar para começar o próximo ciclo mais forte.' }
];

export const SESSIONS = {
  A: {
    id: 'A',
    name: 'Sessão A',
    focus: 'Empurrar + quadríceps',
    short: 'Empurrar',
    exercises: ['dips', 'chinup', 'bulgarian', 'decline-pushup', 'australian-row', 'leg-raise']
  },
  B: {
    id: 'B',
    name: 'Sessão B',
    focus: 'Puxar + cadeia posterior',
    short: 'Puxar',
    exercises: ['pullup', 'pike-pushup', 'pistol', 'inverted-row', 'archer-pushup', 'glute-bridge', 'hollow-hold']
  }
};

const WEEKDAY_SESSIONS = { 0: 0, 2: 1, 4: 2 }; // seg, qua, sex (índice com segunda = 0)

export const WEEKDAY_NAMES = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo'];
export const WEEKDAY_SHORT = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

export function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function fromISO(iso) {
  if (!iso) return new Date();
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export function todayISO() {
  return toISO(new Date());
}

export function daysBetween(aISO, bISO) {
  const a = fromISO(aISO);
  const b = fromISO(bISO);
  return Math.floor((b - a) / 86400000);
}

/** Monday of the week containing `dateISO` (the cycle always starts on a Monday). */
export function mondayOf(dateISO) {
  const d = fromISO(dateISO);
  const shift = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - shift);
  return toISO(d);
}

export function weekNumber(dateISO, startISO) {
  const diff = daysBetween(mondayOf(startISO), dateISO);
  if (diff < 0) return 1;
  return Math.floor(diff / 7) + 1;
}

export function currentWeek(startISO, dateISO = todayISO()) {
  return Math.min(PROGRAM_WEEKS, Math.max(1, weekNumber(dateISO, startISO)));
}

export function scheduleForWeek(week) {
  return week % 2 === 1 ? ['A', 'B', 'A'] : ['B', 'A', 'B'];
}

export function phaseForWeek(week) {
  return PHASES.find((p) => week >= p.start && week <= p.end) || PHASES[0];
}

/** Returns { week, dayIndex, session, isTrainingDay } for a given date. */
export function sessionForDate(dateISO, startISO) {
  if (!startISO) return { week: 1, dayIndex: null, session: null, isTrainingDay: false };
  const planStart = mondayOf(startISO);
  const diff = daysBetween(planStart, dateISO);
  const week = Math.floor(diff / 7) + 1;
  if (diff < 0 || week > PROGRAM_WEEKS) {
    return { week: Math.min(week, PROGRAM_WEEKS), dayIndex: null, session: null, isTrainingDay: false, finished: diff >= 0 };
  }
  const jsDay = fromISO(dateISO).getDay(); // 0 = domingo
  const mondayIndex = (jsDay + 6) % 7; // 0 = segunda
  const dayIndex = WEEKDAY_SESSIONS[mondayIndex];
  const sessions = scheduleForWeek(week);
  return {
    week,
    dayIndex: dayIndex ?? null,
    session: dayIndex === undefined ? null : sessions[dayIndex],
    isTrainingDay: dayIndex !== undefined,
    mondayIndex
  };
}

export function weekStartISO(startISO, week) {
  const d = fromISO(mondayOf(startISO));
  d.setDate(d.getDate() + (week - 1) * 7);
  return toISO(d);
}

export function weekSessionDates(startISO, week) {
  const start = fromISO(weekStartISO(startISO, week));
  const sessions = scheduleForWeek(week);
  const days = [0, 2, 4];
  return sessions.map((s, i) => {
    const d = new Date(start);
    d.setDate(d.getDate() + days[i]);
    return { session: s, date: toISO(d), weekday: WEEKDAY_SHORT[days[i]] };
  });
}

export function formatDateLong(dateISO) {
  return fromISO(dateISO).toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long'
  });
}

export function formatDateShort(dateISO) {
  return fromISO(dateISO).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
}

export const REST_DAYS = ['Terça', 'Quinta', 'Sábado', 'Domingo'];
