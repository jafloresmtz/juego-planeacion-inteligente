// Lo que vuela en el cielo de cada nivel. Todo se dibuja una vez y luego solo se mueven imágenes.
import type Phaser from 'phaser';
import { paquete } from './paquete.ts';
import { TINTA, circulo, contorno, engrane, grad, letra, linea, poligono, relleno, rr, type K, type P, type Poner } from './arte.ts';

type Img = Phaser.GameObjects.Image;
interface Taller {
  escena: Phaser.Scene;
  poner: Poner;
  imagen: (x: number, y: number, clave: string, tam?: number) => Img;
  /** Resolución de dibujo y si el equipo necesita el modo ligero */
  z: number;
  ligero: boolean;
  numero: number;
}
/** Recibe los segundos desde que empezó el nivel y el avance de la cámara. */
export type Cielo = (t: number, camara: number) => void;

const W = 1280, CIAN = '#19D6DA', ORO = '#FFC145', ROJO = '#EF4B5B', BLANCO = '#FFFFFF';
export const ROTULO = ['PLANEACIÓN INTELIGENTE', 'Agencia de Marketing Digital e IA · Agenda tu auditoría'];

/** Cruza el cielo de derecha a izquierda y vuelve a salir. "margen" es lo que mide fuera de la pantalla. */
const cruza = (t: number, camara: number, rapidez: number, margen: number, desde: number) => {
  const largo = W + margen * 2, d = (desde + t * rapidez + camara * 0.06) % largo;
  return W + margen - (d < 0 ? d + largo : d);
};

/** Persona de medio cuerpo; "brazo" la hace saludar. */
function persona(k: K, x: number, y: number, s: number, piel: string, ropa: string, pelo: string, brazo = 0) {
  k.save(); k.translate(x, y); k.scale(s, s);
  if (brazo) { linea(k, [[brazo * 9, 24], [brazo * 21, 14], [brazo * 23, -4]], 12, TINTA); linea(k, [[brazo * 9, 24], [brazo * 21, 14], [brazo * 23, -4]], 6, ropa); circulo(k, brazo * 23, -8, 5); relleno(k, piel); contorno(k, 3); }
  rr(k, -14, 15, 28, 34, 11); relleno(k, ropa); contorno(k, 4);
  circulo(k, 0, 0, 14); relleno(k, piel); contorno(k, 4);
  k.beginPath(); k.arc(0, -2, 14, Math.PI * 1.02, Math.PI * 1.98); k.quadraticCurveTo(2, -4, -13, -2); k.closePath(); relleno(k, pelo);
  for (const d of [-5, 5]) { circulo(k, d, 2, 1.9); relleno(k, TINTA); }
  k.beginPath(); k.arc(0, 4, 5, 0.2 * Math.PI, 0.8 * Math.PI); contorno(k, 2.2);
  k.restore();
}
/** Pancarta con la marca. Debajo alternan el nombre de la agencia y una frase del servicio del nivel. */
const PW = 440, PH = 92;
function pancarta({ escena, poner, imagen, z, numero }: Taller, tam = 0.9) {
  [paquete.pancartas.agencia, paquete.pancartas.frases[numero]].forEach((frase, i) => poner(`c_pancarta${i}`, PW, PH, z, (k) => {
    rr(k, 3, 3, PW - 6, PH - 6, 10); relleno(k, grad(k, 0, 0, 0, PH, BLANCO, '#E4F0F6')); k.save(); k.clip();
    k.fillStyle = CIAN; k.fillRect(0, 0, PW, 11); k.fillStyle = ORO; k.fillRect(0, PH - 11, PW, 11); k.restore();
    rr(k, 3, 3, PW - 6, PH - 6, 10); contorno(k, 5);
    letra(k, 'PLANEACIÓN INTELIGENTE', PW / 2, 37, 33, TINTA);
    for (let s = 23; s > 13; s--) { k.font = `700 ${s}px Inter, system-ui`; if (k.measureText(frase).width < PW - 34) break; }
    k.fillStyle = '#077C84'; k.fillText(frase, PW / 2, 65);
  }));
  const cuerda = escena.add.graphics().setScrollFactor(0), tela = imagen(0, 0, 'c_pancarta0', tam), w = PW * tam / 2, h = PH * tam / 2;
  /** Coloca la pancarta y tiende cuerdas desde "de" hasta sus esquinas: [punto, lado, alto]. */
  return (x: number, y: number, t: number, de: [P, -1 | 1, -1 | 1][]) => {
    const g = Math.sin(t * 1.5) * 0.02;
    cuerda.clear();
    if (x < -w - 260 || x > W + w + 260) { tela.setVisible(false); return; }
    cuerda.lineStyle(3, 0x061a33, 0.8);
    for (const [[a, b], lx, ly] of de) cuerda.lineBetween(a, b, x + lx * (w - 6), y + ly * (h - 8) + lx * w * g);
    tela.setVisible(true).setTexture(`c_pancarta${t % 10 < 6 ? 0 : 1}`).setPosition(x, y).setRotation(g);
  };
}
const PIEL = ['#F2C197', '#C98A5E', '#8D5A3C'];

