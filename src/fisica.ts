// Reglas y física del juego, sin dibujo: se pueden probar fuera del navegador.
import { CASILLA as T, reglas, type Nivel } from './nivel.ts';

export const PASO = 1 / 60;
export const ANCHO_J = 36;
export const ALTO_J = 92;

const GRAVEDAD = 2200;
const VELOCIDAD = 340;
const SALTO = 920;
const DOBLE_SALTO = 780;
const REBOTE = 1420;
const MARGEN_BORDE = 0.14; // se puede saltar un instante después de dejar el borde
const MEMORIA_SALTO = 0.15; // y pulsar un instante antes de tocar el suelo
const AVISO_FRAGIL = 0.7;
const AVISO_FALSO = 0.3;
const REAPARECE = 2.5;
const AGUANTE = 3; // segundos agarrado a la pared antes de resbalar
const TREPA = 230;
const COLGAR = 320; // rapidez al subirse a una plataforma colgante
const CADENCIA = 0.26; // segundos entre disparos
const RAPIDEZ_TIRO = 980;
const VIDA_TIRO = 0.8;
// Cazador: te ve a 8 casillas y ya no te suelta. Al recibir un disparo huye; tras dos seguidos activa un escudo
// y hay que perseguirlo. Tarda en girar: ese es el momento de quedar a su espalda.
const CAZA = { rapidez: 225, giro: 520, ve: 8 * T, aturde: 0.18, huida: 300, arranque: 1500, huye: 1.8, seguidos: 2, escudo: 1.4 };
const ALCANCE = 34; // distancia a la que llega la mano
const HONDO = 24; // se agarra solo cuando los pies ya bajaron esto del borde
const DESCANSO = 0.35; // tras resbalar, lo que tarda en volver a agarrarse solo

export interface Entrada { izq: boolean; der: boolean; salto: boolean; mano?: boolean; laser?: boolean; guarda?: boolean }
/** Robot cazador: su posición no sigue una ruta, persigue al jugador dentro de su zona. */
export interface Caza { x: number; vx: number; d: 1 | -1; activo: boolean; aturdido: number; huye: number; racha: number; escudo: number }
export interface Tiro { x: number; y: number; d: 1 | -1; t: number; n: number }
export interface Caja { x: number; y: number; w: number; h: number }
export interface Fragil extends Caja { falso: boolean; reloj: number; caido: number }
export interface Aplastador extends Caja { reposo: number; fondo: number; fase: 'espera' | 'aviso' | 'cae' | 'abajo' | 'sube'; reloj: number; vy: number }

export interface Estado {
  t: number;
  x: number; y: number; vx: number; vy: number; // (x, y) = centro de los pies
  mirando: 1 | -1;
  enSuelo: boolean;
  margen: number; memoria: number; saltos: number; rebotando: boolean; saltoAntes: boolean;
  movil: number; // índice de la plataforma móvil que se pisa, o -1
  agarres: number; // veces que aún puede agarrarse en este nivel
  agarre: 0 | 1 | -1; // lado de la pared a la que está agarrado
  aguante: number; trepa: number; manoAntes: boolean; quiereMano: boolean; descanso: number;
  repisa: number; repisaDx: number; cuelga: number; // plataforma colgante a la que se sube (-1: ninguna)
  armas: boolean[]; recargas: boolean[];
  armado: boolean; balas: number; espera: number; tiros: Tiro[]; disparos: number; laserAntes: boolean;
  enfundada: boolean; guardaAntes: boolean;
  aguantan: number[]; // disparos que le quedan a cada enemigo
  caza: (Caza | null)[]; toque: [number, number]; // dónde dio el último disparo
  vidas: number;
  monedas: boolean[];
  curas: boolean[];
  escudos: boolean[];
  vencidos: boolean[]; // enemigos derrotados
  inmune: number; // segundos de inmunidad que quedan
  danos: number; // vidas perdidas en la partida
  control: [number, number];
  fragiles: Fragil[];
  aplastadores: Aplastador[];
  golpe: number; // segundos de parpadeo, sin que los enemigos hagan daño
  fin: '' | 'ganado' | 'perdido';
  sucesos: string[]; // para sonidos y efectos
}

const caja = (x: number, y: number, ancho: number, alto: number): Caja => ({ x: x * T, y: y * T, w: ancho * T, h: alto * T });

