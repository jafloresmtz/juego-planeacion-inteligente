import '@fontsource/space-grotesk/latin-700.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import Phaser from 'phaser';
import { CUADROS, TINTA, crearFondo, crearSprites, type Poner } from './arte.ts';
import { crearCielo, type Cielo } from './cielo.ts';
import { mostrarFirmaDev } from './firma.js';
import { PASO, asomo, avanzar, crearEstado, enemigoAhora, movilEn, puntuacion, sierraEn, type Entrada, type Estado } from './fisica.ts';
import { CASILLA as T, carteles, reglas, type Nivel } from './nivel.ts';
import { paquete } from './paquete.ts';
import { activo, alternar, despertarSonido, musica, sonar } from './sonido.ts';
import { temas, type Tema } from './temas.ts';

const VISTA_W = 1280, VISTA_H = 720;
/** Sin tarjeta gráfica útil, WebGL va a tirones: en esos equipos se dibuja con Canvas, unas 5 veces más rápido. */
const ligero = (() => {
  const gl = document.createElement('canvas').getContext('webgl');
  if (!gl) return true;
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /basic render|swiftshader|llvmpipe|software/i.test(placa);
})();
// Se dibuja a la resolución real de la pantalla, hasta 1080p
const Z = ligero ? 1 : Math.min(1.5, Math.max(1, (Math.max(screen.width, screen.height) * devicePixelRatio) / VISTA_W));
const entero = (v: number) => (ligero ? Math.round(v * Z) / Z : v);
const TOTAL = paquete.mapas.length;
Object.assign(reglas, paquete.reglas);
const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;
const C = (hex: string) => Phaser.Display.Color.HexStringToColor(hex).color;
const mezcla = (a: number, b: number, k: number) => a + (b - a) * k;
const borde = C(TINTA);
type G = Phaser.GameObjects.Graphics;
type Img = Phaser.GameObjects.Image;

// --- Avance guardado en el aparato del jugador ---
const CLAVE = `avance-${paquete.id}`;
const avance = { abierto: 0, estrellas: Array<number>(TOTAL).fill(0), puntos: Array<number>(TOTAL).fill(0),
  /** Veces que ya usó cada movimiento: los avisos que lo enseñan salen solo las primeras */
  aprendido: { trepar: 0, subir: 0 } };
try {
  const a = JSON.parse(localStorage.getItem(CLAVE) ?? '{}');
  if (Number.isInteger(a.abierto)) avance.abierto = Math.max(0, Math.min(TOTAL - 1, a.abierto));
  for (const c of ['estrellas', 'puntos'] as const) for (let i = 0; i < TOTAL; i++) avance[c][i] = Number(a[c]?.[i]) || 0;
  for (const c of ['trepar', 'subir'] as const) avance.aprendido[c] = Number(a.aprendido?.[c]) || 0;
} catch { /* sin avance guardado */ }
const guardar = () => { try { localStorage.setItem(CLAVE, JSON.stringify(avance)); } catch { /* sin almacenamiento */ } };

// --- Partida a medias: se guarda una, para retomarla en el mismo punto ---
interface Partida { nivel: number; firma: string; estado: Estado }
const CLAVE_PARTIDA = `partida-${paquete.id}`;
/** Cambia si cambia el diseño del nivel: una partida vieja ya no encajaría. */
const firmaDe = (n: number) => { let h = 7; for (const c of JSON.stringify(paquete.mapas[n])) h = (h * 31 + c.charCodeAt(0)) | 0; return `${h}.${Object.keys(crearEstado(paquete.mapas[n])).length}`; };
let partida: Partida | null = null;
try {
  const p = JSON.parse(localStorage.getItem(CLAVE_PARTIDA) ?? 'null') as Partida | null;
  if (p && paquete.mapas[p.nivel] && p.nivel <= avance.abierto && p.firma === firmaDe(p.nivel) && !p.estado.fin) partida = p;
} catch { /* sin partida guardada */ }
/** Devuelve si quedó escrita en el aparato. */
function guardarPartida(p: Partida | null) {
  partida = p;
  try { if (p) localStorage.setItem(CLAVE_PARTIDA, JSON.stringify(p)); else localStorage.removeItem(CLAVE_PARTIDA); return true; } catch { return false; }
}

// --- Entrada: teclado y botones táctiles ---
const teclas = new Set<string>();
const dedos = { izq: false, der: false, salto: false, laser: false, guarda: false };
const USADAS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', 'KeyA', 'KeyD', 'KeyW', 'KeyE', 'KeyF', 'KeyX', 'KeyG'];
const soltar = () => { teclas.clear(); dedos.izq = dedos.der = dedos.salto = dedos.laser = dedos.guarda = false; };
addEventListener('keydown', (e) => {
  if (!$('panel').hidden) return;
  if ((e.code === 'Escape' || e.code === 'KeyP') && !document.getElementById('firmadev')) { pausar(); return; }
  if (e.code === 'KeyM' && !document.getElementById('firmadev')) { if (escena().jugando) { escena().detener(); pantallaInicio(numero); } return; }
  if (USADAS.includes(e.code)) { e.preventDefault(); teclas.add(e.code); }
});
addEventListener('keyup', (e) => teclas.delete(e.code));
addEventListener('blur', soltar);
for (const id of ['izq', 'der', 'salto', 'laser', 'guarda'] as const) {
  const b = $(id);
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); dedos[id] = true; });
  for (const fin of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(fin, () => { dedos[id] = false; });
}
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('tactiles');
addEventListener('touchstart', () => document.body.classList.add('tactiles'), { once: true });
const leer = (): Entrada => ({
  izq: dedos.izq || teclas.has('ArrowLeft') || teclas.has('KeyA'),
  der: dedos.der || teclas.has('ArrowRight') || teclas.has('KeyD'),
  salto: dedos.salto || teclas.has('Space') || teclas.has('ArrowUp') || teclas.has('KeyW'),
  mano: teclas.has('KeyE'),
  laser: dedos.laser || teclas.has('KeyF') || teclas.has('KeyX'),
  guarda: dedos.guarda || teclas.has('KeyG'),
});

// FirmaDev: código Konami o Ctrl+Shift+J
const KONAMI = 'arrowup,arrowup,arrowdown,arrowdown,arrowleft,arrowright,arrowleft,arrowright,b,a';
let secuencia: string[] = [];
addEventListener('keydown', (e) => {
  secuencia = [...secuencia, e.key.toLowerCase()].slice(-10);
  if (secuencia.join() === KONAMI || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'j')) { e.preventDefault(); secuencia = []; soltar(); mostrarFirmaDev(); }
});

let numero = partida?.nivel ?? avance.abierto;
let reanudar = false;

const SPRITE = { saltarin: 'spam', caminante: 'error', volador: 'virus', cazador: 'cazador' } as const;
/** Color del láser: uno por nivel desde el 6; en el último, todos. */
const LASERES = [0xff3b4e, 0x4dff7a, 0x4aa8ff, 0xffd93b];
const colorTiro = (n: number) => LASERES[(numero === TOTAL - 1 ? n : numero - 5) & 3];

class Juego extends Phaser.Scene {
  e!: Estado;
  private nivel!: Nivel;
  private tema!: Tema;
  private capas: { par: Img[]; factor: number; deriva: number }[] = [];
  /** Piezas fijas con su tramo horizontal: solo se dibuja lo que se ve. */
  private fijas: { o: Phaser.GameObjects.Components.Visible; a: number; b: number }[] = [];
  private robot!: Img;
  private sombra!: Phaser.GameObjects.Ellipse;
  private moviles: G[] = [];
  private fragiles: G[] = [];
  private prensas: Img[] = [];
  private trampas!: G;
  private aura!: G;
  private hud!: G;
  private sierras: Img[] = [];
  private leads: Img[] = [];
  private curas: Img[] = [];
  private escudos: Img[] = [];
  private enemigos: Img[] = [];
  private banderas: { x: number; img: Img; activa: boolean }[] = [];
  private trampolines: Img[] = [];
  private corazones: Img[] = [];
  private marcador!: Phaser.GameObjects.Text;
  private cuenta!: Phaser.GameObjects.Text;
  private polvo!: Phaser.GameObjects.Particles.ParticleEmitter;
  private brillo!: Phaser.GameObjects.Particles.ParticleEmitter;
  private papel!: Phaser.GameObjects.Particles.ParticleEmitter;
  private llama!: Phaser.GameObjects.Particles.ParticleEmitter;
  private antes = { x: 0, y: 0, vy: 0, enSuelo: true };
  private forma = 1; // estirar y aplastar al robot
  private resto = 0;
  private pausaGolpe = 0; // el juego se detiene un instante para que el golpe se sienta
  private inclina = 0;
  private mira = 0;
  private latido = 0;
  private leccion!: Phaser.GameObjects.Text;
  private debajo = 0;
  private desde = 0;
  private trepando = false;
  private firme: [number, number] = [0, 0];
  private armas: Img[] = [];
  private recargas: Img[] = [];
  private pistola!: Img;
  private rayos!: G;
  private vidas!: G;
  private destello = 0;
  private cascos: (Img | null)[] = [];
  private iconoLaser!: Img;
  private cargas!: Phaser.GameObjects.Text;
  private cx = 0;
  private cy = 0;
  private corriendo = false;
  private cielo: Cielo = () => {};
  private inicio = 0;
  private letreros: { caja: Phaser.GameObjects.Container; desde: number }[] = [];
  private icono!: Img;
  private usos!: Phaser.GameObjects.Text;
  private tecla!: Phaser.GameObjects.Container;
  private fuegos!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor() { super('juego'); }