/** 1. Avioneta con rótulo de tela. */
function avion({ escena, poner, imagen, z, ligero }: Taller): Cielo {
  const LARGO = 800, ALTO = 116;
  poner('c_avion', 210, 130, z, (k) => {
    poligono(k, [[168, 60], [200, 16], [206, 18], [198, 70]]); relleno(k, ROJO); contorno(k, 5);
    k.beginPath(); k.moveTo(22, 66); k.bezierCurveTo(24, 38, 70, 40, 100, 42); k.lineTo(196, 58); k.quadraticCurveTo(206, 66, 194, 72); k.lineTo(110, 94); k.bezierCurveTo(60, 100, 22, 96, 22, 66); k.closePath();
    relleno(k, grad(k, 0, 40, 0, 96, '#FF7B80', ROJO, '#B4264C')); contorno(k, 5);
    linea(k, [[60, 78], [180, 66]], 6, BLANCO);
    persona(k, 98, 28, 0.85, PIEL[0], '#0A7F87', '#7A4A2A');
    linea(k, [[86, 28], [110, 28]], 4, TINTA);
    k.beginPath(); k.moveTo(66, 46); k.quadraticCurveTo(72, 24, 84, 24); k.lineTo(82, 46); k.closePath(); relleno(k, '#BFF1F8'); contorno(k, 4);
    rr(k, 76, 74, 62, 14, 7); relleno(k, ORO); contorno(k, 4.5);
    linea(k, [[74, 92], [66, 110]], 5, TINTA); circulo(k, 64, 114, 10); relleno(k, '#33475C'); contorno(k, 4); circulo(k, 64, 114, 3); relleno(k, BLANCO);
    circulo(k, 20, 67, 8); relleno(k, ORO); contorno(k, 4);
  });
  poner('c_helice', 14, 92, 1, (k) => { k.globalAlpha = 0.75; rr(k, 2, 2, 10, 88, 5); relleno(k, '#33475C'); });
  poner('c_rotulo', LARGO, ALTO, z, (k) => {
    k.beginPath(); k.moveTo(3, 4); k.lineTo(LARGO - 4, 4); k.lineTo(LARGO - 34, ALTO / 2); k.lineTo(LARGO - 4, ALTO - 4); k.lineTo(3, ALTO - 4); k.closePath();
    relleno(k, grad(k, 0, 0, 0, ALTO, BLANCO, '#E4F0F6')); contorno(k, 5);
    k.fillStyle = CIAN; k.fillRect(6, 8, LARGO - 46, 7); k.fillStyle = ORO; k.fillRect(6, ALTO - 15, LARGO - 46, 7);
    letra(k, ROTULO[0], LARGO / 2 - 16, 45, 50, TINTA);
    k.font = '700 25px Inter, system-ui'; k.fillStyle = '#077C84'; k.fillText(ROTULO[1], LARGO / 2 - 16, 83);
  });
  // La tela ondea porque son tiras que suben y bajan
  const paso = ligero ? 10 : 8, tiras: Img[] = [], textura = escena.textures.get('c_rotulo');
  const cuerda = escena.add.graphics().setScrollFactor(0);
  for (let i = 0; i * paso < LARGO; i++) {
    textura.add(`t${i}`, 0, Math.round(i * paso * z), 0, Math.min(Math.round(paso * z) + 1, Math.round(LARGO * z) - Math.round(i * paso * z)), Math.round(ALTO * z));
    tiras.push(imagen(0, 0, 'c_rotulo').setFrame(`t${i}`).setOrigin(0, 0.5));
  }
  const helice = imagen(0, 0, 'c_helice'), nave = imagen(0, 0, 'c_avion').setOrigin(0.1, 0.5);
  const onda = (d: number, t: number) => Math.sin(d / 78 - t * 4.2) * Math.min(9, 2 + d / 40);
  return (t, camara) => {
    const x = cruza(t, camara, 95, 1090, 700), y = 178 + Math.sin(t * 0.9) * 9;
    nave.setPosition(x, y).setRotation(Math.sin(t * 0.9 + 1) * 0.03);
    helice.setPosition(x - 5, y + 2).setScale(1, Math.max(0.12, Math.abs(Math.sin(t * 31))));
    const x0 = x + 250;
    cuerda.clear().lineStyle(3, 0x061a33, 0.8).lineBetween(x + 178, y, x0, y - 40 + onda(0, t)).lineBetween(x + 178, y, x0, y + 40 + onda(0, t));
    tiras.forEach((s, i) => s.setPosition(x0 + i * paso, y + onda(i * paso, t)).setVisible(x0 + i * paso > -30 && x0 + i * paso < W + 10));
  };
}

