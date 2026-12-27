// Ambiente de cada nivel: cada servicio tiene su paisaje, sus colores y su hora del día.
export interface Tema {
  motivo: 'comunidad' | 'creativos' | 'video' | 'campanas' | 'web' | 'seo' | 'embudo' | 'email' | 'ia' | 'tareas';
  relieve: 'ciudad' | 'colinas' | 'montanas';
  cielo: string[];
  astro: [number, number];
  noche?: boolean;
  nube: string;
  bruma: string;
  lejos: string;
  luz: string;
  medio: [string, string];
  claro: string;
  cerca: [string, string];
  suelo: [string, string];
  cesped: string;
}

export const temas: Tema[] = [
  { motivo: 'comunidad', relieve: 'ciudad', cielo: ['#4DB8EA', '#A9E3F6', '#F2FCFF'], astro: [980, 150], nube: '#FFFFFF', bruma: 'rgba(242,252,255,.7)', lejos: '#A5D6EA', luz: '#D3EEF8', medio: ['#79BFDC', '#5DA8C9'], claro: '#E4F6FC', cerca: ['#3D8FB0', '#2A7595'], suelo: ['#1C4C78', '#0B2543'], cesped: '#2FD9C4' },
  { motivo: 'creativos', relieve: 'colinas', cielo: ['#F28FB8', '#FBC4CC', '#FFF0DD'], astro: [260, 170], nube: '#FFF3F6', bruma: 'rgba(255,240,221,.6)', lejos: '#EBA9C4', luz: '#F4C0CF', medio: ['#D187B4', '#B56A9E'], claro: '#FCE6EC', cerca: ['#96528C', '#743B72'], suelo: ['#4A2C68', '#26143F'], cesped: '#FF8FB1' },
  { motivo: 'video', relieve: 'ciudad', cielo: ['#EE6C4D', '#F9A66C', '#FFE6B0'], astro: [640, 330], nube: '#FFE3C7', bruma: 'rgba(255,214,150,.6)', lejos: '#EFA07C', luz: '#FFD9A0', medio: ['#CC7268', '#A8545B'], claro: '#FFE0BE', cerca: ['#83405A', '#5E2B48'], suelo: ['#4B2748', '#26122D'], cesped: '#FFB347' },
  { motivo: 'campanas', relieve: 'ciudad', cielo: ['#2D8FE8', '#8CCBF7', '#FFF1CF'], astro: [1060, 200], nube: '#FFFFFF', bruma: 'rgba(255,241,207,.6)', lejos: '#93C3E8', luz: '#CDE6F8', medio: ['#5F9AD2', '#447DB6'], claro: '#EAF5FE', cerca: ['#2F659F', '#214B7E'], suelo: ['#1A4478', '#0A2140'], cesped: '#FFC145' },
  { motivo: 'web', relieve: 'montanas', cielo: ['#4560DB', '#8FA9F5', '#DDEBFF'], astro: [300, 140], nube: '#F3F6FF', bruma: 'rgba(221,235,255,.6)', lejos: '#97ACEF', luz: '#D6E0FD', medio: ['#6C84DD', '#5067C2'], claro: '#E9EFFF', cerca: ['#3B4FA6', '#2A3A82'], suelo: ['#26357C', '#111B48'], cesped: '#5CC8FF' },
  { motivo: 'seo', relieve: 'montanas', cielo: ['#35AE9C', '#9ADFC2', '#F3FBDF'], astro: [900, 160], nube: '#F6FFF4', bruma: 'rgba(243,251,223,.6)', lejos: '#92D2BC', luz: '#DDF4E2', medio: ['#62B49A', '#46977F'], claro: '#E8F8EC', cerca: ['#2F7F6E', '#1F6054'], suelo: ['#17504E', '#0A2C30'], cesped: '#8CE05A' },
  { motivo: 'embudo', relieve: 'colinas', cielo: ['#6A47CC', '#B98AE6', '#FFD9EA'], astro: [240, 210], nube: '#F4E6FF', bruma: 'rgba(255,217,234,.55)', lejos: '#AE8BE2', luz: '#C9A6EC', medio: ['#8A67CE', '#6C4BB2'], claro: '#EFE2FC', cerca: ['#553A98', '#3D2777'], suelo: ['#38246F', '#1A0F3D'], cesped: '#E07BFF' },
  { motivo: 'email', relieve: 'montanas', cielo: ['#58C4EC', '#BDEBFA', '#FFFFFF'], astro: [700, 130], nube: '#FFFFFF', bruma: 'rgba(255,255,255,.7)', lejos: '#B4DDEE', luz: '#FFFFFF', medio: ['#86C6DF', '#67AECB'], claro: '#FFFFFF', cerca: ['#4596B8', '#307B9C'], suelo: ['#1D5479', '#0B2C47'], cesped: '#6FE3F2' },
  { motivo: 'ia', relieve: 'ciudad', noche: true, cielo: ['#050B24', '#0E2456', '#235C97'], astro: [980, 150], nube: 'rgba(120,170,230,.22)', bruma: 'rgba(30,120,170,.35)', lejos: '#153668', luz: '#3E8FC4', medio: ['#1F5C94', '#184878'], claro: '#58D9EE', cerca: ['#0C2A52', '#071B38'], suelo: ['#1B3F72', '#0A1B3A'], cesped: '#19D6DA' },
  { motivo: 'tareas', relieve: 'ciudad', noche: true, cielo: ['#171038', '#5B2A66', '#E77B4B'], astro: [330, 170], nube: 'rgba(255,170,140,.28)', bruma: 'rgba(231,123,75,.35)', lejos: '#52305F', luz: '#F5A25A', medio: ['#7C4268', '#633256'], claro: '#F2B27A', cerca: ['#331D47', '#221233'], suelo: ['#33285F', '#150F30'], cesped: '#FFC145' },
];
