// Los niveles se describen en casillas de 64 px; "y" es la fila de la cara superior.
export const CASILLA = 64;

/** Reglas configurables por negocio. */
export const reglas = { vidas: 3, vidasMax: 5, inmunidad: 8, puntosMoneda: 10, puntosEnemigo: 50, balas: 12 };

export interface Enemigo { tipo: 'saltarin' | 'caminante' | 'volador' | 'cazador'; x: number; hasta: number; y: number; /** Disparos que aguanta (1 si no se indica) */ vida?: number }

export interface Nivel {
  ancho: number;
  alto: number;
  inicio: [number, number];
  meta: [number, number];
  /** Terreno macizo desde la fila y hasta el fondo: [x, y, ancho] */
  suelos: [number, number, number][];
  /** Plataformas que se atraviesan desde abajo: [x, y, ancho] */
  plataformas: [number, number, number][];
  /** Van y vienen entre el punto inicial y (x+dx, y+dy) */
  moviles: { x: number; y: number; ancho: number; dx: number; dy: number; periodo: number }[];
  /** Se desploman al pisarlas */
  fragiles: [number, number, number][];
  /** Trampa: parecen suelo y se hunden: [x, y, ancho] */
  falsos: [number, number, number][];
  pinchos: [number, number, number][];
  /** Pinchos que salen y se esconden: [x, y, ancho] */
  retractiles: [number, number, number][];
  sierras: { x: number; y: number; dx: number; periodo: number }[];
  /** Bloques que caen cuando te acercas: x, fila en reposo, fila del suelo */
  aplastadores: { x: number; y: number; suelo: number }[];
  trampolines: [number, number][];
  controles: [number, number][];
  monedas: [number, number][];
  /** Curan una vida */
  curas: [number, number][];
  /** Dan inmunidad */
  escudos: [number, number][];
  /** Láser para el robot y su recarga */
  armas: [number, number][];
  recargas: [number, number][];
  /** Patrullan entre x y hasta, sobre la fila y */
  enemigos: Enemigo[];
}

export interface Cartel { x: number; y: number; w: number; h: number; texto: number }

/** Reparte los textos del negocio en la cara del terreno ancho, a lo largo de todo el nivel. */
export function carteles(n: Nivel, cuantos: number, primero = 0): Cartel[] {
  const libres: Omit<Cartel, 'texto'>[] = [];
  n.suelos.forEach(([x, y, ancho]) => {
    // Se descartan las columnas que tapa un bloque más alto
    let tramos: [number, number][] = [[x, x + ancho]];
    for (const [ox, oy, oa] of n.suelos) {
      if (oy >= y) continue;
      tramos = tramos.flatMap(([a, b]) => ([[a, Math.min(b, ox)], [Math.max(a, ox + oa), b]] as [number, number][]).filter(([c, d]) => d > c));
    }
    for (const [a, b] of tramos) {
      const caben = Math.floor((b - a) / 4.5);
      for (let i = 0; i < caben; i++) {
        const trozo = (b - a) / caben;
        const w = Math.min(trozo * CASILLA - 24, 420);
        libres.push({ x: (a + trozo * (i + 0.5)) * CASILLA - w / 2, y: y * CASILLA + 36, w, h: 132 });
      }
    }
  });
  libres.sort((a, b) => a.x - b.x);
  const total = Math.min(cuantos, 12);
  if (!total || !libres.length) return [];
  // Si caben más carteles que textos, los textos se repiten para cubrir el nivel
  const usar = Math.min(libres.length, Math.max(total, Math.min(libres.length, total * 2)));
  return Array.from({ length: usar }, (_, i) => ({ ...libres[Math.floor((i * libres.length) / usar)], texto: (primero + i) % total }));
}
