import { readdirSync, readFileSync } from 'node:fs';
import type { Nivel } from '../src/nivel.ts';

const carpeta = new URL('../paquete/niveles/', import.meta.url);
export const niveles: Nivel[] = readdirSync(carpeta).filter((f) => f.endsWith('.json')).sort()
  .map((f) => JSON.parse(readFileSync(new URL(f, carpeta), 'utf-8')));
