// Comprueba que el nivel se puede completar sin perder ninguna vida:
// explora combinaciones de botones sobre la misma física que usa el juego.
import { avanzar, crearEstado, type Entrada, type Estado } from '../src/fisica.ts';
import { CASILLA } from '../src/nivel.ts';
import { niveles } from './cargar.ts';

const acciones: Entrada[] = [];
for (const [izq, der] of [[false, true], [false, false], [true, false]])
  for (const salto of [false, true]) acciones.push({ izq, der, salto });

const clonar = (e: Estado): Estado => ({
  ...e,
  monedas: e.monedas.slice(),
  curas: e.curas.slice(), escudos: e.escudos.slice(), vencidos: e.vencidos.slice(), armas: e.armas.slice(), recargas: e.recargas.slice(),
  control: [e.control[0], e.control[1]],
  fragiles: e.fragiles.map((f) => ({ ...f })),
  caza: e.caza.slice(),
  aplastadores: e.aplastadores.map((a) => ({ ...a })),
});
const clave = (e: Estado) =>
  [Math.round(e.x / 14), Math.round(e.y / 14), Math.round(e.vx / 170), Math.round(e.vy / 250), e.saltos,
    e.saltoAntes ? 1 : 0, e.repisa, e.caza.map((c) => (c?.activo ? Math.round(c.x / 40) : '')).join(''), e.inmune > 0 ? 1 : 0, Math.floor((e.t % 6) / 0.5), e.aplastadores.map((a) => a.fase[0]).join(''),
    e.fragiles.map((f) => (f.caido >= 0 ? 2 : f.reloj >= 0 ? 1 : 0)).join('')].join();

/** Repite el recorrido con agarres disponibles: cuenta los que se gastan sin necesidad. */
function repetir(numero: number, e: Estado) {
  const pasos: Entrada[] = [];
  for (let r = rutas.get(e); r; r = r.antes) pasos.unshift(r.accion);
  const s = crearEstado(niveles[numero], 9);
  for (const a of pasos) for (let i = 0; i < 6 && !s.fin; i++) avanzar(niveles[numero], s, a);
  return 9 - s.agarres;
}

interface Ruta { accion: Entrada; antes?: Ruta }
const rutas = new WeakMap<Estado, Ruta>();

function recorrer(numero: number) {
const nivel = niveles[numero];
let frontera = [crearEstado(nivel)];
const vistos = new Set<string>();
let lejos = 0;
for (let turno = 1; turno <= 2600 && frontera.length; turno++) {
  const nuevos: Estado[] = [];
  for (const base of frontera) {
    for (const accion of acciones) {
      const e = clonar(base);
      rutas.set(e, { accion, antes: rutas.get(base) });
      for (let i = 0; i < 6 && !e.fin; i++) {
        avanzar(nivel, e, accion);
        if (e.danos) break;
      }
      if (e.danos) continue;
      if (e.fin === 'ganado') {
        console.log(`OK    nivel ${numero + 1} completable sin daño en ${e.t.toFixed(1)} s, ${repetir(numero, e)} agarres gastados de más`);
        return true;
      }
      const k = clave(e);
      if (vistos.has(k)) continue;
      vistos.add(k);
      lejos = Math.max(lejos, e.x);
      nuevos.push(e);
    }
  }
  nuevos.sort((a, b) => b.x - a.x);
  frontera = nuevos.slice(0, Number(process.env.HAZ) || 220);
}
console.error(`FALLA nivel ${numero + 1}. Punto más lejano: casilla ${(lejos / CASILLA).toFixed(1)}`);
return false;
}

const pedidos = process.argv.slice(2).map(Number);
const hechos = niveles.map((_, i) => i).filter((i) => !pedidos.length || pedidos.includes(i + 1)).map(recorrer);
process.exit(hechos.every(Boolean) ? 0 : 1);