/** 2. Globos aerostáticos con gente mirando el paisaje. */
function globo(taller: Taller): Cielo {
  const { poner, imagen, z } = taller;
  const pinta = (clave: string, colores: string[], marca: boolean) => poner(clave, 260, 380, z, (k) => {
    for (const x of [96, 164]) linea(k, [[x, 244], [x + (x < 130 ? 8 : -8), 306]], 4, TINTA);
    const forma = () => { k.beginPath(); k.moveTo(96, 250); k.bezierCurveTo(70, 200, 12, 180, 12, 118); k.arc(130, 118, 116, Math.PI, 0); k.bezierCurveTo(248, 180, 190, 200, 164, 250); k.closePath(); };
    forma(); k.save(); k.clip();
    colores.forEach((c, i) => { k.fillStyle = c; k.fillRect(0, 0, 260, 260); const r = 116 - i * 34; k.beginPath(); k.ellipse(130, 118, Math.max(8, r - 30), 150, 0, 0, Math.PI * 2); k.clip(); });
    k.restore();
    forma(); k.save(); k.clip();
    k.globalAlpha = 0.25; k.beginPath(); k.ellipse(76, 78, 30, 58, 0.4, 0, Math.PI * 2); relleno(k, BLANCO); k.globalAlpha = 0.16; k.fillStyle = TINTA; k.fillRect(196, 0, 64, 260); k.globalAlpha = 1;
    if (marca) { k.fillStyle = BLANCO; k.fillRect(0, 96, 260, 58); k.fillStyle = ORO; k.fillRect(0, 92, 260, 6); k.fillRect(0, 152, 260, 6); letra(k, 'PLANEACIÓN', 130, 114, 27, TINTA); letra(k, 'INTELIGENTE', 130, 139, 27, '#077C84'); }
    k.restore(); forma(); contorno(k, 5.5);
    rr(k, 98, 244, 64, 12, 5); relleno(k, '#33475C'); contorno(k, 4);
    if (marca) { persona(k, 104, 296, 0.92, PIEL[1], '#7A4BC2', '#2A1B18', -1); persona(k, 156, 298, 0.92, PIEL[0], ORO, '#B5612A', 1); persona(k, 130, 292, 0.92, PIEL[2], CIAN, '#1B1412'); }
    else { persona(k, 114, 296, 0.92, PIEL[0], ROJO, '#3A2418', -1); persona(k, 146, 296, 0.92, PIEL[2], '#8CE05A', '#17100E'); }
    rr(k, 88, 318, 84, 50, [6, 6, 16, 16]); relleno(k, grad(k, 0, 318, 0, 368, '#D9964F', '#9C5F2B')); contorno(k, 5);
    for (const y of [334, 350]) linea(k, [[94, y], [166, y]], 3, 'rgba(6,26,51,.35)');
    rr(k, 82, 312, 96, 13, 6); relleno(k, '#F0B26B'); contorno(k, 4.5);
  });
  pinta('c_globo0', [ROJO, ORO, '#27C9CF'], true);
  pinta('c_globo1', ['#7A4BC2', '#FFE0EC', '#FF7BA5'], false);
  const lejos = imagen(0, 0, 'c_globo1', 0.42), grande = imagen(0, 0, 'c_globo0', 0.86), lona = pancarta(taller);
  return (t, camara) => {
    const gx = cruza(t, camara, 30, 560, 760), gy = 236 + Math.sin(t * 0.7) * 12;
    lona(gx + 300, gy + 62, t, [[[gx + 34, gy + 104], -1, 1], [[gx + 30, gy + 58], -1, -1]]);
    grande.setPosition(gx, gy).setRotation(Math.sin(t * 0.8) * 0.035);
    lejos.setPosition(cruza(t, camara, 13, 90, 1010), 178 + Math.sin(t * 0.6 + 2) * 8).setRotation(Math.sin(t * 0.7 + 1) * 0.03);
  };
}

