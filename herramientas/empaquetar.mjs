// Mete config.json, imágenes y niveles en dist/paquete.js. La carpeta dist/ es la que se publica.
import { copyFileSync, cpSync, readdirSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const carpeta = join(raiz, 'paquete');
const TIPOS = { png: 'image/png', webp: 'image/webp', jpg: 'image/jpeg' };
const aDatos = (ruta) => `data:${TIPOS[ruta.split('.').pop().toLowerCase()]};base64,${readFileSync(ruta).toString('base64')}`;
const leerJson = (ruta) => {
  try { return JSON.parse(readFileSync(ruta, 'utf-8').replace(/^\uFEFF/, '')); }
  catch (e) { throw new Error(`${ruta}: no se pudo leer (${e.message})`); }
};

const config = leerJson(join(carpeta, 'config.json'));
const textos = config.textos ?? [];
if (textos.length < 1 || textos.length > 12) throw new Error(`"textos" debe tener de 1 a 12 elementos (tiene ${textos.length})`);
textos.forEach((t, i) => {
  if (!t.titulo || !t.texto) throw new Error(`Al texto ${i + 1} le falta "titulo" o "texto"`);
  if (t.titulo.length > 30 || t.texto.length > 110) throw new Error(`El texto ${i + 1} es muy largo (título hasta 30 letras, texto hasta 110)`);
});

const imagenes = {};
for (const archivo of readdirSync(join(carpeta, 'imagenes'))) {
  const [nombre, extension] = archivo.split('.');
  if (TIPOS[extension?.toLowerCase()]) imagenes[nombre] = aDatos(join(carpeta, 'imagenes', archivo));
}
const niveles = join(carpeta, 'niveles');
const mapas = readdirSync(niveles).filter((f) => f.endsWith('.json')).sort().map((f) => leerJson(join(niveles, f)));
if (mapas.length !== 10) throw new Error(`Deben ser 10 niveles y hay ${mapas.length}`);
const paquete = { ...config, id: 'planeacion-inteligente-opus', imagenes, mapas };
writeFileSync(join(raiz, 'dist', 'paquete.js'), `window.PAQUETE = ${JSON.stringify(paquete)};\n`);
console.log(`dist/  ${mapas.length} niveles, ${textos.length} textos`);

// La página para probadores usa la misma firma; docs/ es la copia que publica GitHub Pages
copyFileSync(join(raiz, 'src', 'firma.js'), join(raiz, 'dist', 'probar', 'firma.js'));
rmSync(join(raiz, 'docs'), { recursive: true, force: true });
cpSync(join(raiz, 'dist'), join(raiz, 'docs'), { recursive: true });
writeFileSync(join(raiz, 'docs', '.nojekyll'), '');