export const macizos = (n: Nivel): Caja[] => n.suelos.map(([x, y, a]) => caja(x, y, a, n.alto - y));

export function movilEn(n: Nivel, i: number, t: number): Caja {
  const m = n.moviles[i];
  const k = (1 - Math.cos((t / m.periodo) * Math.PI * 2)) / 2;
  return caja(m.x + m.dx * k, m.y + m.dy * k, m.ancho, 0.4);
}
export function sierraEn(n: Nivel, i: number, t: number) {
  const s = n.sierras[i];
  return { x: (s.x + Math.sin((t / s.periodo) * Math.PI * 2) * s.dx) * T, y: s.y * T, r: 0.5 * T };
}
/** Posición de un enemigo: va y viene a velocidad constante. */
export function enemigoEn(n: Nivel, i: number, t: number) {
  const m = n.enemigos[i];
  const largo = m.hasta - m.x;
  const rapidez = m.tipo === 'saltarin' ? 1.4 : m.tipo === 'volador' ? 1.2 : 0.9; // casillas por segundo
  const f = (t * rapidez) % (largo * 2);
  const avance = f < largo ? f : largo * 2 - f;
  const salto = m.tipo === 'saltarin' ? Math.abs(Math.sin(t * 6)) * 10 : m.tipo === 'volador' ? 34 + Math.sin(t * 2.6 + m.x) * 16 : 0;
  return { x: (m.x + avance) * T, y: m.y * T - salto, derecha: f < largo };
}
/** Posición real de un enemigo en la partida, también la de los cazadores. */
export function enemigoAhora(n: Nivel, e: Estado, i: number, t = e.t) {
  const c = e.caza[i];
  return c ? { x: c.x, y: n.enemigos[i].y * T, derecha: c.d > 0 } : enemigoEn(n, i, t);
}
const cuerpoDe = (n: Nivel, e: Estado, i: number): Caja => {
  const m = enemigoAhora(n, e, i);
  return e.caza[i] ? { x: m.x - 23, y: m.y - 86, w: 46, h: 86 } : { x: m.x - 24, y: m.y - 40, w: 48, h: 40 };
};

export function puntuacion(n: Nivel, e: Estado) {
  const monedas = e.monedas.filter(Boolean).length;
  const bono = e.fin === 'ganado' ? Math.max(0, Math.round(300 - e.t)) * 2 : 0;
  const puntos = monedas * reglas.puntosMoneda + e.vencidos.filter(Boolean).length * reglas.puntosEnemigo + bono;
  const parte = monedas / n.monedas.length;
  const estrellas = e.fin !== 'ganado' ? 0 : parte >= 0.9 && e.danos === 0 ? 3 : parte >= 0.6 ? 2 : 1;
  return { monedas, puntos, estrellas };
}
/** Cuánto asoman los pinchos retráctiles: 0 escondidos, 1 fuera. */
export function asomo(t: number): number {
  const f = t % 3;
  if (f < 1.6) return 0;
  if (f < 1.9) return 0.2; // aviso
  return 1;
}

function reiniciarTrampas(n: Nivel, e: Estado) {
  e.fragiles = [
    ...n.fragiles.map(([x, y, a]) => ({ ...caja(x, y, a, 0.4), falso: false, reloj: -1, caido: -1 })),
    ...n.falsos.map(([x, y, a]) => ({ ...caja(x, y, a, 0.5), falso: true, reloj: -1, caido: -1 })),
  ];
  e.caza = n.enemigos.map((m) => (m.tipo === 'cazador' ? { x: (m.x + (m.hasta - m.x) * 0.7) * T, vx: 0, d: -1, activo: false, aturdido: 0, huye: 0, racha: 0, escudo: 0 } : null));
  e.aplastadores = n.aplastadores.map((a) => ({ ...caja(a.x, a.y, 2, 1.5), reposo: a.y * T, fondo: (a.suelo - 1.5) * T, fase: 'espera', reloj: 0, vy: 0 }));
}

function colocar(e: Estado) {
  [e.x, e.y] = e.control;
  e.vx = 0; e.vy = 0; e.enSuelo = true; e.margen = 0; e.memoria = 0; e.saltos = 0; e.rebotando = false; e.movil = -1;
  e.agarre = 0; e.trepa = 0; e.quiereMano = false; e.descanso = 0; e.repisa = -1; e.tiros = [];
}