  private poner: Poner = (clave, w, h, escala, dibujar) => {
    if (this.textures.exists(clave)) this.textures.remove(clave);
    const t = this.textures.createCanvas(clave, Math.ceil(w * escala), Math.ceil(h * escala))!, k = t.getContext();
    k.scale(escala, escala); k.lineJoin = k.lineCap = 'round';
    dibujar(k); t.refresh();
    this.registry.set(clave, escala);
  };
  /** Imagen a su tamaño de diseño, sin importar la resolución a la que se dibujó. */
  private imagen(x: number, y: number, clave: string, tam = 1) { return this.add.image(x, y, clave).setScale(tam / this.registry.get(clave)); }
  private fija<O extends Phaser.GameObjects.Components.Visible>(o: O, a: number, b: number): O { this.fijas.push({ o, a, b }); return o; }

  private rotulo(x: number, y: number, texto: string, size: number, color: string, titular = true, extra: Phaser.Types.GameObjects.Text.TextStyle = {}) {
    return this.add.text(x, y, texto, { fontFamily: titular ? '"Space Grotesk", system-ui' : 'Inter, system-ui', fontStyle: titular ? '700' : '500', fontSize: `${size}px`, color, align: 'center', ...extra }).setResolution(Z);
  }

  /** Letrero de servicio en la cara del terreno: reduce la letra hasta que el texto quepa. */
  private cartel(x: number, y: number, w: number, h: number, titulo: string, texto: string, propio: boolean) {
    const g = this.fija(this.add.graphics(), x, x + w);
    g.fillStyle(borde, 0.45).fillRoundedRect(x + 3, y + 6, w, h, 14);
    g.fillStyle(0xffffff).fillRoundedRect(x, y, w, h, 14);
    g.fillStyle(propio ? 0xffc145 : 0x0a7f87).fillRoundedRect(x, y, w, 42, { tl: 14, tr: 14, bl: 0, br: 0 });
    g.lineStyle(4, borde).strokeRoundedRect(x, y, w, h, 14);
    const ajuste = { wordWrap: { width: w - 28, useAdvancedWrap: true } };
    const arriba = this.fija(this.rotulo(x + w / 2, y + 22, titulo, 27, propio ? TINTA : '#FFFFFF').setOrigin(0.5), x, x + w);
    for (let s = 27; s > 15 && arriba.width > w - 24; s--) arriba.setFontSize(s);
    const abajo = this.fija(this.rotulo(x + w / 2, y + 43 + (h - 44) / 2, texto, 23, '#12304D', false, ajuste).setOrigin(0.5), x, x + w);
    for (let s = 23; s > 14 && abajo.height > h - 50; s--) abajo.setFontSize(s);
  }

  private terreno(x: number, y: number, w: number, h: number, semilla: number) {
    const t = this.tema, g = this.fija(this.add.graphics(), x, x + w);
    const a = C(t.suelo[0]), b = C(t.suelo[1]), claro = C(t.cesped);
    if (ligero) g.fillStyle(a).fillRect(x, y + 10, w, h).fillStyle(b, 0.5).fillRect(x, y + 170, w, h - 160); // Canvas no pinta degradados aquí
    else g.fillGradientStyle(a, a, b, b, 1).fillRect(x, y + 10, w, h);
    // Pistas de circuito dentro de la tierra
    g.lineStyle(3, claro, 0.22);
    for (let px = x + 30, i = semilla; px < x + w - 70; px += 96, i++) {
      const py = y + 56 + ((i * 37) % 5) * 34, sube = i % 2 ? 18 : -18;
      g.beginPath().moveTo(px, py).lineTo(px + 26, py).lineTo(px + 44, py + sube).lineTo(px + 62, py + sube).strokePath();
      g.fillStyle(claro, 0.32).fillCircle(px, py, 5).fillCircle(px + 64, py + sube, 5);
    }
    g.fillStyle(0xffffff, 0.07).fillRect(x + 2, y + 20, 8, h).fillStyle(0x000000, 0.2).fillRect(x + w - 12, y + 20, 10, h);
    g.lineStyle(5, borde).lineBetween(x, y + 10, x, y + h).lineBetween(x + w, y + 10, x + w, y + h);
    // Borde superior con flecos y luz
    g.fillStyle(borde);
    for (let px = x + 12, i = semilla; px < x + w - 34; px += 46, i++) g.fillRoundedRect(px - 3, y + 8, 32, 20 + ((i * 13) % 3) * 5, 9);
    g.fillRoundedRect(x - 3, y - 3, w + 6, 26, 10);
    g.fillStyle(claro);
    for (let px = x + 12, i = semilla; px < x + w - 34; px += 46, i++) g.fillRoundedRect(px, y + 6, 26, 18 + ((i * 13) % 3) * 5, 7);
    g.fillRoundedRect(x, y, w, 19, 8);
    g.fillStyle(0xffffff, 0.5).fillRoundedRect(x + 7, y + 3, w - 14, 5, 2.5);
  }

