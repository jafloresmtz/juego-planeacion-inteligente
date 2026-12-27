// Textos, contacto y niveles. Lo genera herramientas/empaquetar.mjs en paquete.js.
import type { Nivel, reglas } from './nivel.ts';

export interface Paquete {
  id: string;
  negocio: string;
  presentacion: string;
  niveles: string[];
  /** Consejo que se muestra al empezar cada nivel */
  pistas: string[];
  /** Ánimo al empezar cada nivel y al perder ({faltan} se cambia por lo que queda) */
  animos: string[];
  animoPerder: string;
  /** El secreto que sale del cofre al terminar */
  plan: { nombre: string; entrada: string; secreto: string; areas: string[]; paso: string; boton: string };
  textos: { titulo: string; texto: string }[];
  contacto: { whatsapp: string; tiktok: string; cierre: string; invitacion: string };
  /** Premio por terminar el juego. privacidad: enlace al aviso de privacidad (vacío = no se muestra) */
  premio: { titulo: string; texto: string; condiciones: string[]; boton: string; mensaje: string; uso: string; privacidad: string };
  /** Veces que el robot puede agarrarse a la pared en cada nivel */
  agarres: number[];
  /** Frase que alterna con el nombre de la agencia en la pancarta de cada cielo */
  pancartas: { agencia: string; frases: string[] };
  reglas?: Partial<typeof reglas>;
  imagenes: Record<string, string>;
  mapas: Nivel[];
}

export const paquete = (window as unknown as { PAQUETE: Paquete }).PAQUETE;
