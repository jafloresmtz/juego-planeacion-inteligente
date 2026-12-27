// El agarre salva en las dos paredes de cada hueco, se agota, resbala y no sirve lejos de la pared.
import { ALTO_J, ANCHO_J, avanzar, crearEstado, type Entrada } from '../src/fisica.ts';
import { CASILLA as T } from '../src/nivel.ts';
import { niveles } from './cargar.ts';

const nada: Entrada = { izq: false, der: false, salto: false };
const E = { ...nada, mano: true }, sube = { ...nada, salto: true };
let fallos = 0, huecos = 0, solos = 0, apoyos = 0;
const exige = (bien: boolean, que: string) => { if (!bien) { fallos++; console.error('FALLA', que); } };

niveles.forEach((n, i) => {
  const suelos = [...n.suelos].sort((a, b) => a[0] - b[0]);
  for (let j = 0; j < suelos.length - 1; j++) {
    const a = suelos[j], b = suelos[j + 1], x0 = (a[0] + a[2]) * T, x1 = b[0] * T;
    if (x1 - x0 < ANCHO_J) continue;
    huecos++;
    const caer = (x: number, y: number) => { const e = crearEstado(n, 1); e.x = x; e.y = y; e.vy = 300; e.enSuelo = false; e.saltos = 2; e.inmune = 60; e.golpe = 60; e.vencidos.fill(true); return e; };
    for (const [x, y, lado] of [[x0 + ANCHO_J / 2 + 10, a[1] * T, 'izquierda'], [x1 - ANCHO_J / 2 - 10, b[1] * T, 'derecha']] as const) {
      const donde = `nivel ${i + 1}, hueco en ${(x0 / T).toFixed(1)}, pared ${lado}`;
      // El caso más difícil: agarrarse casi en el fondo
      for (const hondo of [y + 60, n.alto * T + ALTO_J - 40]) {
        const e = caer(x, hondo);
        avanzar(n, e, E);
        exige(e.agarre !== 0 && e.agarres === 0, `${donde}: no se agarra`);
        for (let p = 0; p < 190 && e.agarre; p++) avanzar(n, e, sube);
        exige(e.enSuelo && e.danos === 0 && Math.abs(e.y - y) < 1, `${donde}: no llega arriba (y=${e.y}, borde ${y})`);
      }
      // Sin pulsar nada (o yendo hacia la pared) se agarra solo; si se aleja, no
      const hacia = lado === 'izquierda' ? { ...nada, izq: true } : { ...nada, der: true };
      const aleja = lado === 'izquierda' ? { ...nada, der: true } : { ...nada, izq: true };
      for (const [en, debe] of [[nada, true], [hacia, true], [aleja, false]] as const) {
        const e = caer(x, y + 30);
        let salvado = false;
        for (let p = 0; p < 12 && !salvado; p++) { avanzar(n, e, en); salvado = !!e.agarre || (debe && (e.movil >= 0 || e.enSuelo)); }
        if (debe) { if (e.agarre) solos++; else apoyos++; }
        // Si no se agarra, solo puede ser porque debajo hay una plataforma
        if (debe && !salvado) { for (let p = 0; p < 120 && !e.enSuelo && !e.agarre && !e.danos; p++) avanzar(n, e, en); salvado = !e.danos; }
        exige(debe ? salvado : !e.agarre || x1 - x0 < 150, `${donde}: agarre solo, ${debe ? 'no lo salva' : 'se agarra aunque se aleja'}`);
      }
      const q = caer(x, y + 60);
      let paso = 0;
      avanzar(n, q, E);
      while (q.agarre && paso++ < 400) avanzar(n, q, nada);
      if (q.movil >= 0) continue; // lo recogió una plataforma móvil: también es una salida
      exige(paso > 170 && paso < 190 && !q.enSuelo, `${donde}: debe resbalar a los 3 s (${paso})`);
      avanzar(n, q, nada); avanzar(n, q, E);
      exige(!q.agarre, `${donde}: se agarra sin usos`);
    }
    if (x1 - x0 > 160) {
      const e = caer((x0 + x1) / 2, Math.max(a[1], b[1]) * T + 60);
      avanzar(n, e, E);
      exige(!e.agarre, `nivel ${i + 1}: se agarra en medio del hueco`);
    }
  }
  const s = crearEstado(n, 3);
  for (let p = 0; p < 40; p++) avanzar(n, s, p % 8 < 4 ? { ...E, salto: true } : nada);
  exige(s.agarres === 3, `nivel ${i + 1}: gasta usos sin estar en un hueco`);
});
console.log(`${fallos ? 'FALLA' : 'OK   '} agarre: ${huecos} huecos, ${solos} agarres solos, ${apoyos} con plataforma debajo, ${fallos} fallos`);
process.exit(fallos ? 1 : 0);
