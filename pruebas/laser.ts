// El láser tiene disparos limitados, una sola recarga y vence enemigos; las plataformas colgantes se alcanzan desde el suelo.
import { ALTO_J, avanzar, crearEstado, enemigoAhora, macizos, type Entrada } from '../src/fisica.ts';
import { CASILLA as T, reglas } from '../src/nivel.ts';
import { niveles } from './cargar.ts';

const nada: Entrada = { izq: false, der: false, salto: false }, fuego = { ...nada, laser: true };
let fallos = 0;
const exige = (bien: boolean, que: string) => { if (!bien) { fallos++; console.error('FALLA', que); } };

let enemigos = 0;
niveles.forEach((n, i) => {
  const N = `nivel ${i + 1}`;
  exige(n.armas.length === (i >= 5 ? 1 : 0) && n.recargas.length === (i >= 5 ? 1 : 0), `${N}: arma o recarga de más o de menos`);
  const s = crearEstado(n);
  for (let p = 0; p < 60; p++) avanzar(n, s, fuego);
  exige(!s.disparos, `${N}: dispara sin láser`);
  if (i < 5) return;
  const en = (x: number, y: number) => { const e = crearEstado(n); e.x = (x + 0.4) * T; e.y = y * T; e.golpe = 99; return e; };
  const a = en(...n.armas[0]);
  a.y += T; avanzar(n, a, nada);
  exige(a.armado && a.balas === reglas.balas, `${N}: no recoge el láser`);
  a.inmune = 99;
  for (let p = 0; p < 600; p++) avanzar(n, a, fuego);
  exige(a.disparos === reglas.balas && a.balas === 0, `${N}: disparos sin límite (${a.disparos})`);
  [a.x, a.y] = [(n.recargas[0][0] + 0.4) * T, (n.recargas[0][1] + 1) * T];
  avanzar(n, a, nada); avanzar(n, a, nada);
  exige(a.balas === reglas.balas, `${N}: la recarga debe servir una sola vez (${a.balas})`);
  // Un disparo de frente vence a cada enemigo
  n.enemigos.forEach((m, k) => {
    const e = crearEstado(n), q = enemigoAhora(n, e, k, 0);
    e.armado = true; e.balas = 99; e.x = q.x - 150; e.y = m.y * T; e.golpe = 99; e.inmune = 99; e.mirando = 1;
    n.enemigos.forEach((_, z) => { if (z !== k) e.vencidos[z] = true; });
    for (let p = 0; p < (m.tipo === 'cazador' ? 900 : 100) && !e.vencidos[k]; p++) { e.x = q.x - 150; e.y = m.y * T; e.vy = 0; e.golpe = 99; e.danos = 0; avanzar(n, e, fuego); }
    enemigos++;
    const pide = m.vida ?? 1;
    let golpes = 0;
    if (e.vencidos[k]) golpes = pide - Math.max(0, e.aguantan[k]);
    exige(golpes === pide, `${N}: el enemigo ${k + 1} debe caer con ${pide} disparos`);
    exige(e.vencidos[k], `${N}: el láser no alcanza al enemigo ${k + 1} (${m.tipo})`);
  });
});