/** Pared a la que puede agarrarse: solo cayendo por un hueco, con el borde por encima de los pies. */
export function paredCerca(n: Nivel, e: Estado): { x: number; y: number; lado: 1 | -1 } | null {
  if (e.enSuelo || e.vy <= 0 || e.agarre || e.agarres <= 0 || e.fin) return null;
  const izq = e.x - ANCHO_J / 2, der = e.x + ANCHO_J / 2;
  let mejor: { x: number; y: number; lado: 1 | -1 } | null = null, cerca = ALCANCE;
  for (const [sx, sy, a] of n.suelos) {
    const x0 = sx * T, x1 = (sx + a) * T, y = sy * T;
    if (der > x0 && izq < x1) return null; // tiene suelo debajo: no está cayendo al vacío
    if (e.y < y + 4) continue;
    for (const [d, x, lado] of [[x0 - der, x0, 1], [izq - x1, x1, -1]] as const) if (d >= 0 && d <= cerca) { cerca = d; mejor = { x, y, lado }; }
  }
  return mejor;
}

/** Plataformas a las que puede subirse colgándose; el orden es fijo para poder recordar cuál es. */
const repisas = (n: Nivel, e: Estado): (Caja | null)[] => [
  ...n.plataformas.map(([x, y, a]) => caja(x, y, a, 0.4)),
  ...n.moviles.map((_, i) => movilEn(n, i, e.t)),
  ...e.fragiles.map((f) => (f.falso || f.caido >= 0 ? null : f)),
];

/** Hay una plataforma debajo: no está cayendo al vacío y no debe gastar un agarre. */
function hayApoyo(n: Nivel, e: Estado): boolean {
  const debajo = (c: Caja) => c.y >= e.y - 2 && e.x + ANCHO_J / 2 > c.x && e.x - ANCHO_J / 2 < c.x + c.w;
  return n.plataformas.some(([x, y, a]) => debajo(caja(x, y, a, 0.4))) || n.moviles.some((_, i) => debajo(movilEn(n, i, e.t))) || e.fragiles.some((f) => f.caido < 0 && debajo(f));
}

export function crearEstado(n: Nivel, agarres = 0): Estado {
  const e: Estado = {
    t: 0, x: 0, y: 0, vx: 0, vy: 0, mirando: 1, enSuelo: true,
    margen: 0, memoria: 0, saltos: 0, rebotando: false, saltoAntes: false, movil: -1,
    agarres, agarre: 0, aguante: 0, trepa: 0, manoAntes: false, quiereMano: false, descanso: 0,
    repisa: -1, repisaDx: 0, cuelga: 0,
    armas: n.armas.map(() => false), recargas: n.recargas.map(() => false),
    armado: false, balas: 0, espera: 0, tiros: [], disparos: 0, laserAntes: false,
    enfundada: false, guardaAntes: false, aguantan: n.enemigos.map((m) => m.vida ?? 1), caza: [], toque: [0, 0],
    vidas: reglas.vidas, monedas: n.monedas.map(() => false),
    curas: n.curas.map(() => false), escudos: n.escudos.map(() => false),
    vencidos: n.enemigos.map(() => false), inmune: 0, danos: 0,
    control: [n.inicio[0] * T, n.inicio[1] * T],
    fragiles: [], aplastadores: [], golpe: 0, fin: '', sucesos: [],
  };
  reiniciarTrampas(n, e);
  colocar(e);
  return e;
}

/** Quita una vida; devuelve false si era la última. */
function perderVida(e: Estado): boolean {
  e.vidas--;
  e.danos++;
  e.sucesos.push('dano');
  if (e.vidas > 0) return true;
  e.fin = 'perdido';
  e.sucesos.push('perdido');
  return false;
}

/** Daño de una trampa: se vuelve al último punto de control. */
function herir(n: Nivel, e: Estado) {
  if (!perderVida(e)) return;
  colocar(e);
  reiniciarTrampas(n, e);
  e.golpe = 1.2;
}

const toca = (e: Estado, c: Caja) =>
  e.x + ANCHO_J / 2 > c.x && e.x - ANCHO_J / 2 < c.x + c.w && e.y > c.y && e.y - ALTO_J < c.y + c.h;

