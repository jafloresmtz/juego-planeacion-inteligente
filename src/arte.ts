// Todos los dibujos del juego, hechos por código al arrancar: nítidos en cualquier pantalla y sin archivos.
import type { Tema } from './temas.ts';

export type K = CanvasRenderingContext2D;
export type P = [number, number];
export type Poner = (clave: string, ancho: number, alto: number, escala: number, dibujar: (k: K) => void) => void;

export const TINTA = '#061A33';
const TEAL = '#0A9DA6', TEAL2 = '#056E7C', CIAN = '#19D6DA', BLANCO = '#FFFFFF', ORO = '#FFC145', ROJO = '#EF4B5B';

// --- Utilidades ---
export const grad = (k: K, x0: number, y0: number, x1: number, y1: number, ...colores: string[]) => {
  const g = k.createLinearGradient(x0, y0, x1, y1);
  colores.forEach((c, i) => g.addColorStop(i / (colores.length - 1), c));
  return g;
};
type Color = string | CanvasGradient;
export const relleno = (k: K, color: Color) => { k.fillStyle = color; k.fill(); };
export const contorno = (k: K, w = 5, color: Color = TINTA) => { k.lineWidth = w; k.strokeStyle = color; k.stroke(); };
export const rr = (k: K, x: number, y: number, w: number, h: number, r: number | number[]) => { k.beginPath(); k.roundRect(x, y, w, h, r); };
export const circulo = (k: K, x: number, y: number, r: number) => { k.beginPath(); k.arc(x, y, r, 0, Math.PI * 2); };
export const linea = (k: K, pts: P[], w: number, color: Color) => { k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); contorno(k, w, color); };
export const poligono = (k: K, pts: P[]) => { k.beginPath(); pts.forEach(([x, y], i) => (i ? k.lineTo(x, y) : k.moveTo(x, y))); k.closePath(); };
export const letra = (k: K, t: string, x: number, y: number, size: number, color: Color) => {
  k.font = `700 ${size}px "Space Grotesk", system-ui`; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillStyle = color; k.fillText(t, x, y);
};
export function engrane(k: K, x: number, y: number, r: number, dientes = 8, giro = 0) {
  k.beginPath();
  for (let i = 0; i < dientes; i++) for (const [d, rr2] of [[-0.3, 0.76], [-0.2, 1], [0.2, 1], [0.3, 0.76]] as P[]) {
    const a = giro + ((i + d) / dientes) * Math.PI * 2;
    k.lineTo(x + Math.cos(a) * r * rr2, y + Math.sin(a) * r * rr2);
  }
  k.closePath();
}

// --- Robot: mira a la derecha y apoya los pies en y = 246 ---
interface Pose { pies: [P, P]; toe?: [number, number]; manos: [P, P]; sube?: number; giro?: number; ojos?: 'normal' | 'cerrados' | 'feliz' | 'susto' }

/** Punto medio de una articulación entre a y b con dos huesos de largo l. */
function codo([ax, ay]: P, [bx, by]: P, l: number, lado: number): P {
  const dx = bx - ax, dy = by - ay, D = Math.hypot(dx, dy) || 1, d = Math.min(D, 2 * l - 0.1);
  const h = Math.sqrt(l * l - (d * d) / 4);
  return [(ax + bx) / 2 + (dy / D) * h * lado, (ay + by) / 2 - (dx / D) * h * lado];
}
function extremidad(k: K, pts: P[], color: string, w: number) { linea(k, pts, w + 9, TINTA); linea(k, pts, w, color); }

function robot(k: K, { pies, toe = [0, 0], manos, sube = 0, giro = 0, ojos = 'normal' }: Pose) {
  const cx = 126, cy = 192 - sube;
  // Los puntos del cuerpo giran con él, para que brazos y piernas no se despeguen
  const g = ([x, y]: P): P => [cx + (x - cx) * Math.cos(giro) - (y - 192) * Math.sin(giro), cy + (x - cx) * Math.sin(giro) + (y - 192) * Math.cos(giro)];
  const pierna = (i: 0 | 1, color: string) => {
    const cadera = g([i ? 138 : 114, 188]), pie = pies[i];
    extremidad(k, [cadera, codo(cadera, pie, 25, 1), pie], color, 13);
    k.save(); k.translate(pie[0], pie[1]); k.rotate(toe[i]);
    rr(k, -13, -7, 38, 22, [11, 14, 7, 7]); relleno(k, grad(k, 0, -7, 0, 15, i ? '#22C3CB' : TEAL, TEAL2)); contorno(k, 4.5);
    linea(k, [[-9, 10], [21, 10]], 4, '#BFF4F5');
    k.restore();
  };
  const brazo = (i: 0 | 1, color: string) => {
    const hombro = g([i ? 158 : 96, 150]), mano = manos[i];
    extremidad(k, [hombro, codo(hombro, mano, 22, -1), mano], color, 11);
    circulo(k, mano[0], mano[1], 10); relleno(k, i ? CIAN : TEAL); contorno(k, 4.5);
  };
  brazo(0, '#9DB9C9');
  // Mochila propulsora: es la que da el doble salto
  k.save(); k.translate(cx, cy); k.rotate(giro); k.translate(-cx, -192);
  rr(k, 72, 140, 28, 46, 10); relleno(k, grad(k, 72, 0, 100, 0, TEAL2, TEAL)); contorno(k);
  rr(k, 76, 184, 18, 10, 3); relleno(k, '#5C7488'); contorno(k, 4);
  k.restore();
  pierna(0, '#9DB9C9'); pierna(1, '#DCEAF1');

  k.save(); k.translate(cx, cy); k.rotate(giro); k.translate(-cx, -192);
  rr(k, 90, 134, 74, 62, 22); relleno(k, grad(k, 90, 134, 164, 196, BLANCO, '#B7D0DD')); contorno(k, 6);
  engrane(k, 131, 166, 19); relleno(k, grad(k, 0, 147, 0, 185, CIAN, TEAL)); contorno(k, 3.5);
  circulo(k, 131, 166, 6.5); relleno(k, BLANCO); contorno(k, 3);
  // Antena
  linea(k, [[122, 52], [117, 27]], 6, TINTA);
  circulo(k, 116, 21, 10); relleno(k, ORO); contorno(k, 4.5); circulo(k, 113, 18, 3); relleno(k, '#FFF3D0');
  // Cabeza
  rr(k, 58, 84, 20, 36, 9); relleno(k, TEAL); contorno(k);
  rr(k, 64, 48, 130, 94, 38); relleno(k, grad(k, 80, 48, 170, 142, BLANCO, '#F0F7FA', '#AFCBDA')); contorno(k, 6);
  k.globalAlpha = 0.9; linea(k, [[92, 60], [132, 58]], 6, BLANCO); k.globalAlpha = 1;
  rr(k, 90, 68, 98, 58, 25); relleno(k, grad(k, 0, 68, 0, 126, '#123B66', '#03101F')); contorno(k, 4);
  k.save(); k.clip(); k.globalAlpha = 0.13; poligono(k, [[104, 60], [132, 60], [108, 130], [80, 130]]); relleno(k, BLANCO); k.restore();
  k.shadowColor = CIAN; k.shadowBlur = 9;
  const ex = [125, 160];
  if (ojos === 'normal') for (const x of ex) { rr(k, x - 7, 82, 14, 23, 7); relleno(k, '#5FF3F5'); }
  if (ojos === 'cerrados') for (const x of ex) linea(k, [[x - 8, 95], [x + 8, 95]], 5, '#5FF3F5');
  if (ojos === 'feliz') for (const x of ex) { k.beginPath(); k.arc(x, 99, 9, Math.PI * 1.1, Math.PI * 1.9); contorno(k, 6, '#5FF3F5'); }
  if (ojos === 'susto') for (const x of ex) { circulo(k, x, 92, 9); contorno(k, 5, '#FF9AA5'); }
  if (ojos === 'susto') { circulo(k, 143, 113, 4); relleno(k, '#FF9AA5'); }
  else { k.beginPath(); k.arc(143, 106, ojos === 'feliz' ? 11 : 8, 0.25 * Math.PI, 0.75 * Math.PI); contorno(k, 4, '#5FF3F5'); }
  k.shadowBlur = 0;
  if (ojos === 'normal') for (const x of ex) { circulo(k, x + 2, 88, 3); relleno(k, BLANCO); }
  k.restore();
  brazo(1, '#E6F1F6');
}

