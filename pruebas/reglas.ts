// En cada nivel caben los 12 carteles, el primero es el de su servicio y la dificultad sube poco a poco.
import { carteles, type Nivel } from '../src/nivel.ts';
import { niveles } from './cargar.ts';

let fallos = 0;
niveles.forEach((n, i) => {
  const c = carteles(n, 12, i);
  const distintos = new Set(c.map((x) => x.texto)).size;
  const bien = distintos === 12 && c[0].texto === i;
  if (!bien) fallos++;
  console.log(`${bien ? 'OK   ' : 'FALLA'} nivel ${i + 1}: ${c.length} carteles, ${distintos} distintos`);
});

// Riesgo: cuánto puede fallar alguien sin práctica. Es una estimación para comparar niveles entre sí.
function riesgo(n: Nivel) {
  let r = 0;
  const s = [...n.suelos].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < s.length; i++) {
    const desde = s[i - 1][0] + s[i - 1][2], g = s[i][0] - desde;
    if (g < 0.1 || n.falsos.some(([x]) => Math.abs(x - desde) < 0.1)) continue;
    r += g <= 2 ? 1 : g <= 3.3 ? 2 : g <= 4.5 ? 3 : 0; // los más anchos se cruzan sobre plataformas
  }
  r += n.moviles.reduce((a, m) => a + (m.dx ? 4 : 3), 0) + n.fragiles.length * 1.5 + n.falsos.length * 3;
  r += n.pinchos.reduce((a, [, , w]) => a + (w > 2 ? 2 : 1), 0) + n.retractiles.reduce((a, [, , w]) => a + (w > 2 ? 2.5 : 1.5), 0);
  return r + n.sierras.reduce((a, x) => a + (x.dx > 4 ? 3 : 2), 0) + n.aplastadores.length * 2 + n.enemigos.reduce((a, m) => a + (m.tipo === 'cazador' ? 3 : m.vida ? 0.8 : n.armas.length ? 0.5 : 1), 0); // con láser, cada enemigo pesa la mitad
}
const riesgos = niveles.map(riesgo);
const suave = riesgos.every((r, i) => !i || (r > riesgos[i - 1] && r - riesgos[i - 1] <= 10)) && riesgos[0] <= 5 && riesgos[1] <= 9;
if (!suave) fallos++;
console.log(`${suave ? 'OK   ' : 'FALLA'} riesgo por nivel: ${riesgos.join(', ')}`);
process.exit(fallos ? 1 : 0);