// El cazador: despierta al acercarse, persigue sin salir de su zona, no cae pisándolo y hace daño de frente
let cazadores = 0;
const duelos: string[] = [];
niveles.forEach((n, i) => n.enemigos.forEach((m, k) => {
  if (m.tipo !== 'cazador') return;
  cazadores++;
  const N = `nivel ${i + 1}, cazador en ${m.x}`, solo = (x: number, y: number) => { const e = crearEstado(n); e.x = x; e.y = y; e.vencidos = e.vencidos.map((_, z) => z !== k); return e; };
  const p = solo((m.x + (m.hasta - m.x) * 0.7 - 7) * T, m.y * T), x0 = p.caza[k]!.x;
  for (let q = 0; q < 30; q++) avanzar(n, p, nada);
  exige(p.caza[k]!.activo && p.caza[k]!.x < x0, `${N}: no persigue`);
  for (let q = 0; q < 400 && !p.danos; q++) { avanzar(n, p, nada); const x = p.caza[k]!.x / T; exige(x >= m.x && x <= m.hasta, `${N}: sale de su zona`); }
  exige(p.danos === 1, `${N}: no hace daño al alcanzarte`);
  exige(m.vida === 5, `${N}: debe aguantar 5 disparos`);
  // Al primer disparo huye; al segundo seguido se cubre y los siguientes rebotan sin gastarse
  const h = solo((m.x + (m.hasta - m.x) * 0.7 - 4) * T, m.y * T);
  h.armado = true; h.balas = 20; h.inmune = 99;
  let huyo = 0, x1 = 0;
  for (let q = 0; q < 60; q++) { avanzar(n, h, fuego); if (h.sucesos.includes('huye')) { huyo++; x1 = h.caza[k]!.x; } }
  exige(huyo === 1 && h.caza[k]!.x > x1 + 60, `${N}: no huye al primer disparo`);
  exige(h.aguantan[k] === 3, `${N}: debe recibir 2 disparos por asalto (le quedan ${h.aguantan[k]})`);
  exige(h.balas === 20 - 2 - h.tiros.length, `${N}: los disparos contra el escudo no deben gastarse`);
  // Un duelo sencillo: seguirlo, disparar de lejos y saltarlo si se acerca
  const v = solo((m.x + 6) * T, m.y * T);
  v.armado = true; v.balas = reglas.balas; v.vidas = 7;
  for (let q = 0; q < 3600 && !v.vencidos[k] && !v.fin; q++) {
    const c = v.caza[k]!, dx = c.x - v.x, lejos = Math.abs(dx), viene = c.vx * dx < -1;
    const salta = viene && lejos < 190 || !v.enSuelo && v.vy < 0 || !v.enSuelo && lejos < 90;
    const alto = v.y < m.y * T - 2, der = !v.enSuelo || alto ? (v.vx || dx) > 0 : dx > 0, corre = alto || salta || lejos > 260 || v.mirando * dx < 0;
    avanzar(n, v, { izq: corre && !der, der: corre && der, salto: salta && (v.enSuelo || q % 40 > 1), laser: !alto && !c.escudo && v.mirando * dx > 0 && lejos < 520 && q % 16 === 0 });
  }
  exige(v.vencidos[k], `${N}: el duelo sencillo no lo vence (quedan ${v.aguantan[k]}, balas ${v.balas}, vidas ${v.vidas})`);
  duelos.push(`${v.t.toFixed(0)} s, ${reglas.balas - v.balas} balas, ${v.danos} golpes`);
  const s = solo(p.caza[k]!.x, 0);
  s.x = s.caza[k]!.x; s.y = m.y * T - 130; s.vy = 300; s.enSuelo = false; s.saltos = 2;
  for (let q = 0; q < 12; q++) avanzar(n, s, nada);
  exige(!s.vencidos[k] && !s.danos && s.vy < 0, `${N}: pisarlo debe rebotar sin vencerlo ni herir`);
}));
{
  const n = niveles[7], e = crearEstado(n), G = { ...nada, guarda: true };
  e.armado = true; e.balas = 5;
  avanzar(n, e, G); avanzar(n, e, G);
  exige(e.enfundada, 'la tecla no guarda la pistola');
  avanzar(n, e, nada); avanzar(n, e, G);
  exige(!e.enfundada && e.balas === 5, 'la tecla no saca la pistola');
}

// Desde el suelo, saltando dos veces y manteniendo el salto, se llega a cada plataforma fija
let alcanzadas = 0;
niveles.forEach((n, i) => n.plataformas.forEach(([x, y, w]) => {
  const suelo = Math.min(...macizos(n).filter((c) => (x + w / 2) * T > c.x && (x + w / 2) * T < c.x + c.w).map((c) => c.y));
  let bien = false;
  for (const [px, segundo] of [[x + w / 2, 24], [x + w / 2, 27], [x + 0.4, 24], [x + w - 0.4, 24]]) {
    const e = crearEstado(n);
    e.x = px * T; e.y = suelo; e.golpe = 99; e.inmune = 99; e.vencidos.fill(true);
    for (let p = 0; p < 110 && !bien; p++) { avanzar(n, e, { ...nada, salto: p !== segundo }); bien = e.enSuelo && Math.abs(e.y - y * T) < 1; }
    if (bien) break;
  }
  if (bien) alcanzadas++;
  exige(bien, `nivel ${i + 1}: no se puede subir a la plataforma en ${x} desde el suelo (altura ${(suelo / T - y).toFixed(1)}, robot ${(ALTO_J / T).toFixed(1)})`);
}));
console.log(`      duelos: ${duelos.join(' · ')}`);
console.log(`${fallos ? 'FALLA' : 'OK   '} láser: ${enemigos} enemigos caen con los disparos previstos; ${cazadores} cazadores; ${alcanzadas} plataformas colgantes alcanzables desde el suelo; ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