export const CUADROS = 12;
function crearRobot(poner: Poner) {
  const pinta = (nombre: string, pose: Pose) => poner(`robot_${nombre}`, 256, 256, 1, (k) => robot(k, pose));
  for (let i = 0; i < CUADROS; i++) {
    const f = (i / CUADROS) * Math.PI * 2;
    const pie = (p: number, x: number): P => [x - Math.cos(p) * 29, 231 - Math.max(0, Math.sin(p)) * 26];
    const punta = (p: number) => (Math.sin(p) > 0 ? Math.cos(p) * 0.7 : 0);
    const bote = Math.abs(Math.sin(f)) * 7;
    pinta(`correr_${i}`, {
      pies: [pie(f, 120), pie(f + Math.PI, 124)], toe: [punta(f), punta(f + Math.PI)], sube: bote, giro: 0.1,
      manos: [[106 - Math.cos(f + Math.PI) * 25, 178 - bote - Math.abs(Math.cos(f)) * 9], [164 - Math.cos(f) * 25, 180 - bote - Math.abs(Math.cos(f)) * 11]],
    });
  }
  const quieto: Pose = { pies: [[110, 231], [140, 231]], manos: [[84, 184], [172, 184]] };
  pinta('quieto', quieto);
  pinta('respira', { ...quieto, sube: -2, manos: [[83, 187], [173, 187]] });
  pinta('parpadeo', { ...quieto, ojos: 'cerrados' });
  pinta('sube', { pies: [[100, 226], [150, 212]], toe: [0.7, 0.3], manos: [[84, 188], [190, 118]], sube: 8, giro: 0.08 });
  pinta('doble', { pies: [[104, 218], [138, 214]], toe: [0.6, 0.5], manos: [[72, 140], [188, 132]], sube: 10, giro: 0.14, ojos: 'feliz' });
  pinta('baja', { pies: [[104, 224], [152, 226]], toe: [0.25, -0.2], manos: [[66, 122], [192, 116]], sube: 6, giro: -0.05 });
  pinta('dano', { pies: [[96, 224], [160, 222]], toe: [0.3, -0.4], manos: [[66, 112], [196, 110]], sube: 8, giro: -0.18, ojos: 'susto' });
  // Agarrado a la pared, que queda a su derecha
  pinta('trepa_0', { pies: [[158, 226], [170, 200]], toe: [-0.7, -0.9], manos: [[186, 122], [192, 92]], sube: 4, giro: 0.06 });
  pinta('trepa_1', { pies: [[168, 204], [160, 228]], toe: [-0.9, -0.7], manos: [[188, 96], [190, 124]], sube: 8, giro: 0.06 });
  pinta('feliz', { pies: [[106, 228], [146, 228]], manos: [[70, 104], [198, 100]], sube: 4, ojos: 'feliz' });
}