/** 3. Helicóptero con un camarógrafo grabando. */
function helicoptero(taller: Taller): Cielo {
  const { poner, imagen, z } = taller;
  poner('c_heli', 320, 170, z, (k) => {
    poligono(k, [[176, 66], [296, 58], [296, 74], [180, 104]]); relleno(k, '#0A7F87'); contorno(k, 5);
    poligono(k, [[280, 62], [302, 24], [314, 26], [304, 74]]); relleno(k, ORO); contorno(k, 4.5);
    linea(k, [[116, 24], [116, 40]], 9, TINTA);
    k.beginPath(); k.moveTo(24, 92); k.bezierCurveTo(28, 44, 78, 34, 120, 36); k.bezierCurveTo(180, 38, 200, 64, 196, 88); k.bezierCurveTo(190, 124, 150, 130, 100, 130); k.bezierCurveTo(54, 130, 22, 122, 24, 92); k.closePath();
    relleno(k, grad(k, 0, 36, 0, 130, '#4FE6E8', CIAN, '#0A7F87')); contorno(k, 5.5);
    k.beginPath(); k.moveTo(34, 88); k.bezierCurveTo(40, 58, 64, 48, 86, 46); k.lineTo(86, 88); k.closePath(); relleno(k, '#0E2F54'); contorno(k, 4); linea(k, [[50, 76], [66, 60]], 4, 'rgba(255,255,255,.6)');
    // Puerta abierta con el camarógrafo
    rr(k, 98, 48, 66, 74, 10); relleno(k, '#0B2747'); contorno(k, 4);
    persona(k, 138, 74, 0.95, PIEL[1], ROJO, '#1B1412');
    linea(k, [[134, 102], [104, 92]], 12, TINTA); linea(k, [[134, 102], [104, 92]], 6, ROJO);
    rr(k, 74, 68, 46, 27, 6); relleno(k, '#33475C'); contorno(k, 4.5); poligono(k, [[76, 74], [58, 66], [58, 98], [76, 90]]); relleno(k, '#1D2C3C'); contorno(k, 4);
    circulo(k, 90, 62, 8); relleno(k, '#5C7488'); contorno(k, 4); circulo(k, 108, 62, 8); relleno(k, '#5C7488'); contorno(k, 4);
    for (const x of [76, 148]) linea(k, [[x, 130], [x, 150]], 6, TINTA); linea(k, [[48, 152], [176, 152]], 8, TINTA);
  });
  poner('c_rotor', 250, 16, 1, (k) => { k.globalAlpha = 0.6; k.beginPath(); k.ellipse(125, 8, 122, 6, 0, 0, Math.PI * 2); relleno(k, '#33475C'); });
  poner('c_rec', 74, 30, z, (k) => { rr(k, 2, 2, 70, 26, 13); relleno(k, 'rgba(6,26,51,.85)'); circulo(k, 17, 15, 6.5); relleno(k, ROJO); letra(k, 'REC', 46, 16, 17, BLANCO); });
  const nave = imagen(0, 0, 'c_heli', 0.9), rotor = imagen(0, 0, 'c_rotor', 0.9), rec = imagen(0, 0, 'c_rec'), lona = pancarta(taller);
  return (t, camara) => {
    const x = cruza(t, camara, 62, 640, 1000), y = 206 + Math.sin(t * 1.3) * 13, g = -0.05 + Math.sin(t * 1.3 + 1) * 0.03;
    lona(x + 400, y + 8, t, [[[x + 134, y - 14], -1, -1], [[x + 134, y - 8], -1, 1]]);
    nave.setPosition(x, y).setRotation(g);
    rotor.setPosition(x - 40, y - 56).setRotation(g).setScale(0.9 * (0.35 + 0.65 * Math.abs(Math.sin(t * 27))), 0.9);
    rec.setPosition(x - 92, y - 34).setVisible(t % 1.2 < 0.8);
  };
}

/** 4. Dirigible con pantalla luminosa. */
function dirigible({ poner, imagen, z }: Taller): Cielo {
  poner('c_dirigible', 480, 230, z, (k) => {
    poligono(k, [[390, 60], [456, 12], [470, 14], [452, 92]]); relleno(k, ORO); contorno(k, 5);
    poligono(k, [[390, 124], [456, 176], [470, 172], [452, 92]]); relleno(k, ORO); contorno(k, 5);
    k.beginPath(); k.ellipse(222, 94, 214, 84, 0, 0, Math.PI * 2); relleno(k, grad(k, 0, 10, 0, 178, '#FFFFFF', '#D3E4EE', '#8FB2C8')); contorno(k, 6);
    k.save(); k.clip(); k.fillStyle = CIAN; k.fillRect(0, 148, 480, 14); k.fillStyle = '#0A7F87'; k.fillRect(0, 162, 480, 30); k.restore();
    rr(k, 64, 42, 316, 98, 14); relleno(k, '#03101F'); contorno(k, 6);
    rr(k, 160, 174, 126, 42, [8, 8, 20, 20]); relleno(k, grad(k, 0, 174, 0, 216, '#27C9CF', '#056E7C')); contorno(k, 5);
    for (const x of [176, 204, 232, 260]) { rr(k, x - 8, 184, 18, 16, 5); relleno(k, '#FFF3C4'); contorno(k, 3); }
    circulo(k, 306, 188, 11); relleno(k, '#5C7488'); contorno(k, 4);
  });
  const MENSAJES: [string, string, string][] = [['PLANEACIÓN', 'INTELIGENTE', '#5FF3F5'], ['AGENCIA DE', 'MARKETING E IA', '#FFFFFF'], ['AGENDA TU', 'AUDITORÍA', '#FFD54A'], ['MÁS CLIENTES', 'CON IA', '#9BF07A']];
  MENSAJES.forEach(([a, b, color], i) => poner(`c_led${i}`, 304, 88, z, (k) => {
    k.shadowColor = color; k.shadowBlur = 8; letra(k, a, 152, 27, 38, color); letra(k, b, 152, 65, b.length > 12 ? 33 : 38, color); k.shadowBlur = 0;
    k.globalAlpha = 0.28; k.fillStyle = '#03101F'; for (let y = 0; y < 88; y += 5) k.fillRect(0, y, 304, 1.6);
  }));
  const nave = imagen(0, 0, 'c_dirigible'), led = imagen(0, 0, 'c_led0');
  return (t, camara) => {
    const x = cruza(t, camara, 34, 260, 560), y = 218 + Math.sin(t * 0.6) * 9;
    nave.setPosition(x, y); led.setTexture(`c_led${Math.floor(t / 3) % MENSAJES.length}`).setPosition(x - 18, y - 24).setAlpha(t % 3 < 0.12 ? 0.3 : 1);
  };
}

