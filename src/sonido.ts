// Efectos y música generados por código: sin archivos ni licencias.
export type Canal = 'efectos' | 'musica';
const estado: Record<Canal, boolean> = { efectos: true, musica: true };
for (const c of ['efectos', 'musica'] as const) {
  try { estado[c] = localStorage.getItem(`pi2-${c}`) !== 'no'; } catch { /* sin almacenamiento */ }
}

let audio: AudioContext | null = null;
let salida!: GainNode, suave!: BiquadFilterNode, soplo!: AudioBuffer;
let sonando = false, reloj = 0, paso = 0, cuando = 0;

export const activo = (c: Canal) => estado[c];
export function alternar(c: Canal) {
  estado[c] = !estado[c];
  try { localStorage.setItem(`pi2-${c}`, estado[c] ? 'si' : 'no'); } catch { /* sin almacenamiento */ }
  aplicar();
}
/** El navegador solo permite sonar después de un toque. */
export function despertarSonido() {
  if (!audio) {
    audio = new AudioContext();
    const tope = audio.createDynamicsCompressor();
    salida = audio.createGain(); salida.gain.value = 0.8;
    salida.connect(tope).connect(audio.destination);
    suave = audio.createBiquadFilter(); suave.type = 'lowpass'; suave.frequency.value = 2300; suave.connect(salida);
    soplo = audio.createBuffer(1, audio.sampleRate / 4, audio.sampleRate);
    const d = soplo.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  void audio.resume();
}

function nota(desde: number, hasta: number, t: number, dura: number, forma: OscillatorType, volumen: number, a: AudioNode = salida) {
  const o = audio!.createOscillator(), g = audio!.createGain();
  o.type = forma;
  o.frequency.setValueAtTime(desde, t);
  if (hasta !== desde) o.frequency.exponentialRampToValueAtTime(hasta, t + dura);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(volumen, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  o.connect(g).connect(a);
  o.start(t); o.stop(t + dura + 0.02);
}
function ruido(t: number, dura: number, volumen: number, corte: number, tipo: BiquadFilterType = 'highpass') {
  const s = audio!.createBufferSource(), f = audio!.createBiquadFilter(), g = audio!.createGain();
  s.buffer = soplo; f.type = tipo; f.frequency.value = corte;
  g.gain.setValueAtTime(volumen, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dura);
  s.connect(f).connect(g).connect(salida);
  s.start(t); s.stop(t + dura);
}

// --- Música: acordes, bajo, arpegio, melodía y batería; cada nivel tiene su canción ---
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const VUELTAS = [
  [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],
  [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]],
  [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],
  [[5, 9, 12], [7, 11, 14], [4, 7, 11], [9, 12, 16]],
];
const TONOS = [60, 65, 62, 67, 63, 64, 58, 64, 61, 66];
let cancion = { tono: 60, pulso: 0.125, vuelta: VUELTAS[0], melodia: [] as number[] };
function componer(nivel: number) {
  let s = 4021 + nivel * 977;
  const azar = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const vuelta = VUELTAS[nivel % 4], ESCALA = [0, 2, 4, 7, 9, 12, 14, 16];
  // El compás 3 repite el ritmo del 1 y el 4 el del 2: así la melodía se recuerda
  const ritmos = [0, 1].map(() => Array.from({ length: 16 }, (_, i) => azar() < (i % 4 === 0 ? 0.85 : i % 2 === 0 ? 0.5 : 0.1)));
  const melodia: number[] = [];
  let grado = 3;
  for (let c = 0; c < 4; c++) for (let i = 0; i < 16; i++) {
    if (!ritmos[c % 2][i] || (c === 3 && i > 11)) { melodia.push(-1); continue; }
    if (i === 0) { // cada compás empieza en una nota de su acorde
      const cerca = ESCALA.map((n, g) => [g, vuelta[c].some((x) => (x - n) % 12 === 0) ? Math.abs(g - grado) : 99]).sort((a, b) => a[1] - b[1]);
      grado = cerca[0][0];
    } else grado = Math.max(0, Math.min(7, grado + Math.round((azar() - 0.5) * 3.4)));
    melodia.push(ESCALA[grado]);
  }
  cancion = { tono: TONOS[nivel % 10], pulso: 60 / (112 + nivel * 3) / 4, vuelta, melodia };
}

function secuenciar() {
  if (!audio) return;
  const { tono, pulso, vuelta, melodia } = cancion;
  if (cuando < audio.currentTime) cuando = audio.currentTime + 0.05;
  while (cuando < audio.currentTime + 0.35) {
    const i = paso % 16, compas = Math.floor(paso / 16), acorde = vuelta[compas % 4], seccion = Math.floor(compas / 4) % 4, t = cuando;
    const toca = (n: number, dura: number, forma: OscillatorType, v: number, a?: AudioNode) => nota(hz(tono + n), hz(tono + n), t, pulso * dura, forma, v, a);
    if ([0, 3, 6, 10, 12].includes(i)) toca(acorde[0] - 24, 2.4, 'triangle', 0.17);
    if (i % 2 === 0) toca(acorde[(i / 2) % 3], 1.8, 'triangle', 0.045);
    if (i === 0) for (const n of acorde) toca(n - 12, 15, 'sine', 0.028);
    // La tercera sección descansa de la melodía para que no canse
    const m = melodia[paso % 64];
    if (m >= 0 && seccion !== 2) toca(12 + m, 3, 'square', 0.034, suave);
    if (i === 0 || i === 8 || (i === 14 && compas % 2)) nota(140, 45, t, 0.16, 'sine', 0.3);
    if (i === 4 || i === 12) ruido(t, 0.13, 0.07, 1500);
    if (i % 2 === 0) ruido(t, 0.04, i % 4 === 2 ? 0.035 : 0.018, 7500);
    cuando += pulso; paso++;
  }
}
function aplicar() {
  clearInterval(reloj); reloj = 0;
  if (sonando && estado.musica && !document.hidden) reloj = window.setInterval(secuenciar, 100);
}
export function musica(encendida: boolean, nivel?: number) {
  if (nivel !== undefined) { componer(nivel); paso = 0; }
  sonando = encendida;
  aplicar();
}
document.addEventListener('visibilitychange', aplicar);

// --- Efectos ---
let racha = 0, ultimoLead = 0;
const fila = (t: number, notas: number[], cada: number, dura: number, v: number) => notas.forEach((n, i) => nota(hz(n), hz(n), t + i * cada, dura, 'triangle', v));
const EFECTOS: Record<string, (t: number) => void> = {
  salto: (t) => nota(280, 620, t, 0.15, 'triangle', 0.2),
  doble: (t) => { nota(420, 900, t, 0.18, 'triangle', 0.16); ruido(t, 0.22, 0.1, 900, 'bandpass'); },
  rebote: (t) => { nota(180, 900, t, 0.28, 'triangle', 0.24); nota(360, 1500, t + 0.03, 0.22, 'sine', 0.1); },
  // Los leads seguidos suben de tono
  huella: (t) => {
    racha = t - ultimoLead < 0.9 ? Math.min(racha + 1, 9) : 0; ultimoLead = t;
    fila(t, [79 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][racha], 86 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21][racha]], 0.05, 0.13, 0.12);
  },
  vida: (t) => fila(t, [67, 72, 76, 79], 0.07, 0.24, 0.16),
  inmune: (t) => fila(t, [60, 67, 72, 79, 84], 0.06, 0.35, 0.15),
  aviso: (t) => fila(t, [81, 81], 0.16, 0.09, 0.14),
  cofre: (t) => { nota(90, 60, t + 0.5, 0.3, 'triangle', 0.25); ruido(t + 0.8, 0.25, 0.12, 700, 'bandpass'); fila(t + 1, [60, 64, 67, 72, 76, 79, 84, 88], 0.09, 0.5, 0.13); },
  pergamino: (t) => { ruido(t, 0.25, 0.12, 2600, 'bandpass'); fila(t + 0.3, [72, 76, 79, 84], 0.12, 0.6, 0.12); },
  agarre: (t) => { ruido(t, 0.08, 0.2, 1200, 'bandpass'); nota(300, 520, t, 0.12, 'triangle', 0.2); },
  trepa: (t) => nota(360, 480, t, 0.08, 'triangle', 0.12),
  resbala: (t) => nota(420, 140, t, 0.3, 'triangle', 0.16),
  laser: (t) => { nota(1700, 210, t, 0.16, 'sawtooth', 0.07, suave); nota(2300, 420, t, 0.11, 'square', 0.035, suave); },
  herido: (t) => { nota(980, 620, t, 0.1, 'square', 0.06, suave); ruido(t, 0.06, 0.14, 2600, 'bandpass'); },
  metal: (t) => { nota(660, 610, t, 0.22, 'triangle', 0.16); nota(1490, 1430, t, 0.16, 'sine', 0.08); },
  huye: (t) => { nota(700, 260, t, 0.22, 'square', 0.06, suave); nota(520, 190, t + 0.1, 0.22, 'sawtooth', 0.05, suave); },
  escudo: (t) => { nota(240, 900, t, 0.25, 'triangle', 0.16); nota(480, 1800, t, 0.25, 'sine', 0.06); },
  rebota: (t) => { nota(1500, 1900, t, 0.09, 'sine', 0.09); ruido(t, 0.04, 0.08, 3200, 'bandpass'); },
  alerta: (t) => { nota(150, 150, t, 0.16, 'sawtooth', 0.09, suave); nota(112, 112, t + 0.2, 0.3, 'sawtooth', 0.1, suave); },
  guarda: (t) => { ruido(t, 0.05, 0.12, 1300, 'bandpass'); nota(420, 260, t + 0.03, 0.08, 'triangle', 0.1); },
  saca: (t) => { ruido(t, 0.05, 0.12, 1900, 'bandpass'); nota(280, 560, t + 0.03, 0.1, 'triangle', 0.12); },
  impacto: (t) => { ruido(t, 0.16, 0.2, 900, 'bandpass'); nota(520, 80, t, 0.2, 'triangle', 0.24); },
  choca: (t) => ruido(t, 0.06, 0.09, 2200, 'bandpass'),
  vacio: (t) => nota(190, 150, t, 0.06, 'square', 0.06, suave),
  arma: (t) => { fila(t, [55, 62, 67, 74], 0.07, 0.22, 0.16); nota(200, 1500, t + 0.22, 0.28, 'sawtooth', 0.05, suave); },
  recarga: (t) => { fila(t, [67, 74, 79], 0.06, 0.18, 0.15); ruido(t, 0.07, 0.18, 1500, 'bandpass'); },
  cuelga: (t) => nota(320, 620, t, 0.14, 'triangle', 0.15),
  arriba: (t) => fila(t, [72, 79], 0.07, 0.16, 0.14),
  pisar: (t) => { nota(420, 90, t, 0.18, 'triangle', 0.28); ruido(t, 0.09, 0.14, 700, 'bandpass'); },
  dano: (t) => { nota(300, 70, t, 0.4, 'sawtooth', 0.12, suave); ruido(t, 0.2, 0.15, 400, 'lowpass'); },
  cruje: (t) => { ruido(t, 0.16, 0.2, 500, 'bandpass'); nota(130, 80, t, 0.14, 'triangle', 0.14); },
  golpe: (t) => { nota(110, 34, t, 0.32, 'sine', 0.42); ruido(t, 0.18, 0.2, 260, 'lowpass'); },
  control: (t) => fila(t, [72, 76, 79], 0.08, 0.22, 0.15),
  meta: (t) => { fila(t, [60, 64, 67, 72, 76, 79, 84], 0.1, 0.45, 0.17); fila(t, [67, 71, 74, 79, 83, 86, 91], 0.1, 0.35, 0.05); },
  perdido: (t) => fila(t, [67, 63, 60, 55], 0.2, 0.36, 0.17),
};
export function sonar(suceso: string) {
  if (estado.efectos && audio) EFECTOS[suceso]?.(audio.currentTime);
}