  /** Plataforma metálica; el color indica lo que hace. */
  private losa(g: G, x: number, y: number, w: number, h: number, color: string) {
    const o = Phaser.Display.Color.HexStringToColor(color).darken(28).color;
    g.fillStyle(borde).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, 12);
    g.fillStyle(o).fillRoundedRect(x, y, w, h, 9);
    g.fillStyle(C(color)).fillRoundedRect(x, y, w, h * 0.62, 8);
    g.fillStyle(0xffffff, 0.5).fillRoundedRect(x + 8, y + 3, w - 16, 4, 2);
    return g;
  }

  private dibujarNivel() {
    const n = this.nivel;
    n.suelos.forEach(([x, y, a], i) => this.terreno(x * T, y * T, a * T, (n.alto - y) * T + 20, i * 3 + 1));
    for (const c of carteles(n, paquete.textos.length, numero)) {
      const t = paquete.textos[c.texto];
      this.cartel(c.x, c.y, c.w, c.h, t.titulo, t.texto, c.texto === numero);
    }
    for (const [x, y, a] of n.plataformas) this.losa(this.fija(this.add.graphics(), x * T, (x + a) * T), x * T, y * T, a * T, 24, '#F1F8FB');
    const pinchos = this.fija(this.add.graphics(), 0, Infinity);
    for (const [x, y, a] of n.pinchos) this.puas(pinchos, x * T, y * T, a * T, 30);
    this.trampolines = n.trampolines.map(([x, y]) => this.imagen((x + 0.5) * T, y * T + 2, 'trampolin', 0.95).setOrigin(0.5, 1));
    const [mx, my] = n.meta;
    this.fija(this.imagen(mx * T + 190, my * T + 5, 'oficina', 0.98).setOrigin(0.5, 1), mx * T - 100, mx * T + 480);
    this.banderas = n.controles.map(([x, y]) => ({ x: x * T, activa: false, img: this.imagen(x * T, y * T + 2, 'bandera_0').setOrigin(0.2, 1) }));
    this.moviles = n.moviles.map((m) => {
      const g = this.add.graphics(), w = m.ancho * T;
      g.fillStyle(C(this.tema.cesped), 0.35).fillEllipse(w * 0.25, 32, 30, 16).fillEllipse(w * 0.75, 32, 30, 16);
      this.losa(g, 0, 0, w, 24, '#27C9CF');
      const d = m.dx ? 0 : 1; // flechas: hacia dónde se mueve
      g.fillStyle(borde, 0.75);
      for (const s of [-1, 1]) if (d) g.fillTriangle(w / 2 + s * 14 - 7, s < 0 ? 15 : 8, w / 2 + s * 14 + 7, s < 0 ? 15 : 8, w / 2 + s * 14, s < 0 ? 6 : 17); else g.fillTriangle(w / 2 + s * 8, 5, w / 2 + s * 8, 17, w / 2 + s * 20, 11);
      return g;
    });
  }

  private puas(g: G, x: number, y: number, w: number, alto: number) {
    const cuantas = Math.round(w / 21), p = w / cuantas;
    for (let i = 0; i < cuantas; i++) {
      const a = x + i * p, m = a + p / 2;
      g.fillStyle(borde).fillTriangle(a - 2, y + 2, m, y - alto - 6, a + p + 2, y + 2);
      g.fillStyle(0xf2f8fb).fillTriangle(a + 3, y, m, y - alto + 2, m, y);
      g.fillStyle(0x8fa6b8).fillTriangle(m, y, m, y - alto + 2, a + p - 3, y);
    }
  }

  create() {
    const n = (this.nivel = paquete.mapas[numero]);
    this.tema = temas[numero];
    this.fijas = []; this.capas = [];
    this.resto = 0; this.pausaGolpe = 0; this.inclina = 0; this.forma = 1; this.mira = 0; this.corriendo = false;
    if (!this.textures.exists('robot_quieto')) {
      crearSprites(this.poner);
      for (let i = 0; i < 5; i++) this.textures.get('papel').add(String(i), 0, i * 14, 0, 14, 9);
    }
    crearFondo(numero, this.tema, this.poner, Z);
    for (const [clave, factor, deriva] of [['f_cielo', 0, 0], ['f_nubes', 0.05, 7], ['f_lejos', 0.12, 0], ['f_medio', 0.28, 0], ['f_cerca', 0.5, 0]] as const) {
      const par = (factor ? [0, 1] : [0]).map(() => this.imagen(0, 0, clave).setOrigin(0).setScrollFactor(0));
      this.capas.push({ par, factor, deriva });
      // El espectáculo del cielo pasa por detrás del escenario; en los niveles 1 y 9, por delante para que se lea
      if (clave === (numero === 0 || numero === 8 ? 'f_medio' : 'f_lejos')) this.cielo = crearCielo(numero, { escena: this, poner: this.poner, z: Z, ligero, numero, imagen: (x, y, c, tam) => this.imagen(x, y, c, tam).setScrollFactor(0) });
    }
    this.inicio = this.time.now; this.letreros = [];
    this.dibujarNivel();
    this.e = crearEstado(n, paquete.agarres[numero]);
    const sigue = reanudar && partida?.nivel === numero ? partida.estado : null;
    reanudar = false;
    if (sigue) Object.assign(this.e, structuredClone(sigue));
    this.firme = [...this.e.control];
    this.fragiles = this.e.fragiles.map((f) => {
      const g = this.add.graphics();
      if (f.falso) {
        // Parece suelo; las grietas y el hueco de debajo delatan la trampa
        const a = C(this.tema.suelo[0]);
        g.fillStyle(borde).fillRoundedRect(-3, -3, f.w + 6, 78, 10).fillStyle(a).fillRoundedRect(0, 0, f.w, 72, 8);
        g.fillStyle(C(this.tema.cesped)).fillRoundedRect(0, 0, f.w, 19, 8).fillStyle(0xffffff, 0.35).fillRoundedRect(7, 3, f.w - 14, 5, 2);
        g.lineStyle(4, borde);
        for (let x = 26; x < f.w - 16; x += 48) g.beginPath().moveTo(x, 0).lineTo(x + 10, 20).lineTo(x - 2, 42).lineTo(x + 12, 72).strokePath();
      } else {
        this.losa(g, 0, 0, f.w, 24, '#FFA24B').lineStyle(3.5, borde, 0.85);
        for (const k of [0.28, 0.66]) g.beginPath().moveTo(f.w * k, 0).lineTo(f.w * (k + 0.07), 11).lineTo(f.w * k, 24).strokePath();
      }
      return g;
    });
    this.trampas = this.add.graphics();
    this.prensas = this.e.aplastadores.map((a) => this.imagen(a.x, a.y, 'prensa').setOrigin(0));
    this.sierras = n.sierras.map(() => this.imagen(0, 0, 'sierra', 0.86));
    this.leads = n.monedas.map(([x, y]) => this.imagen((x + 0.4) * T, (y + 0.3) * T, 'lead', 0.82));
    this.curas = n.curas.map(([x, y]) => this.imagen((x + 0.45) * T, (y + 0.3) * T, 'foco', 0.9));
    this.escudos = n.escudos.map(([x, y]) => this.imagen((x + 0.45) * T, (y + 0.25) * T, 'escudo', 0.72));
    this.armas = n.armas.map(([x, y]) => this.imagen((x + 0.45) * T, (y + 0.2) * T, 'arma', 0.95));
    this.recargas = n.recargas.map(([x, y]) => this.imagen((x + 0.45) * T, (y + 0.2) * T, 'recarga', 0.85));
    this.enemigos = n.enemigos.map((m) => this.imagen(0, 0, `${SPRITE[m.tipo]}_i0`, m.tipo === 'cazador' ? 0.92 : 0.86).setOrigin(0.5, 0.95));
    this.cascos = n.enemigos.map((m) => (m.vida && m.tipo !== 'cazador' ? this.imagen(0, 0, 'casco', 0.72) : null));

    // Al retomar una partida, lo ya recogido y vencido no vuelve a salir
    if (sigue) for (const [hechos, imgs] of [[this.e.monedas, this.leads], [this.e.curas, this.curas], [this.e.escudos, this.escudos], [this.e.armas, this.armas], [this.e.recargas, this.recargas], [this.e.vencidos, this.enemigos]] as const) hechos.forEach((h, i) => { if (h) imgs[i].setVisible(false); });

    const chispas = { emitting: false, lifespan: 480, quantity: 1 };
    this.polvo = this.add.particles(0, 0, 'polvo', { ...chispas, speed: { min: 20, max: 90 }, angle: { min: 200, max: 340 }, scale: { start: 0.6, end: 0 }, alpha: { start: 0.7, end: 0 } });
    this.llama = this.add.particles(0, 0, 'fuego', { ...chispas, lifespan: 260, speed: { min: 80, max: 190 }, angle: { min: 70, max: 115 }, scale: { start: 0.9, end: 0 } });
    this.sombra = this.add.ellipse(0, 0, 56, 10, borde, 0.25);
    this.robot = this.imagen(0, 0, 'robot_quieto', 0.5).setOrigin(0.5, 246 / 256);
    this.pistola = this.imagen(0, 0, 'pistola_d', 0.8).setVisible(false);
    this.rayos = this.add.graphics(); this.vidas = this.add.graphics(); this.destello = 0;
    this.aura = this.add.graphics();
    this.brillo = this.add.particles(0, 0, 'brillo', { ...chispas, speed: { min: 60, max: 240 }, scale: { start: 0.55, end: 0 }, tint: [0x19d6da, 0xffffff, 0xffc145] });
    this.papel = this.add.particles(0, 0, 'papel', { ...chispas, frame: ['0', '1', '2', '3', '4'], lifespan: 2200, speed: { min: 260, max: 640 }, angle: { min: 235, max: 305 }, gravityY: 620, rotate: { start: 0, end: 720 }, scale: { min: 0.8, max: 1.5 } });

    this.fuegos = this.add.particles(0, 0, 'papel', { ...chispas, frame: ['0', '1', '2', '3', '4'], lifespan: 1300, speed: { min: 60, max: 330 }, gravityY: 170, scale: { start: 1.1, end: 0 }, rotate: { min: 0, max: 360 } }).setScrollFactor(0);
    // Flecha sobre el robot agarrado: hay que trepar
    const fondo = this.add.graphics().fillStyle(0xffc145).fillRoundedRect(-24, -24, 48, 48, 12).lineStyle(4, borde).strokeRoundedRect(-24, -24, 48, 48, 12);
    this.leccion = this.rotulo(0, 0, '', 26, '#FFE08A', true, { stroke: TINTA, strokeThickness: 7 }).setOrigin(0.5).setVisible(false);
    this.debajo = this.desde = 0; this.trepando = false;
    this.tecla = this.add.container(0, 0, [fondo, this.add.graphics().fillStyle(borde).fillTriangle(0, -15, -14, 2, 14, 2).fillRect(-6, 0, 12, 14)]).setVisible(false);

    this.crearMarcador();
    this.cameras.main.setOrigin(0, 0).setZoom(Z);
    this.antes = { x: this.e.x, y: this.e.y, vy: 0, enSuelo: true };
    this.cx = this.e.x - 420; this.cy = this.e.y - 500;
    this.pintar(1, 0);
  }

  private crearMarcador() {
    this.hud = this.add.graphics().setScrollFactor(0);
    this.corazones = Array.from({ length: reglas.vidasMax }, (_, i) => this.imagen(46 + i * 44, 42, 'corazon', 0.78).setScrollFactor(0));
    this.icono = this.imagen(0, 42, 'mano', 0.72).setScrollFactor(0);
    this.iconoLaser = this.imagen(0, 42, 'rayo', 0.72).setScrollFactor(0);
    this.cargas = this.rotulo(0, 42, '', 24, '#EAF6FA').setOrigin(0, 0.5).setScrollFactor(0);
    this.usos = this.rotulo(0, 42, '', 24, '#EAF6FA').setOrigin(0, 0.5).setScrollFactor(0);
    this.imagen(VISTA_W - 236, 42, 'lead', 0.62).setScrollFactor(0);
    this.cuenta = this.rotulo(VISTA_W - 212, 42, '', 22, '#EAF6FA').setOrigin(0, 0.5).setScrollFactor(0);
    this.marcador = this.rotulo(VISTA_W - 32, 42, '', 27, '#FFC145').setOrigin(1, 0.5).setScrollFactor(0);
  }

  empezar() {
    despertarSonido();
    musica(true, numero);
    soltar();
    this.corriendo = true;
    this.anunciar();
  }
  seguir() { soltar(); this.resto = 0; this.corriendo = true; musica(true); }
  detener() {
    this.corriendo = false; musica(false);
    // Se guarda con los pies en tierra: retomar en pleno salto sobre un hueco sería injusto
    const e = structuredClone(this.e);
    if (!e.enSuelo || e.movil >= 0) Object.assign(e, { x: this.firme[0], y: this.firme[1], vx: 0, vy: 0, enSuelo: true, movil: -1, agarre: 0, repisa: -1, trepa: 0, saltos: 0, rebotando: false });
    Object.assign(e, { sucesos: [], tiros: [], golpe: Math.max(0.9, e.golpe) });
    guardarPartida({ nivel: numero, firma: firmaDe(numero), estado: e });
  }
  get jugando() { return this.corriendo; }

  /** Nombre del nivel y consejo; después, unas palabras de ánimo. */
  private anunciar() {
    this.letrero(`Nivel ${numero + 1}: ${paquete.niveles[numero]}`, paquete.pistas[numero] ?? '', 0);
    const faltan = TOTAL - numero;
    this.letrero(paquete.animos[numero], faltan > 1 ? `Te faltan ${faltan} niveles para descubrir ${paquete.plan.nombre}` : `¡Al terminar este nivel descubres ${paquete.plan.nombre}!`, 4300);
  }
  private letrero(arriba: string, abajo: string, espera: number) {
    const titulo = this.rotulo(0, -24, arriba, 34, espera ? '#FFC145' : '#FFFFFF').setOrigin(0.5);
    const pista = this.rotulo(0, 20, abajo, 21, '#BFEFF2', false).setOrigin(0.5);
    const w = Math.max(titulo.width, pista.width) + 70;
    const g = this.add.graphics();
    g.fillStyle(borde, 0.88).fillRoundedRect(-w / 2, -56, w, 104, 18).lineStyle(3, C(this.tema.cesped)).strokeRoundedRect(-w / 2, -56, w, 104, 18);
    const caja = this.add.container(VISTA_W / 2, 190, [g, titulo, pista]).setScrollFactor(0, 0, true).setAlpha(0);
    this.letreros.push({ caja, desde: this.time.now + espera });
  }

  /** El lead recogido vuela hasta el marcador, que late al recibirlo. */
  private volar(img: Img) {
    const cam = this.cameras.main, x0 = img.x - cam.scrollX, y0 = img.y - cam.scrollY, x1 = VISTA_W - 236, y1 = 42;
    const v = this.imagen(x0, y0, 'lead', 0.82).setScrollFactor(0), base = v.scaleX;
    this.tweens.addCounter({ from: 0, to: 1, duration: 480, ease: 'Sine.easeIn',
      onUpdate: (w) => { const k = w.getValue() ?? 1; v.setPosition(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 60).setScale(base * (1 - 0.3 * k)); },
      onComplete: () => { v.destroy(); this.latido = 1; } });
  }

  private flota(x: number, y: number, texto: string, color = '#FFFFFF') {
    const t = this.rotulo(x, y, texto, 24, color, true, { stroke: TINTA, strokeThickness: 6 }).setOrigin(0.5);
    this.tweens.add({ targets: t, y: y - 54, alpha: 0, duration: 750, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  /** Enseña a trepar y a subirse a las plataformas justo cuando hace falta, solo las primeras veces. */
  private ensenar(x: number, y: number, dt: number) {
    const e = this.e, toque = document.body.classList.contains('tactiles');
    // Parado bajo una plataforma que aún tiene leads: seguramente se cayó de ella
    const cerca = e.enSuelo && avance.aprendido.subir < 2 && this.nivel.plataformas.some(([px, py, w]) => {
      const alto = e.y / T - py;
      return alto > 1.5 && alto < 4.6 && e.x > px * T && e.x < (px + w) * T && this.nivel.monedas.some(([mx, my], i) => !e.monedas[i] && my < py && my > py - 2.5 && mx > px - 0.5 && mx < px + w);
    });
    this.debajo = cerca ? this.debajo + dt : 0;
    if (this.debajo > 0.7) this.desde = e.y;
    else if (this.desde && e.enSuelo) { if (e.y < this.desde - T && avance.aprendido.subir < 2) { avance.aprendido.subir++; guardar(); } this.desde = 0; }
    const texto = e.fin ? '' : e.agarre && avance.aprendido.trepar < 2 ? (toque ? '¡Te agarraste! Mantén el botón ↑ para trepar' : '¡Te agarraste! Mantén ↑ para trepar')
      : this.debajo > 0.7 ? (toque ? 'Salta y mantén el botón ↑ para subirte' : 'Salta y mantén la tecla para subirte') : '';
    if (this.leccion.text !== texto) this.leccion.setText(texto);
    const cam = this.cameras.main, medio = this.leccion.displayWidth / 2 + 16;
    this.leccion.setVisible(!!texto).setPosition(Math.max(cam.scrollX + medio, Math.min(cam.scrollX + VISTA_W - medio, x)), Math.max(130, y - (e.agarre ? 212 : 128)));
  }

  /** Convierte lo que pasó en la física en sonido, partículas y movimiento. */
  private efectos(antes: { x: number; y: number }) {
    const e = this.e;
    for (const s of e.sucesos) {
      sonar(s === 'salto' && e.saltos === 2 ? 'doble' : s);
      if (s === 'salto') { this.forma = 1.16; if (e.saltos === 2) this.llama.explode(12, e.x - e.mirando * 20, e.y - 34); else this.polvo.explode(7, e.x, e.y); }
      if (s === 'rebote') {
        this.forma = 1.25;
        const t = this.trampolines.reduce((a, b) => (Math.abs(b.x - e.x) < Math.abs(a.x - e.x) ? b : a));
        const base = 0.95 / this.registry.get('trampolin');
        this.tweens.add({ targets: t, scaleY: { from: base * 0.4, to: base }, duration: 420, ease: 'Elastic.easeOut' });
      }
      if (s === 'agarre') { this.forma = 0.9; this.polvo.explode(6, e.x + e.mirando * 18, e.y - 60); this.trepando = true; if (avance.aprendido.trepar >= 2) this.flota(e.x, e.y - 196, e.agarres ? `¡Agarrado! Quedan ${e.agarres}` : '¡Agarrado! Era el último', '#7FF3F0'); }
      if (s === 'laser') { this.destello = 1; this.forma = 0.94; const u = e.tiros[e.tiros.length - 1]; if (u) this.brillo.explode(3, u.x + u.d * 6, u.y); }
      if (s === 'impacto') { this.pausaGolpe = 0.045; this.cameras.main.shake(80, 0.0035); }
      if (s === 'herido') { this.brillo.explode(9, e.toque[0], e.toque[1]); this.cameras.main.shake(50, 0.002); }
      if (s === 'rebota') this.brillo.explode(5, e.toque[0], e.toque[1]);
      if (s === 'huye' || s === 'escudo') this.flota(e.toque[0], e.y - 170, s === 'huye' ? '¡Huye! Síguelo' : '¡Escudo! No lo sueltes', s === 'huye' ? '#FFE08A' : '#7FF3F0');
      if (s === 'metal') { this.pausaGolpe = 0.05; this.forma = 1.2; this.brillo.explode(14, e.x, e.y); this.flota(e.x, e.y - 120, '¡Es de metal! Dispárale', '#FFB3BA'); }
      if (s === 'alerta') { this.cameras.main.shake(160, 0.003); this.flota(e.x, e.y - 150, '¡Un cazador te persigue!', '#FF8A94'); }
      if (s === 'guarda' || s === 'saca') this.flota(e.x, e.y - 120, s === 'guarda' ? 'Pistola guardada' : 'Pistola lista', '#7FF3F0');
      if (s === 'choca') this.polvo.explode(3, e.x + e.mirando * 60, e.y - 42);
      if (s === 'cuelga') { this.forma = 1.14; this.polvo.explode(4, e.x, e.y - 92); }
      if (s === 'agarre') this.pausaGolpe = 0.07;
      if (s === 'pisar') { this.pausaGolpe = 0.06; this.forma = 1.2; this.cameras.main.shake(90, 0.004); }
      if (s === 'dano') { this.pausaGolpe = 0.09; navigator.vibrate?.(60); }
      if (s === 'resbala') this.trepando = false;
      if (s === 'cuelga' || (s === 'arriba' && this.trepando)) { const cual = s === 'cuelga' ? 'subir' : 'trepar'; this.trepando = false; if (avance.aprendido[cual] < 2) { avance.aprendido[cual]++; guardar(); } }
      if (s === 'arriba') { this.forma = 1.15; this.polvo.explode(8, e.x, e.y); }
      if (s === 'cruje') this.polvo.explode(5, e.x, e.y + 14);
      if (s === 'golpe') { this.cameras.main.shake(140, 0.005); for (const a of e.aplastadores) if (a.fase === 'abajo' && a.reloj < 0.05) this.polvo.explode(14, a.x + a.w / 2, a.y + a.h); }
      if (s === 'dano') { this.cameras.main.shake(220, 0.009); this.cameras.main.flash(160, 239, 75, 91); this.brillo.explode(16, antes.x, antes.y - 46); }
      if (s === 'inmune') this.brillo.explode(30, e.x, e.y - 50);
      if (s === 'meta') for (const dx of [-150, 0, 150]) this.papel.explode(46, e.x + 150 + dx, e.y - 30);
      // El último nivel se despide con fuegos artificiales
      if (s === 'meta' && numero === TOTAL - 1) for (let i = 0; i < 14; i++) this.time.delayedCall(150 + i * 380, () => this.fuegos.explode(ligero ? 26 : 60, 120 + ((i * 397) % 1040), 110 + ((i * 83) % 150)));
    }
    const recoge = (hechos: boolean[], imgs: Img[], texto: string, color?: string, vuela = false) => hechos.forEach((h, i) => {
      if (!h || !imgs[i].getData('vivo')) return;
      imgs[i].setData('vivo', false).setVisible(false);
      this.brillo.explode(hechos === e.armas || hechos === e.recargas ? 26 : 8, imgs[i].x, imgs[i].y);
      if (vuela) this.volar(imgs[i]);
      if (texto) this.flota(imgs[i].x, imgs[i].y - (imgs === this.armas || imgs === this.recargas ? 92 : 18), texto, color);
    });
    recoge(e.monedas, this.leads, '', undefined, true);
    recoge(e.curas, this.curas, '+1 vida', '#FFC145');
    recoge(e.escudos, this.escudos, 'Escudo de IA', '#7FF3F0');
    recoge(e.armas, this.armas, `¡Láser! ${document.body.classList.contains('tactiles') ? 'Toca el rayo' : 'F dispara, G guarda'}`, '#FFE08A');
    recoge(e.recargas, this.recargas, `+${reglas.balas} disparos`, '#7FF3F0');
    e.vencidos.forEach((v, i) => {
      const img = this.enemigos[i];
      if (!v || !img.getData('vivo')) return;
      img.setData('vivo', false);
      this.flota(img.x, img.y - 60, `+${reglas.puntosEnemigo}`, '#FFC145'); this.polvo.explode(10, img.x, img.y - 20); this.brillo.explode(12, img.x, img.y - 24);
      this.tweens.add({ targets: img, scaleY: img.scaleY * 0.2, alpha: 0, duration: 260, onComplete: () => img.setVisible(false) });
    });
  }

  private terminar() {
    this.corriendo = false;
    musica(false);
    const ganado = this.e.fin === 'ganado';
    if (partida?.nivel === numero) guardarPartida(null);
    const r = puntuacion(this.nivel, this.e);
    if (ganado) {
      avance.estrellas[numero] = Math.max(avance.estrellas[numero], r.estrellas);
      avance.puntos[numero] = Math.max(avance.puntos[numero], r.puntos);
      avance.abierto = Math.max(avance.abierto, Math.min(TOTAL - 1, numero + 1));
      guardar();
    }
    $('pausa').hidden = true;
    this.time.delayedCall(ganado ? 1500 : 700, () => (ganado ? pantallaGanado(r, this.nivel.monedas.length, this.e.t) : pantallaPerdido()));
  }

  /** k: fracción entre el paso anterior de la física y el actual, para que el movimiento sea fluido. */
  private pintar(k: number, dt: number) {
    const e = this.e, n = this.nivel, t = e.t - PASO * (1 - k);
    const salto = Math.hypot(e.x - this.antes.x, e.y - this.antes.y) > 90;
    const x = salto ? e.x : mezcla(this.antes.x, e.x, k), y = salto ? e.y : mezcla(this.antes.y, e.y, k);

    // Cámara: se adelanta hacia donde corre
    const alto = n.alto * T - VISTA_H;
    this.mira = mezcla(this.mira, e.vx * 0.42, 1 - Math.exp(-dt * 2.2));
    const suave = salto ? 1 : 1 - Math.exp(-dt * 9);
    this.cx = mezcla(this.cx, x - VISTA_W * 0.44 + this.mira, suave);
    this.cy = mezcla(this.cy, y - VISTA_H * 0.62, salto ? 1 : 1 - Math.exp(-dt * 5));
    const vx = Math.max(0, Math.min(n.ancho * T - VISTA_W, this.cx)), vy = Math.max(-40, Math.min(alto, this.cy));
    this.cameras.main.setScroll(Math.round(vx * Z) / Z, Math.round(vy * Z) / Z);
    const ve = (a: number, b = a) => b > vx - 120 && a < vx + VISTA_W + 120;
    for (const f of this.fijas) f.o.setVisible(ve(f.a, f.b));
    for (const c of this.capas) {
      const p = (vx * c.factor + this.time.now / 1000 * c.deriva) % VISTA_W;
      // En píxeles exactos: sin placa de video, dibujar a medio píxel cuesta el doble
      c.par.forEach((img, i) => img.setPosition(entero(i * VISTA_W - p), c.factor ? entero((alto - vy) * c.factor * 0.35) : 0).setVisible(i ? p > 0 : p < VISTA_W));
    }

    // Los letreros siguen el reloj, no los cuadros: duran lo mismo en un equipo lento
    this.letreros = this.letreros.filter(({ caja, desde }) => {
      const q = this.time.now - desde, alfa = Math.max(0, Math.min(1, q / 300, (4000 - q) / 300));
      caja.setAlpha(alfa).setY(190 - 20 * alfa).setVisible(alfa > 0);
      if (q > 4000) caja.destroy();
      return q <= 4000;
    });
    this.cielo((this.time.now - this.inicio) / 1000, vx);

    // Robot
    const corre = Math.abs(e.vx) > 30, ganado = e.fin === 'ganado';
    const cuadro = ganado ? 'feliz' : e.golpe > 0.9 ? 'dano'
      : e.repisa >= 0 ? 'sube'
      : e.agarre ? `trepa_${e.vy < 0 ? Math.floor(t * 9) % 2 : 0}`
      : !e.enSuelo ? (e.vy < -60 ? (e.saltos === 2 ? 'doble' : 'sube') : 'baja')
      : corre ? `correr_${Math.floor(x / 17 * e.mirando + 1e5) % CUADROS}`
      : t % 3.2 > 3.05 ? 'parpadeo' : t % 1.2 > 0.6 ? 'respira' : 'quieto';
    this.forma = mezcla(this.forma, 1, 1 - Math.exp(-dt * 11));
    const brinco = ganado ? Math.abs(Math.sin(this.time.now / 130)) * 26 : 0;
    this.robot.setTexture(`robot_${cuadro}`).setPosition(x - e.agarre * 17 + (e.agarre && e.aguante < 0.9 ? Math.sin(t * 60) * 2 : 0), y + 3 - brinco).setFlipX(e.mirando < 0).setScale(0.5 / Math.sqrt(this.forma), 0.5 * this.forma)
      .setAlpha(e.golpe > 0 && e.golpe < 0.9 && Math.sin(t * 40) > 0 ? 0.35 : 1);
    // Se inclina hacia donde va, con un poco de inercia
    const inclinar = ganado || e.agarre ? 0 : e.vx / 340 * (e.enSuelo ? 0.05 : 0.1);
    this.inclina = mezcla(this.inclina, inclinar, 1 - Math.exp(-dt * 10));
    this.robot.setRotation(this.inclina);
    // Láser en la mano, con retroceso, y sus rayos
    this.destello = Math.max(0, this.destello - dt * 7);
    const lleva = e.armado && !e.enfundada && !e.agarre && e.repisa < 0 && !ganado;
    this.pistola.setVisible(lleva);
    if (lleva) this.pistola.setTexture(e.mirando > 0 ? 'pistola_d' : 'pistola_i').setPosition(x + e.mirando * (27 - this.destello * 8), y - 39 + (corre && e.enSuelo ? Math.sin(x / 17) * 2 : 0)).setAlpha(this.robot.alpha);
    const rayos = this.rayos.clear();
    for (const s of e.tiros) {
      const c = colorTiro(s.n), sx = s.x - s.d * 980 * PASO * (1 - k), largo = Math.min(58, 16 + s.t * 700), a = s.d > 0 ? sx - largo : sx;
      rayos.fillStyle(c, 0.28).fillRoundedRect(a - 7, s.y - 11, largo + 14, 22, 11).fillStyle(c, 0.95).fillRoundedRect(a, s.y - 5.5, largo, 11, 5.5).fillStyle(0xffffff).fillRoundedRect(a + 5, s.y - 2, largo - 10, 4, 2);
    }
    if (this.destello > 0.4 && lleva) rayos.fillStyle(colorTiro(e.disparos), 0.6).fillCircle(x + e.mirando * 58, y - 42, 17 * this.destello).fillStyle(0xffffff, 0.95).fillCircle(x + e.mirando * 58, y - 42, 8 * this.destello);
    if (e.agarre && e.vy < 0 && Math.random() < dt * 14) this.polvo.explode(1, x + e.agarre * 18, y - 20);
    this.sombra.setPosition(x, y + 3).setVisible(e.enSuelo);

    n.moviles.forEach((_, i) => { const m = movilEn(n, i, t); this.moviles[i].setPosition(m.x, m.y).setVisible(ve(m.x, m.x + m.w)); });
    e.fragiles.forEach((f, i) => {
      const tiembla = f.reloj >= 0 && f.caido < 0 ? Math.sin(t * 70) * 3 : 0;
      this.fragiles[i].setPosition(f.x + tiembla, f.y + (f.caido >= 0 ? 900 * f.caido * f.caido : 0)).setVisible(f.caido < 0.8 && ve(f.x, f.x + f.w));
    });
    const g = this.trampas.clear();
    e.aplastadores.forEach((a, i) => {
      if (ve(a.x, a.x + a.w)) for (const dx of [0.32, 0.68]) {
        const px = a.x + a.w * dx;
        g.fillStyle(borde).fillRect(px - 8, vy - 20, 16, a.y - vy + 30).fillStyle(0x8fa6bc).fillRect(px - 4, vy - 20, 8, a.y - vy + 30);
      }
      this.prensas[i].setPosition(a.x + (a.fase === 'aviso' ? Math.sin(t * 70) * 4 : 0), a.y).setVisible(ve(a.x, a.x + a.w));
    });
    for (const [px, py, a] of n.retractiles) {
      if (!ve(px * T, (px + a) * T)) continue;
      const fuera = asomo(t);
      if (fuera) this.puas(g, px * T, py * T, a * T, 32 * fuera);
      // La luz avisa: ámbar al asomar, roja fuera
      g.fillStyle(borde).fillRoundedRect(px * T - 4, py * T - 7, a * T + 8, 14, 6).fillStyle(fuera === 1 ? 0xef4b5b : fuera ? 0xffc145 : 0x3e7f95).fillRoundedRect(px * T + 2, py * T - 4, a * T - 4, 7, 3);
    }
    n.sierras.forEach((s, i) => {
      const p = sierraEn(n, i, t), a = (s.x - s.dx) * T, b = (s.x + s.dx) * T;
      if (ve(a, b)) g.fillStyle(borde, 0.8).fillRoundedRect(a - 8, s.y * T - 4, b - a + 16, 9, 4).fillStyle(0xef4b5b, 0.9).fillCircle(a, s.y * T, 5).fillCircle(b, s.y * T, 5);
      this.sierras[i].setPosition(p.x, p.y).setRotation(t * 9).setVisible(ve(p.x));
    });
    for (const b of this.banderas) {
      const activa = e.control[0] >= b.x && b.x > n.inicio[0] * T;
      if (activa && !b.activa) { b.activa = true; b.img.setTexture('bandera_1'); this.brillo.explode(18, b.x + 34, b.img.y - 80); this.tweens.add({ targets: b.img, scaleY: { from: 0.25, to: 0.5 }, duration: 500, ease: 'Elastic.easeOut' }); }
      b.img.setVisible(ve(b.x));
    }
    const premio = (hechos: boolean[], imgs: Img[], puntos: [number, number][], gira: boolean) => imgs.forEach((img, i) => {
      if (hechos[i]) return;
      img.setData('vivo', true).setVisible(ve(img.x)).setY((puntos[i][1] + 0.3) * T + Math.sin(t * 3.4 + img.x / 90) * 5);
      if (gira) img.scaleX = img.scaleY * (0.35 + 0.65 * Math.abs(Math.cos(t * 2.2 + img.x / 260)));
    });
    premio(e.monedas, this.leads, n.monedas, true); premio(e.curas, this.curas, n.curas, false); premio(e.escudos, this.escudos, n.escudos, false);
    premio(e.armas, this.armas, n.armas, false); premio(e.recargas, this.recargas, n.recargas, false);
    this.vidas.clear();
    this.enemigos.forEach((img, i) => {
      if (e.vencidos[i]) { this.cascos[i]?.setVisible(false); return; }
      const m = enemigoAhora(n, e, i, t), caza = e.caza[i], d = m.derecha ? 'd' : 'i';
      img.setData('vivo', true).setTexture(`${SPRITE[n.enemigos[i].tipo]}_${d}${caza && Math.abs(caza.vx) < 20 ? 0 : Math.floor(t * 7) % 2}`).setPosition(m.x - (caza ? caza.vx * PASO * (1 - k) : 0), m.y + 3).setRotation(caza?.aturdido ? -caza.d * 0.13 : 0).setVisible(ve(m.x));
      if (caza?.escudo && ve(m.x)) { const f = caza.escudo < 0.4 && Math.floor(t * 16) % 2 ? 0.35 : 1; this.vidas.fillStyle(0x5ff3f5, 0.2 * f).fillEllipse(m.x, m.y - 56, 116, 142).lineStyle(4, 0xbffcff, 0.9 * f).strokeEllipse(m.x, m.y - 56, 116, 142); }
      const v = n.enemigos[i].vida ?? 1, casco = this.cascos[i];
      if (casco) casco.setPosition(m.x, m.y - (n.enemigos[i].tipo === 'saltarin' ? 66 : 63)).setVisible(ve(m.x));
      // Vida de los que aguantan varios disparos
      if (v > 1 && ve(m.x)) for (let j = 0; j < v; j++) this.vidas.fillStyle(borde, 0.85).fillRoundedRect(m.x - v * 8 + j * 16, m.y - (caza ? 142 : 100), 14, 11, 4).fillStyle(j < e.aguantan[i] ? (caza ? 0xff3b4e : 0xffc145) : 0x4a5a6b).fillRoundedRect(m.x - v * 8 + j * 16 + 2, m.y - (caza ? 140 : 98), 10, 7, 3);
    });

    const colgado = this.corriendo && !!e.agarre && e.vy >= 0;
    this.ensenar(x, y, dt);
    this.tecla.setVisible(colgado).setPosition(x, y - 156 + Math.sin(t * 9) * 5);
    $('salto').classList.toggle('lista', colgado);
    const aura = this.aura.clear();
    // Fuerza que le queda en la mano
    if (e.agarre) aura.fillStyle(borde, 0.85).fillRoundedRect(x - 42, y - 122, 84, 13, 6).fillStyle(e.aguante < 1 ? 0xef4b5b : 0x19d6da).fillRoundedRect(x - 40, y - 120, Math.max(8, 80 * e.aguante / 3), 9, 4);
    if (e.inmune > 0 && (e.inmune > 2 || Math.sin(t * 30) > 0)) {
      const r = 66 + Math.sin(t * 7) * 3;
      aura.fillStyle(0x19d6da, 0.2).fillCircle(x, y - 54, r).lineStyle(4, 0xffc145, 0.95).strokeCircle(x, y - 54, r);
      aura.lineStyle(7, 0xffffff, 0.75).beginPath().arc(x, y - 54, r - 8, 3.6, 4.4).strokePath();
      aura.fillStyle(borde, 0.8).fillRoundedRect(x - 42, y - 142, 84, 12, 6).fillStyle(0xffc145).fillRoundedRect(x - 40, y - 140, Math.max(8, 80 * e.inmune / reglas.inmunidad), 8, 4);
    }

    // Marcador
    const caben = Math.max(reglas.vidas, e.vidas), h = this.hud.clear().fillStyle(borde, 0.78);
    h.fillRoundedRect(16, 18, 18 + caben * 44, 48, 16).fillRoundedRect(VISTA_W - 264, 18, 248, 48, 16);
    const xm = 44 + caben * 44;
    h.fillRoundedRect(xm, 18, 88, 48, 16);
    this.icono.setX(xm + 27).setAlpha(e.agarres ? 1 : 0.35); this.usos.setX(xm + 50).setText(`${e.agarres}`).setAlpha(e.agarres ? 1 : 0.5);
    this.iconoLaser.setVisible(e.armado).setX(xm + 121); this.cargas.setVisible(e.armado).setX(xm + 142);
    if (e.armado) {
      h.fillRoundedRect(xm + 96, 18, 88, 48, 16);
      this.iconoLaser.setAlpha(e.balas && !e.enfundada ? 1 : 0.35); this.cargas.setText(`${e.balas}`).setColor(e.balas > 3 ? '#EAF6FA' : '#FF8A94');
    }
    if ($('laser').hidden === e.armado) $('laser').hidden = !e.armado;
    if ($('guarda').hidden === e.armado) $('guarda').hidden = !e.armado;
    $('laser').classList.toggle('gastado', !e.balas || e.enfundada); $('guarda').classList.toggle('dentro', e.enfundada);
    const largo = 340, x0 = (VISTA_W - largo) / 2;
    h.fillRoundedRect(x0 - 6, 80, largo + 12, 16, 8).fillStyle(0x19d6da).fillRoundedRect(x0, 84, Math.max(8, largo * Math.min(1, e.x / (n.meta[0] * T))), 8, 4);
    for (const [cx] of n.controles) h.fillStyle(e.control[0] >= cx * T ? 0xffc145 : 0x5b7d98).fillCircle(x0 + largo * cx / n.meta[0], 88, 5);
    // Con una sola vida, el corazón late para avisar
    const late = e.vidas === 1 && !e.fin ? 1 + 0.16 * Math.max(0, Math.sin(this.time.now / 130)) : 1;
    this.corazones.forEach((c, i) => c.setAlpha(i < e.vidas ? 1 : 0.22).setVisible(i < caben).setScale((0.78 * (i ? 1 : late)) / this.registry.get('corazon')));
    this.latido = Math.max(0, this.latido - dt * 5); this.cuenta.setScale(1 + 0.28 * this.latido);
    const r = puntuacion(n, e);
    this.marcador.setText(String(r.puntos)); this.cuenta.setText(`${r.monedas}/${n.monedas.length}`);
  }

  update(_: number, ms: number) {
    const dt = Math.min(ms / 1000, 0.1);
    if (this.corriendo && !document.getElementById('firmadev')) {
      const frena = Math.min(dt, this.pausaGolpe);
      this.pausaGolpe -= frena; this.resto += dt - frena;
      while (this.resto >= PASO && !this.e.fin) {
        this.antes = { x: this.e.x, y: this.e.y, vy: this.e.vy, enSuelo: this.e.enSuelo };
        avanzar(this.nivel, this.e, leer());
        if (this.e.enSuelo && this.nivel.suelos.some(([sx, sy, w]) => sy * T === this.e.y && this.e.x > sx * T + 20 && this.e.x < (sx + w) * T - 20)) this.firme = [this.e.x, this.e.y];
        this.efectos(this.antes);
        if (!this.antes.enSuelo && this.e.enSuelo && this.antes.vy > 350) { this.forma = 0.8; this.polvo.explode(6, this.e.x, this.e.y); }
        this.resto -= PASO;
      }
      if (this.e.enSuelo && Math.abs(this.e.vx) > 300 && Math.random() < dt * 9) this.polvo.explode(1, this.e.x - this.e.mirando * 18, this.e.y);
      if (this.e.fin) { this.resto = PASO; this.terminar(); }
    }
    this.pintar(Math.min(1, this.resto / PASO), dt);
  }
}

// --- Pantallas ---
let juego: Phaser.Game;
const escena = () => juego.scene.getScene('juego') as Juego;
let alJugar = () => {}, alVolver = () => {}, alReclamar = () => {}, alReiniciar = () => {}, alSalir = () => {};

function pantalla(o: { titulo: string; texto: string; jugar: string; alJugar: () => void; volver?: string; alVolver?: () => void; logo?: boolean; estrellas?: number; mapa?: boolean; contacto?: boolean; plan?: boolean; premio?: boolean; reiniciar?: string; alReiniciar?: () => void; salir?: string; alSalir?: () => void }) {
  const tarjeta = document.querySelector('.tarjeta')!;
  $('titulo').textContent = o.titulo;
  $('texto').textContent = o.texto;
  $('logo').hidden = !o.logo;
  $('contacto').hidden = !o.contacto;
  $('plan').hidden = $('agenda').hidden = !o.plan;
  $('premio').hidden = !o.premio; $('jugar').classList.toggle('otro', !!o.premio);
  tarjeta.classList.toggle('pergamino', !!o.plan); tarjeta.classList.remove('extender');
  $('texto').hidden = !o.texto;
  tarjeta.classList.toggle('final', !!o.contacto);
  $('estrellas').hidden = o.estrellas === undefined;
  $('estrellas').replaceChildren(...[0, 1, 2].map((i) => { const s = document.createElement('span'); s.textContent = '★'; if (i < (o.estrellas ?? 0)) { s.className = 'si'; s.style.animationDelay = `${i * 0.18}s`; } return s; }));
  $('estrellas').setAttribute('aria-label', `${o.estrellas ?? 0} de 3 estrellas`);
  $('mapa').hidden = $('controles').hidden = !o.mapa;
  $('jugar').hidden = false; $('jugar').textContent = o.jugar; alJugar = o.alJugar;
  $('volver').hidden = !o.volver; $('volver').textContent = o.volver ?? ''; alVolver = o.alVolver ?? (() => {});
  $('reiniciar').hidden = !o.reiniciar; $('reiniciar').textContent = o.reiniciar ?? ''; alReiniciar = o.alReiniciar ?? (() => {});
  $('salir').hidden = !o.salir; $('salir').textContent = o.salir ?? ''; alSalir = o.alSalir ?? (() => {});
  $('pausa').hidden = true;
  $('panel').hidden = false;
  $(o.plan ? 'agenda' : 'jugar').focus({ preventScroll: true });
}

/** Transición: el nivel aparece por un círculo que se abre. */
function abrirIris() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const iris = $('iris');
  iris.hidden = false;
  iris.getAnimations().forEach((a) => a.cancel());
  iris.animate([{ width: '0', height: '0' }, { width: '34vmin', height: '34vmin', offset: 0.45 }, { width: '34vmin', height: '34vmin', offset: 0.6 }, { width: '150vmax', height: '150vmax' }], { duration: 950, easing: 'ease-in-out' }).onfinish = () => { iris.hidden = true; };
}

/** Carga el nivel elegido y empieza. */
function jugarNivel(n: number, seguir = false) {
  numero = n;
  reanudar = seguir;
  if (!seguir && partida?.nivel === n) guardarPartida(null);
  juego.scale.refresh();
  $('panel').hidden = true; $('pausa').hidden = false;
  (document.activeElement as HTMLElement | null)?.blur();
  despertarSonido();
  escena().events.once('create', () => { escena().empezar(); abrirIris(); });
  escena().scene.restart();
}

function pantallaInicio(elegido = partida?.nivel ?? avance.abierto) {
  const total = avance.puntos.reduce((a, b) => a + b, 0), cuantas = avance.estrellas.reduce((a, b) => a + b, 0);
  const aMedias = () => partida?.nivel === elegido, rotulo = () => `${aMedias() ? 'Continuar' : 'Jugar'} nivel ${elegido + 1}`;
  const texto = () => (aMedias() ? `Tienes una partida guardada en el nivel ${elegido + 1}: ${partida!.estado.monedas.filter(Boolean).length} leads y ${partida!.estado.vidas} ${partida!.estado.vidas === 1 ? 'vida' : 'vidas'}.` : total ? `${total} puntos y ${cuantas} de ${TOTAL * 3} estrellas. Nivel ${elegido + 1}: ${paquete.niveles[elegido]}.` : paquete.presentacion);
  pantalla({ titulo: 'Soluciones de IA que transforman tu negocio', texto: texto(), logo: true, mapa: true, jugar: rotulo(), alJugar: () => jugarNivel(elegido, aMedias()), salir: 'Salir', alSalir: pantallaSalir,
    ...(total || partida ? { reiniciar: 'Empezar de nuevo', alReiniciar: () => pantallaBorrar(() => pantallaInicio(elegido)) } : {}),
    // Quien ya llegó a la meta puede volver a leer el plan
    ...(avance.puntos[TOTAL - 1] ? { volver: 'Ver el Plan', alVolver: () => pantallaPlan('Volver al mapa', () => pantallaInicio()) } : {}) });
  $('mapa').replaceChildren(...paquete.niveles.map((nombre, i) => {
    const b = document.createElement('button'), num = document.createElement('b'), est = document.createElement('span');
    b.type = 'button'; b.disabled = i > avance.abierto; b.title = nombre;
    b.setAttribute('aria-label', b.disabled ? `Nivel ${i + 1}, cerrado` : `Nivel ${i + 1}: ${nombre}, ${avance.estrellas[i]} de 3 estrellas`);
    num.textContent = String(i + 1); est.textContent = '★'.repeat(avance.estrellas[i]) + '☆'.repeat(3 - avance.estrellas[i]);
    b.classList.toggle('elegido', i === elegido); b.append(num, est);
    b.addEventListener('click', () => {
      elegido = i;
      Array.from($('mapa').children).forEach((x, j) => x.classList.toggle('elegido', j === i));
      $('jugar').textContent = rotulo(); $('texto').textContent = texto();
    });
    return b;
  }));
}

/** Salir: ofrece guardar la partida a medias y se despide. Una página no puede cerrar su propia pestaña. */
function pantallaSalir() {
  const adios = (texto: string) => pantalla({ titulo: '¡Gracias por jugar!', texto: `${texto} Ya puedes cerrar esta pestaña.`, logo: true, contacto: true, jugar: 'Volver al inicio', alJugar: () => pantallaInicio() });
  const hay = partida, niveles = 'Tus niveles superados siguen guardados en este aparato.';
  if (!hay) { adios(avance.abierto ? niveles : '¡Te esperamos pronto!'); return; }
  pantalla({
    titulo: '¿Guardar tu partida?', texto: `Vas en el nivel ${hay.nivel + 1}, con ${hay.estado.monedas.filter(Boolean).length} leads. Si la guardas, la próxima vez continúas en ese mismo punto.`,
    jugar: 'Guardar y salir', alJugar: () => adios(guardarPartida(hay) ? `Tu partida del nivel ${hay.nivel + 1} quedó guardada en este aparato.` : 'Este navegador no permite guardar la partida.'),
    volver: 'Salir sin guardar', alVolver: () => { guardarPartida(null); adios(avance.abierto ? niveles : '¡Te esperamos pronto!'); },
    reiniciar: 'Cancelar', alReiniciar: () => pantallaInicio(),
  });
}

/** Empezar de cero borra el avance de este aparato: se pregunta antes. */
function pantallaBorrar(cancelar: () => void) {
  pantalla({
    titulo: '¿Empezar de nuevo?', texto: 'Se borrarán los puntos, las estrellas y los niveles abiertos en este aparato. No se puede deshacer.',
    jugar: 'No, conservar mi avance', alJugar: cancelar,
    volver: 'Sí, empezar de cero', alVolver: () => {
      Object.assign(avance, { abierto: 0, estrellas: Array<number>(TOTAL).fill(0), puntos: Array<number>(TOTAL).fill(0), aprendido: { trepar: 0, subir: 0 } });
      guardar(); guardarPartida(null);
      // Puede ser otra persona: tampoco quedan el nombre ni el negocio de la anterior
      try { localStorage.removeItem(CLAVE_PREMIO); } catch { /* sin almacenamiento */ }
      for (const id of ['nombre', 'empresa']) $<HTMLInputElement>(id).value = '';
      jugarNivel(0);
    },
  });
}

/** El secreto prometido durante todo el juego: se abre el cofre y el pergamino se extiende. */
function pantallaPlan(boton: string, seguir: () => void, abierto = false) {
  pantalla({ titulo: paquete.plan.nombre.replace(/^./, (l) => l.toUpperCase()), texto: '', plan: true, jugar: boton, alJugar: seguir });
  alReclamar = () => pantallaPremio(boton, seguir);
  if (abierto || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const tarjeta = document.querySelector<HTMLElement>('.tarjeta')!, cofre = $('cofre');
  tarjeta.hidden = true; cofre.hidden = false;
  sonar('cofre');
  // Un toque adelanta la apertura
  const extender = () => { clearTimeout(espera); cofre.hidden = true; tarjeta.hidden = false; tarjeta.classList.add('extender'); sonar('pergamino'); $('agenda').focus({ preventScroll: true }); };
  const espera = setTimeout(extender, 3000);
  cofre.onclick = extender;
}

/** Premio: la persona deja su nombre y su negocio, y se abre WhatsApp con el mensaje escrito. */
const CLAVE_PREMIO = `premio-${paquete.id}`;
function pantallaPremio(boton: string, seguir: () => void) {
  pantalla({ titulo: paquete.premio.titulo, texto: paquete.premio.texto, premio: true, jugar: 'Volver al pergamino', alJugar: () => { pantallaPlan(boton, seguir, true); } });
  $('aviso').textContent = ''; $('aviso').className = '';
  try {
    const d = JSON.parse(localStorage.getItem(CLAVE_PREMIO) ?? '{}');
    for (const id of ['nombre', 'empresa'] as const) if (typeof d[id] === 'string' && !$<HTMLInputElement>(id).value) $<HTMLInputElement>(id).value = d[id];
  } catch { /* sin datos guardados */ }
  if (!document.body.classList.contains('tactiles')) $('nombre').focus({ preventScroll: true });
}
$('premio').addEventListener('submit', (ev) => {
  ev.preventDefault();
  const campo = (id: string) => $<HTMLInputElement>(id), limpio = (id: string) => campo(id).value.trim().replace(/\s+/g, ' ');
  const nombre = limpio('nombre'), empresa = limpio('empresa');
  const faltaNombre = !/\S+ \S+/.test(nombre), faltaEmpresa = empresa.length < 2;
  campo('nombre').setAttribute('aria-invalid', String(faltaNombre)); campo('empresa').setAttribute('aria-invalid', String(faltaEmpresa));
  const aviso = $('aviso');
  aviso.className = faltaNombre || faltaEmpresa ? '' : 'bien';
  if (faltaNombre || faltaEmpresa) {
    aviso.textContent = faltaNombre ? 'Escribe tu nombre y apellido.' : 'Escribe el nombre de tu negocio.';
    campo(faltaNombre ? 'nombre' : 'empresa').focus();
    return;
  }
  try { localStorage.setItem(CLAVE_PREMIO, JSON.stringify({ nombre, empresa })); } catch { /* sin almacenamiento */ }
  const datos: Record<string, string> = { nombre, empresa, puntos: String(avance.puntos.reduce((a, b) => a + b, 0)) };
  const mensaje = paquete.premio.mensaje.replace(/\{(\w+)\}/g, (todo, k: string) => datos[k] ?? todo);
  window.open(`${paquete.contacto.whatsapp.split('?')[0]}?text=${encodeURIComponent(mensaje)}`, '_blank', 'noopener');
  aviso.textContent = 'Último paso: pulsa Enviar en WhatsApp para que recibamos tus datos.';
});

function pantallaGanado(r: ReturnType<typeof puntuacion>, leads: number, t: number) {
  const ultimo = numero === TOTAL - 1;
  const texto = `${r.puntos} puntos. ${r.monedas} de ${leads} leads en ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}.`;
  const resultado = () => pantalla({ titulo: '¡Completaste los 10 niveles!', texto, logo: true, estrellas: r.estrellas, contacto: true, jugar: 'Volver al mapa', alJugar: () => pantallaInicio(), volver: paquete.plan.boton, alVolver: () => pantallaPremio('Ver mi resultado', resultado), reiniciar: 'Empezar de nuevo', alReiniciar: () => pantallaBorrar(resultado) });
  if (ultimo) pantallaPlan('Ver mi resultado', resultado);
  else {
    const falta = r.estrellas === 3 ? '' : r.estrellas === 2 ? ' Para la tercera estrella: junta el 90 % sin perder vidas.' : ' Junta el 60 % de los leads para la segunda estrella.';
    const quedan = TOTAL - 1 - numero;
    const animo = ` ${quedan === 1 ? '¡Te falta 1 nivel' : `Te faltan ${quedan} niveles`} para descubrir ${paquete.plan.nombre}${quedan === 1 ? '!' : '.'}`;
    pantalla({ titulo: `¡Nivel ${numero + 1} superado!`, texto: texto + falta + animo, estrellas: r.estrellas, jugar: `Siguiente: ${paquete.niveles[numero + 1]}`, alJugar: () => jugarNivel(numero + 1), volver: 'Mapa', alVolver: () => pantallaInicio(), reiniciar: 'Repetir nivel', alReiniciar: () => jugarNivel(numero) });
  }
}
function pantallaPerdido() {
  pantalla({ titulo: 'Te quedaste sin vidas', texto: paquete.animoPerder.replace('{faltan}', numero === TOTAL - 1 ? 'solo este nivel' : `${TOTAL - numero} niveles`), jugar: 'Reintentar', alJugar: () => jugarNivel(numero), volver: 'Mapa', alVolver: () => pantallaInicio(numero) });
}
function pausar() {
  if (!juego || !escena().jugando) return;
  escena().detener();
  pantalla({
    titulo: 'Pausa', texto: `Nivel ${numero + 1}: ${paquete.niveles[numero]}. ${paquete.pistas[numero] ?? ''}`,
    jugar: 'Seguir jugando', alJugar: () => { $('panel').hidden = true; $('pausa').hidden = false; escena().seguir(); },
    volver: 'Ir al inicio', alVolver: () => pantallaInicio(numero),
    reiniciar: 'Reiniciar nivel', alReiniciar: () => jugarNivel(numero),
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(); });
$('jugar').addEventListener('click', () => alJugar());
$('volver').addEventListener('click', () => alVolver());
$('agenda').addEventListener('click', () => alReclamar());
$('reiniciar').addEventListener('click', () => alReiniciar());
$('salir').addEventListener('click', () => alSalir());
$('pausa').addEventListener('click', pausar);
for (const [id, canal] of [['sonido', 'efectos'], ['musica', 'musica']] as const) {
  const boton = $(id), rotular = () => boton.setAttribute('aria-pressed', String(activo(canal)));
  boton.addEventListener('click', () => { alternar(canal); despertarSonido(); rotular(); boton.blur(); });
  rotular();
}

// --- Arranque ---
async function arrancar() {
  $<HTMLImageElement>('logo').src = paquete.imagenes.logo;
  $<HTMLImageElement>('qr').src = paquete.imagenes.qr;
  $<HTMLAnchorElement>('whatsapp').href = paquete.contacto.whatsapp;
  $<HTMLAnchorElement>('tiktok').href = paquete.contacto.tiktok;
  $('cierre').textContent = paquete.contacto.cierre;
  const parrafo = (clase: string, texto: string) => { const p = document.createElement('p'); p.className = clase; p.textContent = texto; return p; };
  const lista = document.createElement('ul');
  lista.append(...paquete.plan.areas.map((a) => { const li = document.createElement('li'); li.textContent = a; return li; }));
  $('plan').replaceChildren(parrafo('entrada', paquete.plan.entrada), parrafo('secreto', paquete.plan.secreto), lista, parrafo('paso', paquete.plan.paso));
  $('condiciones').replaceChildren(...paquete.premio.condiciones.map((c) => { const li = document.createElement('li'); li.textContent = c; return li; }));
  $('reclamar').textContent = paquete.premio.boton;
  $('privacidad').textContent = paquete.premio.uso;
  if (paquete.premio.privacidad) {
    const a = document.createElement('a');
    a.href = paquete.premio.privacidad; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Aviso de privacidad';
    $('privacidad').append(' ', a);
  }
  $('agenda').textContent = paquete.plan.boton;
  $('invita').textContent = paquete.contacto.invitacion;
  // Los textos del juego se dibujan una vez: las letras deben estar listas antes
  await Promise.all(['700 20px "Space Grotesk"', '500 20px Inter'].map((f) => document.fonts.load(f))).catch(() => {});
  juego = new Phaser.Game({
    type: ligero ? Phaser.CANVAS : Phaser.AUTO, parent: 'juego', width: Math.round(VISTA_W * Z), height: Math.round(VISTA_H * Z), backgroundColor: '#04101F',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH }, scene: Juego,
  });
  juego.events.once('ready', () => pantallaInicio());
  // Para las pruebas en este equipo
  if (location.hostname === '127.0.0.1') Object.assign(window, { juego });
}
void arrancar();