/** 5. Parapentistas. */
function parapentes(taller: Taller): Cielo {
  const { poner, imagen, z } = taller, lona = pancarta(taller);
  [[ROJO, ORO], ['#8CE05A', '#0A7F87'], ['#FF7BA5', '#7A4BC2']].forEach(([a, b], i) => poner(`c_para${i}`, 230, 210, z, (k) => {
    for (const x of [22, 62, 115, 168, 208]) linea(k, [[x, Math.abs(x - 115) * 0.36 + 34], [115, 138]], 2, 'rgba(6,26,51,.7)');
    const vela = () => { k.beginPath(); k.moveTo(10, 82); k.quadraticCurveTo(115, -58, 220, 82); k.quadraticCurveTo(115, 22, 10, 82); k.closePath(); };
    vela(); relleno(k, a); k.save(); k.clip(); k.fillStyle = b; for (const x of [50, 104, 158]) k.fillRect(x, 0, 24, 100); k.globalAlpha = 0.35; k.fillStyle = BLANCO; k.fillRect(0, 6, 230, 14); k.restore(); vela(); contorno(k, 5);
    linea(k, [[112, 176], [86, 188], [78, 204]], 13, TINTA); linea(k, [[112, 176], [86, 188], [78, 204]], 6, '#33475C');
    persona(k, 115, 140, 0.95, PIEL[i], b, '#1B1412');
    k.beginPath(); k.arc(115, 137, 15, Math.PI, 0); k.closePath(); relleno(k, a); contorno(k, 4);
  }));
  const vuelan = [[0, 0.86, 44, 760, 200], [1, 0.56, 27, 900, 165], [2, 0.68, 35, 1290, 236]].map(([i, s, v, d, y]) => ({ img: imagen(0, 0, `c_para${i}`, s).setOrigin(0.5, 0.2), v, d, y, i }));
  return (t, camara) => vuelan.forEach(({ img, v, d, y, i }) => {
    const px = cruza(t, camara, v, i ? 130 : 580, d), py = y - 40 + Math.sin(t * 0.7 + i * 2) * 20;
    if (!i) lona(px + 320, py + 92, t, [[[px + 10, py + 98], -1, -1], [[px + 10, py + 104], -1, 1]]);
    img.setPosition(px, py).setRotation(Math.sin(t * 0.9 + i) * 0.11);
  });
}

/** 6. Águila que busca con una lupa. */
function aguila(taller: Taller): Cielo {
  const { poner, imagen, z } = taller, lona = pancarta(taller);
  poner('c_aguila', 250, 170, z, (k) => {
    poligono(k, [[176, 62], [240, 50], [232, 68], [246, 74], [228, 84], [236, 94], [172, 88]]); relleno(k, '#F4F8FA'); contorno(k, 5);
    linea(k, [[118, 96], [112, 116]], 7, ORO);
    linea(k, [[112, 112], [98, 130]], 12, TINTA); linea(k, [[112, 112], [98, 130]], 6, ROJO);
    circulo(k, 82, 144, 20); relleno(k, 'rgba(200,245,255,.65)'); contorno(k, 11); circulo(k, 82, 144, 20); contorno(k, 5, CIAN); linea(k, [[74, 138], [80, 133]], 4, BLANCO);
    k.beginPath(); k.moveTo(62, 58); k.bezierCurveTo(90, 36, 160, 44, 186, 68); k.bezierCurveTo(176, 96, 110, 112, 76, 88); k.closePath(); relleno(k, grad(k, 0, 44, 0, 104, '#9C6237', '#5E3519')); contorno(k, 5);
    circulo(k, 60, 60, 26); relleno(k, grad(k, 0, 34, 0, 86, BLANCO, '#D8E4EA')); contorno(k, 5);
    k.beginPath(); k.moveTo(42, 52); k.quadraticCurveTo(12, 52, 14, 82); k.quadraticCurveTo(28, 70, 42, 74); k.closePath(); relleno(k, ORO); contorno(k, 4.5);
    circulo(k, 52, 55, 5); relleno(k, TINTA); linea(k, [[40, 45], [60, 49]], 4.5, TINTA);
  });
  poner('c_ala', 120, 130, z, (k) => {
    k.beginPath(); k.moveTo(14, 122); k.quadraticCurveTo(10, 40, 66, 6); k.lineTo(74, 22); k.lineTo(92, 20); k.lineTo(92, 40); k.lineTo(108, 44); k.lineTo(100, 62); k.lineTo(112, 72); k.quadraticCurveTo(96, 112, 60, 124); k.closePath();
    relleno(k, grad(k, 10, 120, 100, 20, '#8A5430', '#5E3519', '#3A1F10')); contorno(k, 5);
    linea(k, [[36, 100], [58, 48]], 4, 'rgba(255,255,255,.22)'); linea(k, [[54, 104], [80, 62]], 4, 'rgba(255,255,255,.22)');
  });
  const cuerpo = imagen(0, 0, 'c_aguila', 0.95), ala = imagen(0, 0, 'c_ala', 0.95).setOrigin(0.3, 0.94), base = ala.scaleY;
  return (t, camara) => {
    // Aletea un rato y luego planea
    const x = cruza(t, camara, 72, 620, 960), planea = t % 6 > 3.6, a = planea ? 0.55 : Math.cos(t * 7), y = 208 + Math.sin(t * 0.8) * 24 - (planea ? 0 : a * 6);
    lona(x + 378, y + 26, t, [[[x + 20, y + 24], -1, -1], [[x + 20, y + 28], -1, 1]]);
    cuerpo.setPosition(x, y); ala.setPosition(x - 2, y - 14).setScale(ala.scaleX, base * (Math.abs(a) < 0.18 ? 0.18 * Math.sign(a || 1) : a));
  };
}