// --- Objetos, enemigos y trampas ---
export function crearSprites(poner: Poner) {
  crearRobot(poner);
  poner('lead', 60, 60, 2, (k) => {
    circulo(k, 30, 30, 25); relleno(k, grad(k, 10, 5, 50, 55, '#8DF6F3', CIAN, TEAL)); contorno(k, 4.5);
    circulo(k, 30, 30, 19.5); contorno(k, 2, 'rgba(255,255,255,.75)');
    circulo(k, 30, 24, 7.5); relleno(k, BLANCO);
    k.beginPath(); k.arc(30, 45, 13, Math.PI * 1.07, Math.PI * 1.93); k.closePath(); relleno(k, BLANCO);
  });
  poner('foco', 92, 92, 2, (k) => {
    const r = k.createRadialGradient(46, 40, 8, 46, 40, 44); r.addColorStop(0, 'rgba(255,225,120,.95)'); r.addColorStop(1, 'rgba(255,225,120,0)');
    k.fillStyle = r; k.fillRect(0, 0, 92, 92);
    k.beginPath(); k.moveTo(36, 62); k.bezierCurveTo(36, 54, 24, 50, 24, 36); k.arc(46, 36, 22, Math.PI, 0); k.bezierCurveTo(68, 50, 56, 54, 56, 62); k.closePath();
    relleno(k, grad(k, 30, 14, 60, 62, '#FFF6C9', '#FFD54A', '#FFAE2B')); contorno(k, 4.5);
    linea(k, [[39, 38], [46, 46], [53, 38]], 3.5, '#B86A00'); linea(k, [[46, 46], [46, 60]], 3.5, '#B86A00');
    rr(k, 36, 62, 20, 15, 5); relleno(k, '#C9D8E2'); contorno(k, 4); linea(k, [[38, 69], [54, 69]], 2.5, TINTA);
    k.globalAlpha = 0.9; linea(k, [[33, 30], [37, 23]], 4, BLANCO);
  });
  poner('escudo', 104, 112, 2, (k) => {
    const forma = (e: number) => { k.beginPath(); k.moveTo(52, 8 + e); k.quadraticCurveTo(74, 20 + e * 0.6, 94 - e, 21 + e * 0.6); k.bezierCurveTo(95 - e, 62, 80 - e * 0.6, 90 - e * 0.6, 52, 104 - e); k.bezierCurveTo(24 + e * 0.6, 90 - e * 0.6, 9 + e, 62, 10 + e, 21 + e * 0.6); k.quadraticCurveTo(30, 20 + e * 0.6, 52, 8 + e); k.closePath(); };
    forma(0); relleno(k, grad(k, 10, 8, 94, 104, '#FFE08A', ORO, '#D98A14')); contorno(k, 5);
    forma(11); relleno(k, grad(k, 20, 18, 84, 94, '#27C9CF', TEAL2)); contorno(k, 3);
    letra(k, 'IA', 52, 55, 32, BLANCO);
  });
  // Virus de spam: mira hacia donde camina, sin voltear la imagen
  for (const [lado, d] of [['i', -1], ['d', 1]] as const) for (const c of [0, 1]) {
    poner(`spam_${lado}${c}`, 96, 84, 2, (k) => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2 + c * 0.22 + 0.2, x = 48 + Math.cos(a) * 36, y = 44 + Math.sin(a) * 33;
        linea(k, [[48, 44], [x, y]], 9, TINTA); linea(k, [[48, 44], [x, y]], 4, '#B42B4E');
        circulo(k, x, y, 6); relleno(k, '#FF7B88'); contorno(k, 3.5);
      }
      circulo(k, 48, 44, 27); relleno(k, grad(k, 28, 18, 68, 72, '#FF8D8F', ROJO, '#A81F4B')); contorno(k, 5);
      for (const x of [48 + d * 6 - 11, 48 + d * 6 + 11]) { circulo(k, x, 39, 8.5); relleno(k, BLANCO); contorno(k, 3); circulo(k, x + d * 3, 40, 4); relleno(k, TINTA); }
      const cx = 48 + d * 6;
      linea(k, [[cx - 20, 26], [cx - 4, 32]], 5, TINTA); linea(k, [[cx + 20, 26], [cx + 4, 32]], 5, TINTA);
      k.beginPath(); k.arc(cx, 63, 9, Math.PI * 1.15, Math.PI * 1.85); contorno(k, 4.5);
    });
    // Error humano: una ventana de aviso con patas
    poner(`error_${lado}${c}`, 96, 78, 2, (k) => {
      for (const [x, s] of [[34, c ? 6 : -6], [62, c ? -6 : 6]]) { linea(k, [[x, 56], [x + s, 68]], 9, TINTA); rr(k, x + s - 8 + d * 3, 66, 17, 9, 4); relleno(k, TINTA); }
      rr(k, 10, 8, 76, 54, 11); relleno(k, grad(k, 0, 8, 0, 62, '#FFFBEF', '#FFE3A3')); contorno(k, 5);
      rr(k, 12.5, 10.5, 71, 15, [9, 9, 0, 0]); relleno(k, '#F2762E');
      linea(k, [[71, 14.5], [77, 21]], 3, BLANCO); linea(k, [[77, 14.5], [71, 21]], 3, BLANCO);
      for (const x of [20, 28]) { circulo(k, x, 18, 2.6); relleno(k, '#FFE9C9'); }
      const cx = 48 + d * 7;
      for (const x of [cx - 11, cx + 11]) { rr(k, x - 5, 33, 10, 13, 5); relleno(k, TINTA); circulo(k, x + d * 1.5, 37, 2.2); relleno(k, BLANCO); }
      linea(k, [[cx - 19, 28], [cx - 6, 32]], 4, TINTA); linea(k, [[cx + 19, 28], [cx + 6, 32]], 4, TINTA);
      linea(k, [[cx - 6, 54], [cx, 51], [cx + 6, 54]], 3.5, TINTA);
    });
  }
  // Virus volador: hélice, un solo ojo y antenas
  for (const [lado, d] of [['i', -1], ['d', 1]] as const) for (const c of [0, 1]) poner(`virus_${lado}${c}`, 96, 84, 2, (k) => {
    linea(k, [[48, 24], [48, 12]], 7, TINTA);
    k.beginPath(); k.ellipse(48, 11, c ? 34 : 15, 5, 0, 0, Math.PI * 2); relleno(k, '#CFE3EE'); contorno(k, 3.5);
    for (const s of [-1, 1]) { linea(k, [[48 + s * 20, 58], [48 + s * 30, 72], [48 + s * 22, 78]], 9, TINTA); linea(k, [[48 + s * 20, 58], [48 + s * 30, 72], [48 + s * 22, 78]], 4, '#B79BFF'); }
    k.beginPath(); k.ellipse(48, 45, 32, 23, 0, 0, Math.PI * 2); relleno(k, grad(k, 0, 22, 0, 68, '#B99BFF', '#7A4BC2', '#4A2788')); contorno(k, 5);
    k.beginPath(); k.ellipse(38, 32, 11, 4, -0.3, 0, Math.PI * 2); relleno(k, 'rgba(255,255,255,.4)');
    const x = 48 + d * 9; circulo(k, x, 46, 13.5); relleno(k, '#1B0F33'); contorno(k, 4); circulo(k, x + d * 2, 46, 7.5); relleno(k, ROJO); circulo(k, x + d * 3.5, 43.5, 2.6); relleno(k, BLANCO);
    linea(k, [[x - 15, 32], [x + 15, 34 + d * 1]], 5, TINTA);
  });
  // Robot cazador: metal oscuro, visor rojo; paso alternado y mira hacia donde va
  for (const [lado, d] of [['i', -1], ['d', 1]] as const) for (const c of [0, 1]) poner(`cazador_${lado}${c}`, 120, 132, 2, (k) => {
    k.translate(60, 0); k.scale(d, 1);
    const metal = grad(k, 0, 40, 0, 120, '#8996A6', '#4A5666', '#232C38'), hueso = (pts: P[], w: number) => { linea(k, pts, w + 6, TINTA); linea(k, pts, w, '#76869A'); };
    // Piernas y pies
    for (const s of [-1, 1]) { const p = (c ? s : -s) * 9; hueso([[s * 9, 86], [s * 9 + p * 0.6 + 4, 102], [s * 9 + p, 116]], 7); circulo(k, s * 9 + p * 0.6 + 4, 102, 5); relleno(k, ROJO); contorno(k, 3); rr(k, s * 9 + p - 10, 114, 25, 11, 4); relleno(k, '#313C4A'); contorno(k, 4); }
    // Brazo de atrás
    hueso([[-20, 56], [-30, 68], [-14, 78]], 7);
    // Torso con núcleo encendido y costillas
    poligono(k, [[-26, 46], [26, 46], [19, 78], [12, 90], [-12, 90], [-19, 78]]); relleno(k, metal); contorno(k, 5);
    for (const y of [70, 78]) linea(k, [[-12, y], [12, y]], 3, 'rgba(6,26,51,.55)');
    circulo(k, 0, 58, 8.5); relleno(k, '#2B0A12'); contorno(k, 3.5); circulo(k, 0, 58, 5); relleno(k, '#FF3B4E'); circulo(k, -1.5, 56.500, 1.700); relleno(k, BLANCO);
    // Hombreras
    for (const s of [-1, 1]) { circulo(k, s * 26, 50, 10); relleno(k, grad(k, 0, 40, 0, 60, '#A7B4C2', '#4A5666')); contorno(k, 4.5); }
    // Brazo de adelante, extendido con garra
    hueso([[25, 56], [38, 66], [50, 58]], 8); for (const s of [-1, 1]) linea(k, [[50, 58], [57, 58 + s * 7], [58, 58 + s * 2]], 4.5, TINTA);
    // Cabeza angulosa, visor y mandíbula
    linea(k, [[0, 42], [0, 48]], 13, TINTA);
    poligono(k, [[-20, 12], [-12, 4], [14, 4], [23, 13], [22, 30], [14, 42], [-9, 42], [-20, 32]]); relleno(k, grad(k, 0, 4, 0, 42, '#B9C5D1', '#6C7B8C', '#37424F')); contorno(k, 5);
    poligono(k, [[-10, 15], [23, 17], [22, 27], [-8, 25]]); relleno(k, '#1A0509'); contorno(k, 3);
    linea(k, [[1, 21], [18, 22]], 6, '#FF3B4E'); circulo(k, 13, 21.500, 3); relleno(k, '#FFE3E6');
    for (const x of [0, 6, 12]) linea(k, [[x, 32], [x, 38]], 3, TINTA);
    linea(k, [[-13, 6], [-19, -1]], 4, TINTA); circulo(k, -19, 1, 3); relleno(k, ROJO);
  });
  // Casco de los enemigos blindados
  poner('casco', 84, 46, 2, (k) => {
    k.beginPath(); k.moveTo(8, 38); k.bezierCurveTo(8, -6, 76, -6, 76, 38); k.closePath(); relleno(k, grad(k, 0, 4, 0, 38, '#F1F6F9', '#A3B5C3', '#5F7487')); contorno(k, 5);
    rr(k, 3, 32, 78, 11, 5); relleno(k, '#7F93A5'); contorno(k, 4.5); for (const x of [16, 42, 68]) { circulo(k, x, 37.500, 2.400); relleno(k, TINTA); }
    poligono(k, [[36, 5], [48, 5], [46, 32], [38, 32]]); relleno(k, ORO); contorno(k, 3.5); linea(k, [[20, 20], [27, 13]], 4, 'rgba(255,255,255,.8)');
  });
  // Pistola láser: "d" y "i" para no voltear las luces
  const pistola = (k: K, d: number) => {
    k.save(); k.translate(40, 26); k.scale(d, 1);
    poligono(k, [[-22, 4], [-8, 4], [-12, 22], [-26, 22]]); relleno(k, '#33475C'); contorno(k, 4);
    rr(k, -28, -13, 44, 19, 8); relleno(k, grad(k, 0, -13, 0, 6, BLANCO, '#C4D6E1', '#7F98AA')); contorno(k, 4);
    rr(k, 14, -8, 18, 9, 4); relleno(k, '#33475C'); contorno(k, 3.5); circulo(k, 33, -3.5, 4.5); relleno(k, ORO); contorno(k, 3);
    rr(k, -17, -8, 22, 7, 3.5); relleno(k, CIAN); contorno(k, 2.5); linea(k, [[-6, 8], [-2, 12], [4, 7]], 3, TINTA);
    k.restore();
  };
  poner('pistola_d', 80, 52, 2, (k) => pistola(k, 1)); poner('pistola_i', 80, 52, 2, (k) => pistola(k, -1));
  poner('arma', 104, 96, 2, (k) => {
    const r = k.createRadialGradient(52, 48, 6, 52, 48, 46); r.addColorStop(0, 'rgba(255,225,120,.95)'); r.addColorStop(1, 'rgba(255,225,120,0)'); k.fillStyle = r; k.fillRect(0, 0, 104, 96);
    k.translate(12, 22); pistola(k, 1);
  });
  poner('recarga', 84, 92, 2, (k) => {
    const r = k.createRadialGradient(42, 46, 6, 42, 46, 42); r.addColorStop(0, 'rgba(95,243,245,.9)'); r.addColorStop(1, 'rgba(95,243,245,0)'); k.fillStyle = r; k.fillRect(0, 0, 84, 92);
    rr(k, 32, 14, 20, 10, 3); relleno(k, '#C9D8E2'); contorno(k, 4); rr(k, 20, 22, 44, 56, 10); relleno(k, grad(k, 20, 0, 64, 0, '#2A4A68', '#0E2F54')); contorno(k, 5);
    [['#FF4D5E', 66], ['#FFD54A', 54], ['#58F07A', 42]].forEach(([c, y]) => { rr(k, 27, Number(y) - 8, 30, 8, 3); relleno(k, String(c)); });
    poligono(k, [[46, 25], [34, 50], [42, 50], [38, 72], [52, 44], [44, 44]]); relleno(k, BLANCO); contorno(k, 3);
  });
  poner('rayo', 44, 52, 2, (k) => { poligono(k, [[26, 3], [6, 30], [19, 30], [14, 49], [37, 20], [23, 20]]); relleno(k, grad(k, 0, 3, 0, 49, '#FFE79A', ORO)); contorno(k, 4.5); });
  poner('sierra', 84, 84, 2, (k) => {
    k.translate(42, 42); k.beginPath();
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2, b = ((i + 0.72) / 14) * Math.PI * 2; k.lineTo(Math.cos(a) * 28, Math.sin(a) * 28); k.lineTo(Math.cos(b) * 38, Math.sin(b) * 38); }
    k.closePath(); relleno(k, grad(k, -30, -30, 30, 30, '#FFFFFF', '#9FB4C4', '#5F788C')); contorno(k, 4);
    circulo(k, 0, 0, 19); contorno(k, 2.5, 'rgba(6,26,51,.35)');
    circulo(k, 0, 0, 11); relleno(k, ROJO); contorno(k, 4); circulo(k, -3, -3, 3); relleno(k, '#FFC2C8');
  });
  poner('prensa', 128, 96, 1.6, (k) => {
    rr(k, 4, 4, 120, 88, 14); relleno(k, grad(k, 0, 0, 40, 96, '#8FA6BC', '#53697F', '#33475C')); contorno(k, 6);
    k.save(); rr(k, 7, 70, 114, 19, [0, 0, 11, 11]); k.clip();
    k.fillStyle = ORO; k.fillRect(0, 68, 128, 26);
    for (let x = -20; x < 140; x += 24) { poligono(k, [[x, 94], [x + 12, 94], [x + 24, 68], [x + 12, 68]]); relleno(k, TINTA); }
    k.restore();
    for (const x of [16, 112]) for (const y of [16, 58]) { circulo(k, x, y, 4); relleno(k, '#24384D'); }
    for (const [x, s] of [[43, 1], [85, -1]]) { circulo(k, x, 40, 13); relleno(k, BLANCO); contorno(k, 4); circulo(k, x, 44, 6); relleno(k, ROJO); linea(k, [[x - 17 * s, 20], [x + 13 * s, 31]], 7, TINTA); }
    linea(k, [[50, 62], [57, 57], [64, 62], [71, 57], [78, 62]], 4.5, TINTA);
  });
  poner('trampolin', 80, 44, 2, (k) => {
    linea(k, [[20, 14], [60, 24], [20, 33], [60, 42]], 8, TINTA); linea(k, [[20, 14], [60, 24], [20, 33], [60, 42]], 3.5, '#C9D8E2');
    rr(k, 5, 4, 70, 15, 7.5); relleno(k, grad(k, 0, 4, 0, 19, '#FF8E6B', ROJO)); contorno(k, 4.5);
    linea(k, [[14, 8.5], [58, 8.5]], 3, 'rgba(255,255,255,.7)');
  });
  for (const on of [0, 1]) poner(`bandera_${on}`, 90, 120, 2, (k) => {
    linea(k, [[18, 14], [18, 118]], 10, TINTA); linea(k, [[18, 14], [18, 118]], 4, '#DCE8EF');
    circulo(k, 18, 11, 7); relleno(k, on ? ORO : '#9DB1C0'); contorno(k, 4);
    k.beginPath(); k.moveTo(22, 20); k.bezierCurveTo(44, 10, 56, 34, 82, 22); k.lineTo(82, 62); k.bezierCurveTo(56, 74, 44, 50, 22, 60); k.closePath();
    relleno(k, on ? grad(k, 22, 20, 82, 66, '#2CDDE0', TEAL) : grad(k, 22, 20, 82, 66, '#D5E0E7', '#93A8B7')); contorno(k, 4.5);
    engrane(k, 51, 42, 13); relleno(k, BLANCO); circulo(k, 51, 42, 4.5); relleno(k, on ? TEAL : '#93A8B7');
  });
  poner('corazon', 50, 46, 2, (k) => {
    k.beginPath(); k.moveTo(25, 41); k.bezierCurveTo(-8, 18, 8, -4, 25, 11); k.bezierCurveTo(42, -4, 58, 18, 25, 41); k.closePath();
    relleno(k, grad(k, 8, 4, 40, 40, '#FF8792', ROJO, '#C01F49')); contorno(k, 4); linea(k, [[13, 14], [16, 11]], 5, '#FFD8DC');
  });
  poner('mano', 52, 52, 2, (k) => {
    const dedos: P[][] = [[[17, 26], [15, 13]], [[24, 24], [24, 8]], [[32, 24], [33, 9]], [[39, 27], [42, 15]], [[16, 36], [7, 28]]];
    for (const [w, c] of [[11, TINTA], [5.5, CIAN]] as [number, string][]) {
      for (const d of dedos) linea(k, d, w, c);
      rr(k, 14, 24, 28, 21, 9); relleno(k, c === TINTA ? TEAL : CIAN); if (c === TINTA) contorno(k, 5.5);
    }
  });
  poner('oficina', 520, 440, 1.5, oficina);
  // Partículas
  poner('brillo', 32, 32, 1, (k) => { const r = k.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.4, 'rgba(255,255,255,.7)'); r.addColorStop(1, 'rgba(255,255,255,0)'); k.fillStyle = r; k.fillRect(0, 0, 32, 32); });
  poner('polvo', 24, 24, 1, (k) => { circulo(k, 12, 12, 10); relleno(k, 'rgba(255,255,255,.85)'); });
  poner('fuego', 32, 32, 1, (k) => { const r = k.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#FFF0B0'); r.addColorStop(0.45, 'rgba(255,193,69,.8)'); r.addColorStop(1, 'rgba(255,122,60,0)'); k.fillStyle = r; k.fillRect(0, 0, 32, 32); });
  // Una tira con un confeti de cada color
  poner('papel', 70, 9, 1, (k) => ['#19D6DA', '#FFC145', '#EF4B5B', BLANCO, '#8CE05A'].forEach((c, i) => { k.fillStyle = c; k.fillRect(i * 14, 0, 14, 9); }));
}

/** Meta: las oficinas de Planeación Inteligente. */
function oficina(k: K) {
  const ventanas = (x: number, y: number, w: number, filas: number, cols: number) => {
    const p = w / cols;
    for (let f = 0; f < filas; f++) for (let c = 0; c < cols; c++) { rr(k, x + c * p + 5, y + f * 40, p - 10, 28, 5); relleno(k, (f * 3 + c * 5) % 4 ? grad(k, 0, y + f * 40, 0, y + f * 40 + 28, '#C9FBFA', '#5FD3DA') : '#FFE7A6'); contorno(k, 2.5); }
  };
  rr(k, 24, 150, 130, 296, 12); relleno(k, grad(k, 24, 0, 154, 0, '#2B5F8F', '#1B426B')); contorno(k); ventanas(34, 172, 110, 6, 3);
  rr(k, 366, 120, 130, 326, 12); relleno(k, grad(k, 366, 0, 496, 0, '#2B5F8F', '#16365A')); contorno(k); ventanas(376, 142, 110, 7, 3);
  rr(k, 110, 84, 300, 360, 18); relleno(k, grad(k, 110, 84, 410, 440, '#FFFFFF', '#C6DCE7')); contorno(k, 6); ventanas(130, 206, 260, 3, 5);
  // Letrero
  rr(k, 84, 104, 352, 84, 20); relleno(k, grad(k, 0, 104, 0, 188, '#0D3157', TINTA)); contorno(k, 5, CIAN);
  letra(k, 'PLANEACIÓN', 260, 131, 35, BLANCO); letra(k, 'INTELIGENTE', 260, 166, 31, CIAN);
  // Emblema con el robot del logo
  engrane(k, 260, 52, 50); relleno(k, grad(k, 210, 2, 310, 102, '#164A7A', TINTA)); contorno(k, 4);
  circulo(k, 260, 52, 31); relleno(k, BLANCO); contorno(k, 4, CIAN);
  rr(k, 240, 40, 40, 27, 10); relleno(k, TINTA); circulo(k, 251, 53, 4.5); relleno(k, CIAN); circulo(k, 269, 53, 4.5); relleno(k, CIAN);
  // Entrada
  rr(k, 196, 336, 128, 110, [16, 16, 0, 0]); relleno(k, grad(k, 0, 336, 0, 446, '#27C9CF', TEAL2)); contorno(k, 6);
  rr(k, 208, 350, 48, 96, 6); relleno(k, '#D6FBFB'); contorno(k, 4); rr(k, 264, 350, 48, 96, 6); relleno(k, '#D6FBFB'); contorno(k, 4);
  rr(k, 176, 322, 168, 20, 10); relleno(k, ORO); contorno(k, 5);
  for (const x of [150, 370]) { circulo(k, x, 414, 24); relleno(k, '#2FBF8F'); contorno(k, 4.5); circulo(k, x - 7, 407, 6); relleno(k, '#8CF0C9'); rr(k, x - 15, 424, 30, 22, 5); relleno(k, '#F2762E'); contorno(k, 4.5); }
}

// --- Fondos de 1280×720: se repiten hacia los lados sin costura ---
const W = 1280, H = 720;
const azar = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** Dibuja también a izquierda y derecha para que lo que cruza el borde continúe. */
const continuo = (k: K, fn: () => void) => { for (const dx of [-W, 0, W]) { k.save(); k.translate(dx, 0); fn(); k.restore(); } };

function colinas(k: K, color: Color, base: number, alto: number, semilla: number) {
  const r = azar(semilla), f = [r() * 6, r() * 6, r() * 6];
  k.beginPath(); k.moveTo(0, H);
  for (let x = 0; x <= W; x += 8) { const a = (x / W) * Math.PI * 2; k.lineTo(x, base - alto * (0.5 * Math.sin(a + f[0]) + 0.32 * Math.sin(a * 2 + f[1]) + 0.18 * Math.sin(a * 5 + f[2]))); }
  k.lineTo(W, H); k.closePath(); relleno(k, color);
}
function ciudad(k: K, color: string, luz: string, base: number, bajo: number, alto: number, semilla: number) {
  const r = azar(semilla), cuantos = 13, p = W / cuantos;
  for (let i = 0; i < cuantos; i++) {
    const h = bajo + r() * (alto - bajo), w = p * (0.72 + r() * 0.2), x = i * p + (p - w) / 2, y = base - h, tipo = Math.floor(r() * 4);
    rr(k, x, y, w, h + 200, tipo === 1 ? [w / 2, w / 2, 0, 0] : 7); relleno(k, color);
    if (tipo === 2) { k.fillStyle = color; k.fillRect(x + w * 0.45, y - 34, 5, 40); circulo(k, x + w * 0.45 + 2.5, y - 36, 5); relleno(k, color); }
    if (tipo === 3) { rr(k, x + w * 0.2, y - 16, w * 0.6, 24, 5); relleno(k, color); }
    k.fillStyle = luz;
    for (let fy = y + (tipo === 1 ? w * 0.5 : 18); fy < base - 14; fy += 27) for (let c = 0; c < 3; c++) if (r() > 0.42) k.fillRect(x + w * (0.18 + c * 0.25), fy, w * 0.14, 12);
  }
}
function montanas(k: K, color: string, nieve: string, base: number, alto: number, semilla: number) {
  const r = azar(semilla);
  const picos = Array.from({ length: 6 }, (_, i) => ({ x: (i + 0.2 + r() * 0.5) * W / 6, h: alto * (0.55 + r() * 0.45) }));
  continuo(k, () => picos.forEach(({ x, h }) => {
    const y = base - h, a = h * 0.85;
    poligono(k, [[x - a, base + 60], [x, y], [x + a, base + 60]]); relleno(k, color);
    poligono(k, [[x, y], [x - h * 0.2, y + h * 0.24], [x - h * 0.06, y + h * 0.17], [x + h * 0.05, y + h * 0.27], [x + h * 0.2, y + h * 0.24]]); relleno(k, nieve);
  }));
}

/** Motivo de cada servicio, en una caja de unos 200×200 centrada en el origen. */
type Motivo = (k: K, t: Tema, v: number) => void;
const poste = (k: K, t: Tema, y = 60) => { k.fillStyle = t.medio[1]; k.fillRect(-7, y, 14, 400); };
const MOTIVOS: Record<Tema['motivo'], Motivo> = {
  comunidad(k, t, v) {
    rr(k, -84, -62, 168, 104, 28); relleno(k, t.medio[0]); poligono(k, [[-44, 36], [-52, 78], [-4, 38]]); relleno(k, t.medio[0]);
    if (v % 3 === 0) { k.save(); k.translate(-40, -48); k.scale(1.6, 1.6); k.beginPath(); k.moveTo(25, 41); k.bezierCurveTo(-8, 18, 8, -4, 25, 11); k.bezierCurveTo(42, -4, 58, 18, 25, 41); relleno(k, t.claro); k.restore(); }
    else if (v % 3 === 1) for (const x of [-42, 0, 42]) { circulo(k, x, -10, 13); relleno(k, t.claro); }
    else for (const [y, w] of [[-38, 110], [-14, 124], [10, 78]]) { rr(k, -62, y, w, 13, 6); relleno(k, t.claro); }
  },
  creativos(k, t, v) {
    poste(k, t);
    rr(k, -96, -76, 192, 146, 12); relleno(k, t.medio[1]); rr(k, -84, -64, 168, 122, 6); relleno(k, t.claro);
    if (v % 2) { circulo(k, 40, -28, 16); relleno(k, t.medio[0]); poligono(k, [[-84, 58], [-34, -20], [8, 34], [34, 4], [84, 58]]); relleno(k, t.medio[0]); }
    else { k.beginPath(); k.ellipse(0, -4, 58, 44, -0.2, 0, 7); relleno(k, t.medio[0]); for (const [x, y] of [[-30, -12], [-6, -28], [24, -22], [34, 4]]) { circulo(k, x, y, 8); relleno(k, t.claro); } }
  },
  video(k, t, v) {
    if (v % 2) {
      rr(k, -92, -40, 184, 112, 12); relleno(k, t.medio[0]);
      k.save(); k.translate(-92, -44); k.rotate(-0.16); rr(k, 0, -34, 186, 32, 7); relleno(k, t.medio[1]); for (let x = 12; x < 170; x += 44) { poligono(k, [[x, -4], [x + 18, -34], [x + 36, -34], [x + 18, -4]]); relleno(k, t.claro); } k.restore();
      poligono(k, [[-22, -12], [40, 18], [-22, 48]]); relleno(k, t.claro); poste(k, t, 72);
    } else {
      rr(k, -70, -130, 140, 330, 8); relleno(k, t.medio[0]);
      for (let y = -118; y < 190; y += 26) for (const x of [-62, 48]) { rr(k, x, y, 14, 14, 3); relleno(k, t.claro); }
      for (let y = -112; y < 160; y += 78) { rr(k, -38, y, 76, 62, 5); relleno(k, t.claro); }
    }
  },
  campanas(k, t, v) {
    poste(k, t);
    rr(k, -112, -78, 224, 140, 12); relleno(k, t.medio[1]); rr(k, -100, -66, 200, 116, 7); relleno(k, t.claro);
    if (v % 2) { poligono(k, [[-46, -18], [28, -48], [28, 34], [-46, 6]]); relleno(k, t.medio[0]); rr(k, -66, -20, 26, 28, 7); relleno(k, t.medio[0]); rr(k, -36, 6, 18, 32, 6); relleno(k, t.medio[0]); for (const a of [-0.5, 0, 0.5]) linea(k, [[44, -8 + a * 40], [68, -8 + a * 76]], 7, t.medio[0]); }
    else { letra(k, 'ADS', 0, -4, 78, t.medio[0]); }
  },
  web(k, t, v) {
    rr(k, -116, -84, 232, 160, 14); relleno(k, t.medio[1]); rr(k, -108, -52, 216, 120, 8); relleno(k, t.claro);
    for (const x of [-96, -78, -60]) { circulo(k, x, -68, 6); relleno(k, t.claro); }
    if (v % 2) { linea(k, [[-40, -20], [-72, 8], [-40, 36]], 12, t.medio[0]); linea(k, [[40, -20], [72, 8], [40, 36]], 12, t.medio[0]); linea(k, [[14, -28], [-14, 44]], 12, t.medio[0]); }
    else { rr(k, -94, -38, 90, 92, 6); relleno(k, t.medio[0]); for (const [y, w] of [[-34, 88], [-10, 70], [14, 88], [38, 50]]) { rr(k, 10, y, w, 12, 6); relleno(k, t.medio[0]); } }
    poste(k, t, 76);
  },
  seo(k, t, v) {
    if (v % 2) { linea(k, [[34, 34], [86, 90]], 30, t.medio[1]); circulo(k, -10, -14, 64); relleno(k, t.claro); contorno(k, 20, t.medio[0]); [16, 32, 50].forEach((h, i) => { rr(k, -40 + i * 22, 14 - h, 15, h, 3); relleno(k, t.medio[0]); }); }
    else { [80, 140, 104].forEach((h, i) => { rr(k, -105 + i * 72, 90 - h, 66, h + 300, 7); relleno(k, i === 1 ? t.medio[1] : t.medio[0]); letra(k, String([2, 1, 3][i]), -72 + i * 72, 122 - h, 44, t.claro); }); }
  },
  embudo(k, t, v) {
    const r = azar(v + 7);
    for (let i = 0; i < 9; i++) { circulo(k, -70 + r() * 140, -150 + r() * 62, 7 + r() * 6); relleno(k, i % 2 ? t.claro : t.medio[0]); }
    poligono(k, [[-104, -70], [104, -70], [26, 24], [26, 90], [-26, 90], [-26, 24]]); relleno(k, t.medio[0]);
    poligono(k, [[-82, -44], [82, -44], [62, -20], [-62, -20]]); relleno(k, t.claro); k.beginPath(); k.ellipse(0, -70, 106, 18, 0, 0, 7); relleno(k, t.medio[1]);
    for (const y of [116, 146, 176]) { circulo(k, 0, y, 10); relleno(k, t.claro); }
  },
  email(k, t, v) {
    if (v % 2) { k.rotate(-0.12); poligono(k, [[-100, 6], [104, -62], [34, 66], [6, 22]]); relleno(k, t.claro); poligono(k, [[104, -62], [6, 22], [-8, 72]]); relleno(k, t.medio[0]); poligono(k, [[104, -62], [6, 22], [34, 66]]); relleno(k, t.claro); k.setLineDash([12, 14]); k.beginPath(); k.moveTo(-108, 22); k.quadraticCurveTo(-170, 74, -236, 30); contorno(k, 5, t.claro); k.setLineDash([]); }
    else { rr(k, -98, -62, 196, 126, 14); relleno(k, t.medio[0]); poligono(k, [[-90, -56], [90, -56], [0, 20]]); relleno(k, t.claro); linea(k, [[-88, 54], [-26, 4]], 6, t.medio[1]); linea(k, [[88, 54], [26, 4]], 6, t.medio[1]); }
  },
  ia(k, t, v) {
    if (v % 2) {
      for (let i = -2; i <= 2; i++) { linea(k, [[i * 26, -104], [i * 26, 104]], 8, t.medio[1]); linea(k, [[-104, i * 26], [104, i * 26]], 8, t.medio[1]); }
      rr(k, -78, -78, 156, 156, 20); relleno(k, t.medio[0]); rr(k, -56, -56, 112, 112, 12); contorno(k, 5, t.claro); letra(k, 'IA', 0, 3, 64, t.claro);
    } else {
      const capas: P[][] = [[[-100, -60], [-100, 0], [-100, 60]], [[-32, -88], [-32, -30], [-32, 30], [-32, 88]], [[36, -60], [36, 0], [36, 60]], [[100, -28], [100, 28]]];
      for (let c = 0; c < 3; c++) for (const a of capas[c]) for (const b of capas[c + 1]) linea(k, [a, b], 2.5, t.medio[0]);
      capas.flat().forEach(([x, y], i) => { circulo(k, x, y, 12); relleno(k, i % 3 ? t.claro : ORO); });
    }
  },
  tareas(k, t, v) {
    if (v % 2) { engrane(k, -34, 6, 92, 10); relleno(k, t.medio[0]); circulo(k, -34, 6, 34); relleno(k, t.claro); engrane(k, 74, -72, 50, 8, 0.2); relleno(k, t.medio[1]); circulo(k, 74, -72, 17); relleno(k, t.claro); }
    else { rr(k, -84, -92, 168, 178, 16); relleno(k, t.medio[1]); rr(k, -72, -58, 144, 132, 8); relleno(k, t.claro); for (const x of [-42, 42]) { rr(k, x - 6, -108, 12, 32, 6); relleno(k, t.medio[0]); } for (let f = 0; f < 3; f++) for (let c = 0; c < 4; c++) { rr(k, -60 + c * 32, -46 + f * 38, 24, 26, 5); relleno(k, t.medio[0]); if ((f * 4 + c + v) % 3) linea(k, [[-55 + c * 32, -33 + f * 38], [-50 + c * 32, -28 + f * 38], [-41 + c * 32, -39 + f * 38]], 4, t.claro); } poste(k, t, 86); }
  },
};
const FLOTAN = new Set<Tema['motivo']>(['comunidad', 'email', 'ia']);

export function crearFondo(n: number, t: Tema, poner: Poner, escala: number) {
  const capa = (clave: string, dibujar: (k: K) => void) => poner(clave, W, H, escala, dibujar);
  capa('f_cielo', (k) => {
    k.fillStyle = grad(k, 0, 0, 0, H, ...t.cielo); k.fillRect(0, 0, W, H);
    const r = azar(900 + n);
    if (t.noche) for (let i = 0; i < 130; i++) { k.globalAlpha = 0.25 + r() * 0.7; circulo(k, r() * W, r() * 460, 0.8 + r() * 1.7); relleno(k, BLANCO); }
    k.globalAlpha = 1;
    const [x, y] = t.astro, halo = k.createRadialGradient(x, y, 20, x, y, 330);
    halo.addColorStop(0, t.noche ? 'rgba(190,225,255,.5)' : 'rgba(255,250,220,.85)'); halo.addColorStop(1, 'rgba(255,255,255,0)');
    k.fillStyle = halo; k.fillRect(0, 0, W, H);
    circulo(k, x, y, 46); relleno(k, t.noche ? '#EAF6FF' : '#FFF6D6');
    if (t.noche) for (const [dx, dy, s] of [[-14, -10, 9], [14, 8, 12], [6, -22, 5]]) { circulo(k, x + dx, y + dy, s); relleno(k, '#CADFF0'); }
  });
  capa('f_nubes', (k) => {
    const r = azar(40 + n * 13);
    const nubes = Array.from({ length: 5 }, (_, i) => ({ x: (i + r() * 0.7) * W / 5, y: 70 + r() * 210, s: 0.6 + r() * 0.7 }));
    k.fillStyle = grad(k, 0, 40, 0, 360, t.nube, 'rgba(255,255,255,.12)');
    continuo(k, () => nubes.forEach(({ x, y, s }) => {
      // Un solo trazo por nube, para que las partes no se transparenten entre sí
      k.beginPath();
      for (const [dx, dy, q] of [[0, 0, 30], [40, -22, 42], [88, -10, 34], [122, 4, 24]]) { k.moveTo(x + (dx + q) * s, y + dy * s); k.arc(x + dx * s, y + dy * s, q * s, 0, Math.PI * 2); }
      k.roundRect(x - 26 * s, y - 4 * s, 168 * s, 34 * s, 17 * s); k.fill();
    }));
  });
  capa('f_lejos', (k) => {
    if (t.relieve === 'ciudad') ciudad(k, t.lejos, t.luz, 610, 130, 330, 77 + n * 31);
    if (t.relieve === 'montanas') montanas(k, t.lejos, t.luz, 600, 330, 77 + n * 31);
    colinas(k, t.lejos, t.relieve === 'colinas' ? 500 : 620, t.relieve === 'colinas' ? 90 : 24, 5 + n);
    if (t.relieve === 'colinas') colinas(k, grad(k, 0, 500, 0, 720, t.luz, t.lejos), 570, 70, 55 + n);
    k.fillStyle = grad(k, 0, 380, 0, H, 'rgba(255,255,255,0)', t.bruma); k.fillRect(0, 380, W, 340);
  });
  capa('f_medio', (k) => {
    const r = azar(300 + n * 7), flota = FLOTAN.has(t.motivo);
    const piezas = Array.from({ length: 4 }, (_, i) => ({ x: (i + 0.5) * W / 4 + (r() - 0.5) * 60, y: flota ? 270 + r() * 170 : 440 + r() * 50, s: 0.72 + r() * 0.34 }));
    continuo(k, () => piezas.forEach(({ x, y, s }, i) => { k.save(); k.translate(x, y); k.scale(s, s); MOTIVOS[t.motivo](k, t, i); k.restore(); }));
    colinas(k, grad(k, 0, 560, 0, H, t.medio[0], t.medio[1]), 640, 40, 20 + n);
  });
  capa('f_cerca', (k) => {
    const r = azar(500 + n * 11);
    const matas = Array.from({ length: 11 }, () => ({ x: r() * W, s: 0.6 + r() * 0.8, tipo: Math.floor(r() * 3) }));
    continuo(k, () => matas.forEach(({ x, s, tipo }) => {
      k.save(); k.translate(x, 690); k.scale(s, s); k.fillStyle = t.cerca[0];
      if (tipo === 0) { rr(k, -6, -120, 12, 160, 4); k.fill(); for (const [dx, dy, q] of [[0, -150, 44], [-30, -120, 34], [30, -120, 34]]) { circulo(k, dx, dy, q); k.fill(); } }
      else if (tipo === 1) for (const [dx, dy, q] of [[-36, 0, 34], [0, -22, 44], [38, 0, 32]]) { circulo(k, dx, dy, q); k.fill(); }
      else { rr(k, -4, -128, 8, 170, 3); k.fill(); rr(k, -30, -134, 60, 12, 6); k.fill(); circulo(k, -24, -116, 9); relleno(k, t.claro); circulo(k, 24, -116, 9); relleno(k, t.claro); }
      k.restore();
    }));
    colinas(k, grad(k, 0, 660, 0, H, t.cerca[0], t.cerca[1]), 690, 20, 80 + n);
  });
}