export function avanzar(n: Nivel, e: Estado, en: Entrada, dt = PASO) {
  e.sucesos = [];
  if (e.fin) return;
  const tAntes = e.t;
  e.t += dt;
  e.golpe = Math.max(0, e.golpe - dt);
  if (e.inmune > 2 && e.inmune - dt <= 2) e.sucesos.push('aviso');
  e.inmune = Math.max(0, e.inmune - dt);

  if (e.movil >= 0) {
    const a = movilEn(n, e.movil, tAntes), b = movilEn(n, e.movil, e.t);
    e.x += b.x - a.x; e.y += b.y - a.y;
  }

  // Agarrarse: el robot lo hace solo al caer junto a una pared; la tecla E lo adelanta
  const pulsa = !!en.mano && !e.manoAntes;
  e.manoAntes = !!en.mano;
  e.quiereMano = en.mano ? e.quiereMano || (pulsa && !e.agarre) : false;
  e.descanso = Math.max(0, e.descanso - dt);
  const cerca = paredCerca(n, e);
  const seAleja = !!cerca && (en.der ? 1 : 0) - (en.izq ? 1 : 0) === -cerca.lado;
  const solo = !!cerca && !e.descanso && !seAleja && e.y > cerca.y + HONDO && !hayApoyo(n, e);
  const pared = e.quiereMano || solo ? cerca : null;
  if (pared) {
    e.agarre = pared.lado; e.agarres--; e.aguante = AGUANTE; e.trepa = 0; e.quiereMano = false;
    e.x = pared.x - pared.lado * ANCHO_J / 2; e.mirando = pared.lado; e.movil = -1;
    e.sucesos.push('agarre');
  } else if (e.agarre && pulsa) { e.trepa = 0.28; e.sucesos.push('trepa'); }

  // Colgarse: con el salto mantenido, si las manos alcanzan una plataforma, se sube a ella
  if (en.salto && !e.enSuelo && !e.agarre && e.repisa < 0 && e.vy >= -60 && e.vy < 800) {
    e.repisa = repisas(n, e).findIndex((c) => c && c.y >= e.y - ALTO_J - 16 && c.y <= e.y - 10 && e.x + ANCHO_J / 2 > c.x && e.x - ANCHO_J / 2 < c.x + c.w);
    if (e.repisa >= 0) {
      const c = repisas(n, e)[e.repisa]!;
      e.repisaDx = Math.max(ANCHO_J / 2, Math.min(c.w - ANCHO_J / 2, e.x - c.x)); e.cuelga = e.y - c.y;
      e.sucesos.push('cuelga');
    }
  }

  // Carrera
  const meta = ((en.der ? 1 : 0) - (en.izq ? 1 : 0)) * VELOCIDAD;
  const freno = (e.enSuelo ? 2800 : 1900) * dt;
  e.vx += Math.max(-freno, Math.min(freno, meta - e.vx));
  if (meta && !e.agarre) e.mirando = meta > 0 ? 1 : -1;

  // Salto, doble salto y altura según cuánto se mantiene pulsado
  if (en.salto && !e.saltoAntes) e.memoria = MEMORIA_SALTO;
  e.saltoAntes = en.salto;
  e.margen = e.enSuelo ? MARGEN_BORDE : Math.max(0, e.margen - dt);
  if (e.agarre) e.memoria = 0;
  if (e.memoria > 0) {
    e.memoria -= dt;
    if (e.margen > 0) { e.vy = -SALTO; e.saltos = 1; e.margen = 0; e.memoria = 0; e.rebotando = false; e.sucesos.push('salto'); }
    else if (e.saltos < 2) { e.vy = -DOBLE_SALTO; e.saltos = 2; e.memoria = 0; e.rebotando = false; e.sucesos.push('salto'); }
  }
  if (!en.salto && !e.rebotando && e.vy < -330) e.vy = -330;
  e.vy = Math.min(1000, e.vy + GRAVEDAD * dt);

  if (e.agarre) {
    e.aguante -= dt; e.trepa = Math.max(0, e.trepa - dt);
    e.vx = 0; e.vy = en.salto || e.trepa > 0 ? -TREPA : 0;
    e.saltos = 2; e.rebotando = true;
    if (e.aguante <= 0) { e.agarre = 0; e.vy = 60; e.descanso = DESCANSO; e.sucesos.push('resbala'); }
  }

  if (e.repisa >= 0) { e.vx = 0; e.vy = 0; e.memoria = 0; }

  const solidos = macizos(n);
  for (const a of e.aplastadores) if (a.fase === 'espera') solidos.push(a);

  // Eje horizontal
  e.x = Math.max(ANCHO_J / 2, Math.min(n.ancho * T - ANCHO_J / 2, e.x + e.vx * dt));
  for (const s of solidos) {
    if (!toca(e, s)) continue;
    e.x = e.vx > 0 ? s.x - ANCHO_J / 2 : s.x + s.w + ANCHO_J / 2;
    e.vx = 0;
  }

  // Eje vertical
  const yAntes = e.y;
  e.y += e.vy * dt;
  e.enSuelo = false;
  const sobre = (c: Caja) => e.x + ANCHO_J / 2 > c.x && e.x - ANCHO_J / 2 < c.x + c.w;
  const aterriza = (c: Caja, subio = 0) => {
    if (e.vy < 0 || !sobre(c) || yAntes > c.y + Math.abs(subio) + 2 || e.y < c.y) return false;
    e.y = c.y; e.vy = 0; e.enSuelo = true; e.saltos = 0; e.rebotando = false;
    return true;
  };
  e.movil = -1;
  for (const s of solidos) {
    if (aterriza(s)) continue;
    if (e.vy < 0 && toca(e, s)) { e.y = s.y + s.h + ALTO_J; e.vy = 0; }
  }
  for (const [x, y, a] of n.plataformas) aterriza(caja(x, y, a, 0.4));
  n.moviles.forEach((_, i) => {
    const antes = movilEn(n, i, tAntes), ahora = movilEn(n, i, e.t);
    if (aterriza(ahora, ahora.y - antes.y)) e.movil = i;
  });

  if (e.repisa >= 0) {
    const c = repisas(n, e)[e.repisa];
    e.cuelga -= COLGAR * dt;
    if (!c) e.repisa = -1;
    else {
      e.x = c.x + e.repisaDx; e.y = c.y + Math.max(0, e.cuelga); e.vy = 0; e.enSuelo = false; e.movil = -1;
      if (e.cuelga <= 0) {
        const i = e.repisa - n.plataformas.length;
        e.enSuelo = true; e.saltos = 0; e.rebotando = false; e.repisa = -1;
        if (i >= 0 && i < n.moviles.length) e.movil = i;
        e.sucesos.push('arriba');
      }
    }
  }

  // Al llegar arriba, sube al borde
  if (e.agarre) {
    const lado = e.agarre, filo = e.x + lado * ANCHO_J / 2;
    const borde = n.suelos.find(([sx, , a]) => Math.abs((lado > 0 ? sx : sx + a) * T - filo) < 1);
    if (e.enSuelo || !borde) e.agarre = 0;
    else if (e.y <= borde[1] * T) {
      e.agarre = 0; e.x = filo + lado * ANCHO_J / 2; e.y = borde[1] * T;
      e.vy = 0; e.enSuelo = true; e.saltos = 0; e.rebotando = false; e.sucesos.push('arriba');
    }
  }

  // Plataformas frágiles y suelo falso
  for (const f of e.fragiles) {
    if (f.caido >= 0) {
      f.caido += dt;
      if (f.caido > REAPARECE) { f.caido = -1; f.reloj = -1; }
      continue;
    }
    if (aterriza(f) && f.reloj < 0) { f.reloj = 0; e.sucesos.push('cruje'); }
    if (f.reloj >= 0) {
      f.reloj += dt;
      if (f.reloj > (f.falso ? AVISO_FALSO : AVISO_FRAGIL)) f.caido = 0;
    }
  }

  for (const [x, y] of n.trampolines) {
    if (e.vy >= 0 && toca(e, caja(x, y - 0.35, 1, 0.35))) {
      e.vy = -REBOTE; e.enSuelo = false; e.rebotando = true; e.saltos = 1; e.sucesos.push('rebote');
    }
  }

  // Trampas
  const vacio = e.y - ALTO_J > n.alto * T;
  let dano = vacio;
  for (const [x, y, a] of n.pinchos) dano ||= toca(e, caja(x + 0.1, y - 0.35, a - 0.2, 0.35));
  if (asomo(e.t) === 1) for (const [x, y, a] of n.retractiles) dano ||= toca(e, caja(x + 0.1, y - 0.45, a - 0.2, 0.45));
  n.sierras.forEach((_, i) => {
    const s = sierraEn(n, i, e.t);
    const cx = Math.max(e.x - ANCHO_J / 2, Math.min(s.x, e.x + ANCHO_J / 2));
    const cy = Math.max(e.y - ALTO_J, Math.min(s.y, e.y));
    dano ||= Math.hypot(s.x - cx, s.y - cy) < s.r - 6;
  });
  for (const a of e.aplastadores) {
    a.reloj += dt;
    if (a.fase === 'espera' && Math.abs(e.x - (a.x + a.w / 2)) < a.w / 2 + 70 && e.y > a.y + a.h) { a.fase = 'aviso'; a.reloj = 0; }
    else if (a.fase === 'aviso' && a.reloj > 0.4) { a.fase = 'cae'; a.vy = 0; }
    else if (a.fase === 'cae') {
      a.vy += 3200 * dt; a.y = Math.min(a.fondo, a.y + a.vy * dt);
      if (a.y === a.fondo) { a.fase = 'abajo'; a.reloj = 0; e.sucesos.push('golpe'); }
    } else if (a.fase === 'abajo' && a.reloj > 0.7) a.fase = 'sube';
    else if (a.fase === 'sube') {
      a.y = Math.max(a.reposo, a.y - 130 * dt);
      if (a.y === a.reposo) a.fase = 'espera';
    }
    if (a.fase !== 'espera') dano ||= toca(e, { x: a.x + 6, y: a.y, w: a.w - 12, h: a.h });
  }
  // La inmunidad protege de las trampas, pero no de caer al vacío
  if (dano && (vacio || e.inmune <= 0)) { herir(n, e); return; }

  // Cazadores: persiguen dentro de su zona y tardan en girar, por eso se les puede saltar
  e.caza = e.caza.map((c, i) => {
    if (!c || e.vencidos[i]) return c;
    const m = n.enemigos[i], dx = e.x - c.x, lejos = Math.abs(dx), s = { ...c, aturdido: Math.max(0, c.aturdido - dt), huye: Math.max(0, c.huye - dt), escudo: Math.max(0, c.escudo - dt) };
    if (!s.huye) s.racha = 0;
    const nivelado = Math.abs(e.y - m.y * T) < 300;
    if (!s.activo && lejos < CAZA.ve && nivelado) { s.activo = true; e.sucesos.push('alerta'); }
    if (!s.aturdido) {
      const quiere = s.huye ? -(Math.sign(dx) || 1) * CAZA.huida : s.activo && lejos > 10 ? Math.sign(dx) * CAZA.rapidez : 0, paso = (s.huye ? CAZA.arranque : CAZA.giro) * dt;
      s.vx += Math.max(-paso, Math.min(paso, quiere - s.vx));
      if (Math.abs(s.vx) > 12) s.d = s.vx > 0 ? 1 : -1;
    }
    const a = (m.x + 0.4) * T, b = (m.hasta - 0.4) * T, x = s.x + s.vx * dt;
    s.x = Math.max(a, Math.min(b, x));
    if (s.x !== x) { s.vx = 0; s.huye = Math.min(s.huye, 0.2); } // acorralado: se da la vuelta
    return s;
  });

  // Enemigos: se derrotan cayéndoles encima (o tocándolos con inmunidad)
  for (let i = 0; i < n.enemigos.length; i++) {
    if (e.vencidos[i]) continue;
    const m = enemigoAhora(n, e, i), cuerpo = cuerpoDe(n, e, i);
    if (!toca(e, cuerpo)) continue;
    const pisado = e.vy > 0 && yAntes <= cuerpo.y + 16;
    if (e.caza[i] && (pisado || e.inmune > 0)) {
      // El metal del cazador no cede: se rebota sin vencerlo
      if (pisado) { e.vy = -600; e.rebotando = true; e.saltos = 1; e.enSuelo = false; e.sucesos.push('metal'); }
      continue;
    }
    if (pisado || e.inmune > 0) {
      e.vencidos[i] = true; e.sucesos.push('pisar');
      if (pisado) { e.vy = -620; e.rebotando = true; e.saltos = 1; e.enSuelo = false; }
    } else if (e.golpe <= 0) {
      if (!perderVida(e)) return;
      e.golpe = 1.5;
      e.agarre = 0; e.repisa = -1; e.vx = e.x < m.x ? -420 : 420; e.vy = -500; e.rebotando = true; e.enSuelo = false;
    }
  }

  // Láser: disparos limitados, los paran el terreno y las prensas
  e.espera = Math.max(0, e.espera - dt);
  const aprieta = !!en.laser && !e.laserAntes, cambia = !!en.guarda && !e.guardaAntes;
  e.guardaAntes = !!en.guarda;
  // Guardar o sacar la pistola; disparar con ella guardada también la saca
  if (e.armado && (cambia || (aprieta && e.enfundada))) { e.enfundada = !e.enfundada; e.espera = 0.15; e.sucesos.push(e.enfundada ? 'guarda' : 'saca'); }
  e.laserAntes = !!en.laser;
  if (en.laser && e.armado && !e.enfundada && !e.espera && !e.agarre && e.repisa < 0) {
    if (e.balas > 0) {
      e.balas--; e.disparos++; e.espera = CADENCIA;
      e.tiros = [...e.tiros, { x: e.x + e.mirando * 40, y: e.y - 42, d: e.mirando, t: 0, n: e.disparos }];
      e.sucesos.push('laser');
    } else if (aprieta) e.sucesos.push('vacio');
  }
  if (e.tiros.length) e.tiros = e.tiros.map((s) => ({ ...s, x: s.x + s.d * RAPIDEZ_TIRO * dt, t: s.t + dt })).filter((s) => {
    if (s.t > VIDA_TIRO) return false;
    const dentro = (c: Caja, h = 0) => s.x + 16 > c.x && s.x - 16 < c.x + c.w && s.y + h > c.y && s.y - h < c.y + c.h;
    if (solidos.some((c) => dentro(c)) || e.aplastadores.some((a) => dentro(a))) { e.sucesos.push('choca'); return false; }
    for (let i = 0; i < n.enemigos.length; i++) {
      if (e.vencidos[i] || !dentro(cuerpoDe(n, e, i), 9)) continue;
      const c = e.caza[i];
      e.toque = [s.x, s.y];
      // Contra el escudo el disparo rebota, pero no se gasta
      if (c?.escudo) { e.balas++; e.sucesos.push('rebota'); return false; }
      e.aguantan = e.aguantan.map((v, j) => (j === i ? v - 1 : v));
      if (c && e.aguantan[i] > 0) {
        const cubre = c.racha + 1 >= CAZA.seguidos;
        if (!c.huye || cubre) e.sucesos.push(cubre ? 'escudo' : 'huye');
        e.caza[i] = { ...c, activo: true, aturdido: CAZA.aturde, vx: s.d * 90, huye: CAZA.huye, racha: cubre ? 0 : c.racha + 1, escudo: cubre ? CAZA.escudo : 0 };
      }
      if (e.aguantan[i] <= 0) { e.vencidos[i] = true; e.sucesos.push('impacto'); } else e.sucesos.push('herido');
      return false;
    }
    return true;
  });

  // Premios, puntos de control y meta
  n.monedas.forEach(([x, y], i) => {
    if (!e.monedas[i] && toca(e, caja(x, y - 0.1, 0.8, 0.8))) { e.monedas[i] = true; e.sucesos.push('huella'); }
  });
  n.curas.forEach(([x, y], i) => {
    if (!e.curas[i] && toca(e, caja(x, y - 0.1, 0.9, 0.8))) { e.curas[i] = true; e.vidas = Math.min(reglas.vidasMax, e.vidas + 1); e.sucesos.push('vida'); }
  });
  n.escudos.forEach(([x, y], i) => {
    if (!e.escudos[i] && toca(e, caja(x, y - 0.2, 0.9, 0.9))) { e.escudos[i] = true; e.inmune = reglas.inmunidad; e.sucesos.push('inmune'); }
  });
  n.armas.forEach(([x, y], i) => {
    if (!e.armas[i] && toca(e, caja(x, y - 0.2, 0.9, 0.9))) { e.armas[i] = true; e.armado = true; e.enfundada = false; e.balas += reglas.balas; e.sucesos.push('arma'); }
  });
  n.recargas.forEach(([x, y], i) => {
    if (!e.recargas[i] && toca(e, caja(x, y - 0.2, 0.9, 0.9))) { e.recargas[i] = true; e.armado = true; e.balas += reglas.balas; e.sucesos.push('recarga'); }
  });
  for (const [x, y] of n.controles) {
    if (e.enSuelo && e.x >= x * T && x * T > e.control[0] && Math.abs(e.y - y * T) < 2) { e.control = [x * T, y * T]; e.sucesos.push('control'); }
  }
  if (e.x >= n.meta[0] * T && e.enSuelo) { e.fin = 'ganado'; e.sucesos.push('meta'); }
}