/** 7. Paracaidistas que bajan hacia los embudos. */
function paracaidistas(taller: Taller): Cielo {
  const { poner, imagen, z } = taller, lona = pancarta(taller);
  [[ORO, ROJO], [CIAN, BLANCO], ['#FF7BA5', '#FFE0EC'], ['#8CE05A', '#0A7F87']].forEach(([a, b], i) => poner(`c_caida${i}`, 150, 200, z, (k) => {
    for (const x of [12, 52, 98, 138]) linea(k, [[x, 66], [75, 134]], 2.2, 'rgba(6,26,51,.7)');
    const vela = () => { k.beginPath(); k.moveTo(8, 72); k.bezierCurveTo(8, -18, 142, -18, 142, 72); for (const x of [108, 75, 42]) k.quadraticCurveTo(x + 17, 56, x, 70); k.quadraticCurveTo(25, 56, 8, 72); k.closePath(); };
    vela(); relleno(k, a); k.save(); k.clip(); k.beginPath(); k.ellipse(75, 74, 34, 78, 0, 0, Math.PI * 2); relleno(k, b); k.beginPath(); k.ellipse(75, 74, 11, 78, 0, 0, Math.PI * 2); relleno(k, a); k.restore(); vela(); contorno(k, 5);
    for (const s of [-1, 1]) { linea(k, [[75 + s * 6, 174], [75 + s * 11, 192]], 11, TINTA); linea(k, [[75 + s * 6, 174], [75 + s * 11, 192]], 5, '#33475C'); }
    persona(k, 75, 136, 0.9, PIEL[i % 3], i % 2 ? '#7A4BC2' : '#0A7F87', '#1B1412', i % 2 ? 1 : -1);
  }));
  const caen = [[0, 0.72, 190, 0], [1, 0.58, 520, 5.5], [3, 0.54, 1000, 10]].map(([i, s, x, d]) => ({ img: imagen(0, 0, `c_caida${i}`, s).setOrigin(0.5, 0.1), x, d, i }));
  // Una pareja planea llevando la pancarta entre los dos
  const pareja = [imagen(0, 0, 'c_caida2', 0.66).setOrigin(0.5, 0.1), imagen(0, 0, 'c_caida0', 0.66).setOrigin(0.5, 0.1)];
  return (t, camara) => {
    const lx = cruza(t, camara, 30, 330, 760), ly = 262 + Math.sin(t * 0.8) * 10;
    lona(lx, ly, t, [[[lx - 232, ly - 34], -1, -1], [[lx + 232, ly - 34], 1, -1]]);
    pareja.forEach((p, i) => p.setPosition(lx + (i ? 236 : -236), ly - 112 + Math.sin(t * 1.1 + i * 2) * 4).setRotation(Math.sin(t + i) * 0.05));
    caen.forEach(({ img, x, d, i }) => {
    const f = (t + d) % 14, px = (((x - camara * 0.1) % 1400) + 1400) % 1400 - 60;
    img.setPosition(px + Math.sin(t * 0.9 + i) * 26, -170 + f * 46).setRotation(Math.sin(t * 1.4 + i * 2) * 0.13).setAlpha(Math.min(1, (14 - f) * 1.2));
    });
  };
}

/** 8. Palomas mensajeras con sobres. */
function palomas(taller: Taller): Cielo {
  const { poner, imagen, z } = taller, lona = pancarta(taller);
  for (const c of [0, 1, 2]) poner(`c_paloma${c}`, 150, 130, z, (k) => {
    poligono(k, [[104, 60], [144, 48], [138, 62], [146, 72], [106, 76]]); relleno(k, '#DCE8EF'); contorno(k, 4.5);
    linea(k, [[60, 82], [58, 92]], 3, TINTA);
    rr(k, 34, 90, 50, 33, 5); relleno(k, BLANCO); contorno(k, 4); linea(k, [[36, 93], [59, 109], [82, 93]], 3.5, ROJO);
    k.beginPath(); k.moveTo(38, 50); k.bezierCurveTo(56, 40, 98, 48, 112, 64); k.bezierCurveTo(100, 90, 54, 92, 42, 70); k.closePath(); relleno(k, grad(k, 0, 44, 0, 90, BLANCO, '#C5D8E3')); contorno(k, 4.5);
    circulo(k, 38, 50, 16); relleno(k, BLANCO); contorno(k, 4.5); poligono(k, [[24, 48], [8, 54], [24, 58]]); relleno(k, ORO); contorno(k, 3.5); circulo(k, 34, 47, 3); relleno(k, TINTA);
    poligono(k, c === 0 ? [[62, 62], [74, 8], [104, 14], [98, 64]] : c === 1 ? [[60, 58], [92, 34], [122, 44], [98, 66]] : [[62, 60], [84, 104], [112, 96], [98, 58]]); relleno(k, '#DCE8EF'); contorno(k, 4.5);
  });
  const grupo = [[0, 0, 0.72], [115, -46, 0.62], [122, 52, 0.62], [232, -84, 0.54], [240, 88, 0.54]].map(([dx, dy, s], i) => ({ img: imagen(0, 0, 'c_paloma0', s), dx, dy, i }));
  return (t, camara) => {
    const x = cruza(t, camara, 74, 800, 1130);
    lona(x + 510, 216, t, [[[x + 262, 150], -1, -1], [[x + 270, 286], -1, 1]]);
    grupo.forEach(({ img, dx, dy, i }) => img.setTexture(`c_paloma${[0, 1, 2, 1][Math.floor(t * 9 + i * 1.7) % 4]}`).setPosition(x + dx, 214 + dy * 0.8 + Math.sin(t * 1.8 + i * 1.1) * 12));
  };
}

/** 9. Drones con luces que forman figuras. */
function drones(taller: Taller): Cielo {
  const { poner, imagen, z } = taller, lona = pancarta(taller, 0.84);
  for (const [i, color] of ['25,214,218', '255,193,69'].entries()) poner(`c_dron${i}`, 72, 52, z, (k) => {
    const r = k.createRadialGradient(36, 30, 2, 36, 30, 26); r.addColorStop(0, `rgba(${color},1)`); r.addColorStop(0.35, `rgba(${color},.45)`); r.addColorStop(1, `rgba(${color},0)`);
    linea(k, [[14, 18], [58, 18]], 5, '#8FA6BC'); for (const x of [14, 58]) { k.beginPath(); k.ellipse(x, 13, 13, 3, 0, 0, Math.PI * 2); relleno(k, 'rgba(210,230,245,.75)'); }
    rr(k, 25, 13, 22, 14, 6); relleno(k, '#DCE8EF'); k.fillStyle = r; k.fillRect(0, 0, 72, 52); circulo(k, 36, 30, 6.5); relleno(k, BLANCO);
  });
  const N = 24, vuelta = (f: (a: number) => P): P[] => Array.from({ length: N }, (_, i) => f((i / N) * Math.PI * 2));
  const recta = (a: P, b: P, n: number, sinFin = false): P[] => Array.from({ length: n }, (_, i) => { const q = i / (sinFin ? n : n - 1); return [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; });
  const FIGURAS: P[][] = [
    [...recta([-120, -95], [-120, 95], 7), ...recta([-45, 95], [25, -95], 7, true), ...recta([25, -95], [95, 95], 7), [2, 25], [25, 25], [48, 25]],
    vuelta((a) => [Math.pow(Math.sin(a), 3) * 112, -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * 6.4]),
    vuelta((a) => [Math.cos(a) * 270, Math.sin(a * 3) * 62]),
  ];
  const luces = Array.from({ length: N }, (_, i) => ({ img: imagen(0, 0, `c_dron${i % 3 ? 0 : 1}`, 0.62), i }));
  const cargan = [-1, 1].map((s) => ({ img: imagen(0, 0, 'c_dron1', 0.9), s }));
  return (t, camara) => {
    // 5 s en cada figura y 2 s para pasar a la siguiente
    const paso = Math.floor(t / 7), f = Math.min(1, Math.max(0, (t % 7 - 5) / 2)), q = f * f * (3 - 2 * f), a = FIGURAS[paso % 3], b = FIGURAS[(paso + 1) % 3];
    const cx = 860 - Math.sin(camara / 2600) * 200 + Math.sin(t * 0.25) * 30;
    const lx = cruza(t, camara, 26, 300, 1000), ly = 348 + Math.sin(t * 0.9) * 8;
    lona(lx, ly, t, [[[lx - 170, ly - 64], -1, -1], [[lx + 170, ly - 64], 1, -1]]);
    cargan.forEach(({ img, s }) => img.setPosition(lx + s * 170, ly - 72 + Math.sin(t * 3 + s) * 2));
    luces.forEach(({ img, i }) => img.setPosition(cx + a[i][0] + (b[i][0] - a[i][0]) * q + Math.sin(t * 2 + i) * 3, 188 + a[i][1] + (b[i][1] - a[i][1]) * q + Math.cos(t * 2.3 + i * 2) * 3));
  };
}

/** 10. Cohete que despega; los fuegos artificiales salen al llegar a la meta. */
function cohete(taller: Taller): Cielo {
  const { poner, imagen, z } = taller;
  poner('c_satelite', 220, 80, z, (k) => {
    for (const s of [-1, 1]) { linea(k, [[110, 40], [110 + s * 46, 40]], 7, TINTA); rr(k, s < 0 ? 6 : 150, 14, 64, 52, 5); relleno(k, grad(k, 0, 14, 0, 66, '#4AA8FF', '#1C4F9C')); contorno(k, 4.5); for (const d of [21, 43]) linea(k, [[(s < 0 ? 6 : 150) + d, 16], [(s < 0 ? 6 : 150) + d, 64]], 2.5, 'rgba(255,255,255,.55)'); linea(k, [[s < 0 ? 8 : 152, 40], [s < 0 ? 68 : 212, 40]], 2.5, 'rgba(255,255,255,.55)'); }
    linea(k, [[110, 18], [110, 6]], 4, TINTA); circulo(k, 110, 6, 4); relleno(k, ROJO); rr(k, 86, 16, 48, 50, 10); relleno(k, grad(k, 0, 16, 0, 66, BLANCO, '#A9C2D2')); contorno(k, 5); engrane(k, 110, 41, 14); relleno(k, '#0A9DA6'); contorno(k, 3); circulo(k, 110, 41, 4.5); relleno(k, BLANCO);
  });
  poner('c_cohete', 110, 200, z, (k) => {
    for (const s of [-1, 1]) { poligono(k, [[55 + s * 24, 104], [55 + s * 50, 150], [55 + s * 46, 168], [55 + s * 20, 150]]); relleno(k, ORO); contorno(k, 5); }
    rr(k, 40, 150, 30, 16, 4); relleno(k, '#5C7488'); contorno(k, 4.5);
    k.beginPath(); k.moveTo(55, 6); k.bezierCurveTo(96, 44, 90, 118, 78, 154); k.lineTo(32, 154); k.bezierCurveTo(20, 118, 14, 44, 55, 6); k.closePath(); relleno(k, grad(k, 20, 0, 92, 0, BLANCO, '#EAF3F8', '#A9C2D2')); contorno(k, 5.5);
    k.save(); k.clip(); k.fillStyle = ROJO; k.fillRect(0, 0, 110, 42); k.fillStyle = CIAN; k.fillRect(0, 126, 110, 12); k.restore(); linea(k, [[31, 42], [79, 42]], 4, TINTA);
    circulo(k, 55, 76, 18); relleno(k, '#0E2F54'); contorno(k, 5); circulo(k, 48, 74, 3.5); relleno(k, '#5FF3F5'); circulo(k, 62, 74, 3.5); relleno(k, '#5FF3F5'); k.beginPath(); k.arc(55, 79, 6, 0.2 * Math.PI, 0.8 * Math.PI); contorno(k, 3, '#5FF3F5');
    engrane(k, 55, 111, 11); relleno(k, '#0A9DA6'); contorno(k, 3); circulo(k, 55, 111, 3.5); relleno(k, BLANCO);
  });
  poner('c_fuego', 60, 110, z, (k) => {
    k.beginPath(); k.moveTo(8, 0); k.quadraticCurveTo(0, 50, 30, 108); k.quadraticCurveTo(60, 50, 52, 0); k.closePath(); relleno(k, grad(k, 0, 0, 0, 108, ORO, '#FF7A3C', 'rgba(239,75,91,0)'));
    k.beginPath(); k.moveTo(18, 0); k.quadraticCurveTo(14, 30, 30, 62); k.quadraticCurveTo(46, 30, 42, 0); k.closePath(); relleno(k, '#FFF6C9');
  });
  poner('c_humo', 60, 60, 1, (k) => { circulo(k, 30, 30, 28); relleno(k, 'rgba(255,240,235,.55)'); });
  const humo = Array.from({ length: 10 }, () => imagen(0, 0, 'c_humo')), fuego = imagen(0, 0, 'c_fuego', 0.8).setOrigin(0.5, 0), nave = imagen(0, 0, 'c_cohete', 0.8), alto = fuego.scaleY;
  // El satélite y su pancarta van por delante del cohete, para que la marca siempre se lea
  const satelite = imagen(0, 0, 'c_satelite', 0.95), lona = pancarta(taller);
  const donde = (f: number): P => [220 + f * 88 + f * f * 9, 620 - f * 62 - f * f * 13];
  return (t, camara) => {
    const sx = cruza(t, camara, 34, 260, 640), sy = 142 + Math.sin(t * 0.7) * 7;
    lona(sx, sy + 104, t, [[[sx - 60, sy + 26], -1, -1], [[sx + 60, sy + 26], 1, -1]]); satelite.setPosition(sx, sy).setRotation(Math.sin(t * 0.7) * 0.04);
    const f = (t + 9) % 12, dx = -((camara * 0.08) % 160), [x, y] = donde(f), [x2, y2] = donde(f + 0.1), g = Math.atan2(y2 - y, x2 - x) + Math.PI / 2;
    nave.setPosition(x + dx, y).setRotation(g);
    fuego.setPosition(x + dx - Math.sin(g) * 62, y + Math.cos(g) * 62).setRotation(g).setScale(fuego.scaleX, alto * (0.8 + Math.sin(t * 40) * 0.18));
    humo.forEach((h, i) => { const atras = f - 0.75 - i * 0.2, [hx, hy] = donde(Math.max(0, atras)); h.setPosition(hx + dx, hy + 30).setScale(0.35 + i * 0.09).setAlpha(atras > 0 ? 0.75 - i * 0.07 : 0); });
  };
}

const NIVELES = [avion, globo, helicoptero, dirigible, parapentes, aguila, paracaidistas, palomas, drones, cohete];
export const crearCielo = (numero: number, taller: Taller): Cielo => NIVELES[numero % NIVELES.length](taller);
