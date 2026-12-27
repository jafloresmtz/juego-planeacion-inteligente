# Diseño de los 10 niveles. Uso: python herramientas/niveles.py
# Cada nivel se escribe como una partitura: una lista de retos con descansos entre ellos.
# "u" es la altura en casillas sobre el terreno actual, que puede subir y bajar a lo largo del nivel.
import json
from pathlib import Path

SALIDA = Path(__file__).resolve().parent.parent / 'paquete' / 'niveles'
LISTAS = ['suelos', 'plataformas', 'moviles', 'fragiles', 'falsos', 'pinchos', 'retractiles', 'sierras',
          'aplastadores', 'trampolines', 'controles', 'monedas', 'curas', 'escudos', 'armas', 'recargas', 'enemigos']


class Nivel:
    def __init__(self):
        self.d = {k: [] for k in LISTAS}
        self.x, self.y = 0, 11

    # --- Piezas sueltas ---
    def tierra(self, ancho, u=0):
        """Terreno que avanza; devuelve la x donde empieza."""
        x = self.x
        self.d['suelos'].append([x, self.y - u, ancho])
        self.x += ancho
        return x

    def leads(self, x, u, n=3, paso=1, arco=0):
        """Fila de leads; con arco forma un puente que marca el salto."""
        for i in range(n):
            k = i / (n - 1) if n > 1 else 0.5
            self.d['monedas'].append([round(x + i * paso, 2), round(self.y - u - arco * 4 * k * (1 - k), 2)])

    def plat(self, x, u, ancho): self.d['plataformas'].append([x, self.y - u, ancho])
    def malo(self, tipo, a, b, u=0, vida=1): self.d['enemigos'].append({'tipo': tipo, 'x': a, 'hasta': b, 'y': self.y - u, **({'vida': vida} if vida > 1 else {})})
    def spam(self, a, b, u=0): self.malo('saltarin', a, b, u)
    def error(self, a, b, u=0): self.malo('caminante', a, b, u)
    def pon(self, lista, x, u): self.d[lista].append([x, self.y - u])

    # --- Terreno ---
    def descanso(self, ancho=10, premio=None):
        x = self.tierra(ancho)
        self.pon('controles', x + 1.5, 0)
        self.leads(x + 4, 1, 3)
        if premio: self.pon(premio, x + ancho - 1.7, 1)

    def sube(self, u=2): self.y -= u
    def baja(self, u=2): self.y += u

    def lomas(self, alturas, ancho=5):
        for i, u in enumerate(alturas):
            x = self.tierra(ancho, u)
            self.leads(x + 1.4, u + 1, 2 if i % 2 else 3, 0.9)

    # --- Saltos ---
    def hueco(self, g=3, u=0):
        self.tierra(4)
        self.leads(self.x + 0.1, 1.4, 3, (g - 1) / 2, 1)
        self.x += g
        self.sube(u)
        self.tierra(5)

    def zanjas(self, n=2, g=3):
        """Huecos de práctica: tienen fondo a una casilla, así que fallar no cuesta vidas."""
        for _ in range(n):
            self.tierra(4); x = self.tierra(g, -1)
            self.leads(x + 0.1, 1.4, 3, (g - 1) / 2, 1)
        self.tierra(4)

    def islas(self, alturas, g=3, w=3, enemigo=None):
        self.tierra(4)
        for i, u in enumerate(alturas):
            self.x += g
            x = self.tierra(w, u)
            self.leads(x + 0.6, u + 1, 2, w - 2 or 1)
            if enemigo == i: self.spam(x + 0.7, x + w - 0.7, u)
        self.x += g
        self.tierra(5)

    def torre(self, u=6):
        """Subir en zigzag por plataformas hasta una azotea y bajar por escalones."""
        x = self.tierra(12)
        self.plat(x + 4, 2.4, 3); self.leads(x + 4.6, 3.4, 2)
        self.plat(x + 8.2, 4.4, 3); self.leads(x + 8.8, 5.4, 2)
        x = self.tierra(7, u); self.leads(x + 1.5, u + 1, 4)
        self.tierra(4, u - 3); self.tierra(4)

    def dos_caminos(self, premio='curas'):
        """Por arriba: saltos finos y más premios. Por abajo: enemigos y pinchos."""
        x = self.tierra(30)
        for dx, u, w in ((5, 2.5, 3), (10, 4.4, 4), (16, 4.4, 3), (21, 4.4, 4)):
            self.plat(x + dx, u, w); self.leads(x + dx + 0.5, u + 1, w - 1)
        self.pon(premio, x + 23.8, 5.4)
        self.error(x + 9, x + 12); self.d['pinchos'].append([x + 15.5, self.y, 2]); self.spam(x + 20, x + 24)

    def azotea_secreta(self, premio='curas'):
        """Un trampolín lleva a un altillo escondido con muchos leads."""
        x = self.tierra(18)
        self.pon('trampolines', x + 3, 0)
        self.plat(x + 5, 5.2, 9)
        self.leads(x + 6, 6.2, 6); self.pon(premio, x + 12.6, 6.2)
        self.leads(x + 6, 1, 2); self.error(x + 9, x + 14)

    # --- Pinchos ---
    def pinchos(self, *anchos):
        x = self.tierra(6 + 7 * len(anchos))
        for i, a in enumerate(anchos):
            px = x + 5 + i * 7
            self.d['pinchos'].append([px, self.y, a]); self.leads(px + a / 2 - 0.9, 1.8, 3, 0.6, 0.8)

    def ocultos(self, *anchos):
        x = self.tierra(6 + 7 * len(anchos))
        for i, a in enumerate(anchos):
            px = x + 5 + i * 7
            self.d['retractiles'].append([px, self.y, a]); self.leads(px + a / 2 - 0.4, 2.6, 1)

    # --- Enemigos ---
    def calle(self, *tipos):
        x = self.tierra(6 + 7 * len(tipos))
        for i, t in enumerate(tipos):
            a = x + 5 + i * 7
            self.malo('saltarin' if t == 's' else 'caminante', a, a + 3.5); self.leads(a + 0.4, 2.5, 3)

    def guardia(self, tipos):
        """Fila de enemigos para el láser: s salta, c camina, v vuela; en mayúscula, blindado (3 disparos). También se pasan sin balas."""
        x = self.tierra(6 + 6 * len(tipos))
        for i, t in enumerate(tipos):
            a = x + 5 + i * 6
            self.malo({'s': 'saltarin', 'c': 'caminante', 'v': 'volador'}[t.lower()], a, a + 3, vida=3 if t.isupper() else 1); self.leads(a + 0.6, 3, 2)

    def caza(self, refugio='centro'):
        """Un robot cazador vigila una explanada. Cada refugio cambia la forma de esquivarlo."""
        x = self.tierra(30)
        self.malo('cazador', x + 3, x + 27, vida=5)
        if refugio == 'centro': self.plat(x + 13.3, 3, 3.4); self.leads(x + 14.1, 4, 3, 0.9)
        elif refugio == 'doble':
            for dx in (9, 18.4): self.plat(x + dx, 3, 2.6); self.leads(x + dx + 0.5, 4, 2, 0.8)
        else:  # trampolín hasta un altillo largo, para disparar al bajar
            self.pon('trampolines', x + 9.5, 0); self.plat(x + 11.5, 5.2, 6); self.leads(x + 12.2, 6.2, 5)
        self.leads(x + 6, 1, 2); self.leads(x + 23, 1, 2)

    def terrazas(self, tipos):
        """Escalinata que sube y baja con un enemigo en cada piso: se les dispara al llegar a su altura."""
        self.tierra(4)
        pisos = [2 * min(i + 1, len(tipos) - i) for i in range(len(tipos))]
        for t, u in zip(tipos, pisos):
            x = self.tierra(8, u); self.leads(x + 2, u + 1, 2)
            self.malo({'s': 'saltarin', 'c': 'caminante', 'v': 'volador'}[t.lower()], x + 3.5, x + 6.8, u, 3 if t.isupper() else 1)
        self.tierra(5)

    def foso(self, n=3):
        """Foso con una sierra en el fondo: se cruza por plataformas. Si caes, puedes volver a subir."""
        self.tierra(5)
        ancho = n * 4 + 1; x = self.tierra(ancho, -2)
        self.d['sierras'].append({'x': x + ancho / 2, 'y': self.y + 1.45, 'dx': ancho / 2 - 2.2, 'periodo': 5})
        for i in range(n): self.plat(x + 1.2 + i * 4, 0.6 + (i % 2), 2.4); self.leads(x + 1.8 + i * 4, 1.6 + (i % 2), 2, 0.8)
        self.tierra(5)

    def patio(self):
        """Enemigos en dos escalones."""
        x = self.tierra(6); self.leads(x + 3, 1, 2)
        x = self.tierra(8, 2); self.error(x + 2, x + 6, 2); self.leads(x + 2.5, 4, 3)
        x = self.tierra(8); self.spam(x + 3, x + 6)

    # --- Mecanismos ---
    def rebote(self, u=5):
        x = self.tierra(6)
        self.pon('trampolines', x + 3, 0); self.leads(x + 3.1, 3, 3, 0); self.d['monedas'][-2][1] -= 1; self.d['monedas'][-1][1] -= 2
        x = self.tierra(9, u); self.leads(x + 2, u + 1, 4)
        self.tierra(4, u - 3); self.tierra(4)

    def rebotes(self):
        """Dos trampolines sobre islas, encima del vacío."""
        self.tierra(5)
        for _ in range(2):
            self.x += 3
            x = self.tierra(3); self.pon('trampolines', x + 1, 0); self.leads(x + 1.1, 4, 1); self.leads(x + 1.1, 5, 1)
        self.x += 4
        self.tierra(5, 2); self.tierra(4)

    def movil(self, u=0):
        self.tierra(5)
        self.d['moviles'].append({'x': self.x + 0.5, 'y': self.y, 'ancho': 2.4, 'dx': 4.6, 'dy': 0, 'periodo': 6})
        self.leads(self.x + 1.5, 1.6, 3, 2); self.x += 8
        self.sube(u); self.tierra(5)

    def relevo(self):
        """Dos plataformas móviles seguidas con una isla en medio."""
        self.tierra(5)
        for i in range(2):
            self.d['moviles'].append({'x': self.x + 0.5, 'y': self.y, 'ancho': 2.4, 'dx': 3.6, 'dy': 0, 'periodo': 5})
            self.leads(self.x + 2, 1.6, 2, 2); self.x += 7
            self.tierra(5 if i else 3)

    def ascensor(self, u=4):
        self.tierra(5)
        self.d['moviles'].append({'x': self.x + 0.4, 'y': self.y, 'ancho': 2.4, 'dx': 0, 'dy': -u, 'periodo': 6})
        self.leads(self.x + 1.2, 2, 3, 0)
        self.d['monedas'][-2][1] -= 1.3; self.d['monedas'][-1][1] -= 2.6
        self.x += 3.2
        x = self.tierra(8, u); self.leads(x + 2, u + 1, 3); self.error(x + 3, x + 6, u)
        self.tierra(4, u - 2); self.tierra(4)

    def puente(self, alturas=(1, 2, 1), sierra=False):
        """Losas que se desploman sobre el vacío."""
        self.tierra(5)
        for u in alturas:
            self.d['fragiles'].append([self.x + 1.5, self.y - u, 2]); self.leads(self.x + 2.1, u + 1.1, 1); self.x += 3.5
        if sierra: self.d['sierras'].append({'x': self.x - 1.75, 'y': self.y + 0.6, 'dx': 3, 'periodo': 4})
        self.x += 1.5
        self.tierra(5)

    def falso(self, dos=False):
        """Suelo agrietado con un lead como cebo."""
        self.tierra(6)
        for _ in range(2 if dos else 1):
            self.d['falsos'].append([self.x, self.y, 3]); self.leads(self.x + 1.1, 1, 1); self.leads(self.x + 1.1, 2.8, 1)
            self.x += 3; self.tierra(5)

    def sierras(self, n=1, dx=1.7):
        x = self.tierra(6 + 9 * n)
        for i in range(n):
            c = x + 7 + i * 9
            self.d['sierras'].append({'x': c, 'y': self.y - 0.55, 'dx': dx, 'periodo': 3 + i * 0.5}); self.leads(c - 1, 3, 3)

    def sierra_larga(self):
        """La sierra barre todo el suelo: se cruza por las plataformas."""
        x = self.tierra(20)
        self.d['sierras'].append({'x': x + 10, 'y': self.y - 0.55, 'dx': 4.8, 'periodo': 5})
        for dx in (4.5, 9, 13.5): self.plat(x + dx, 2.4, 2.4); self.leads(x + dx + 0.8, 3.4, 1)

    def prensas(self, n=1):
        x = self.tierra(6 + 7 * n)
        for i in range(n):
            self.d['aplastadores'].append({'x': x + 5 + i * 7, 'y': self.y - 5, 'suelo': self.y}); self.leads(x + 5.6 + i * 7, 1, 1)
        self.leads(x + 6 * n + 4, 1, 2)

    def cinta(self):
        """Fábrica: prensa, sierra y pinchos ocultos en un solo pasillo."""
        x = self.tierra(28)
        self.d['aplastadores'].append({'x': x + 5, 'y': self.y - 5, 'suelo': self.y})
        self.d['sierras'].append({'x': x + 14, 'y': self.y - 0.55, 'dx': 1.7, 'periodo': 3})
        self.d['retractiles'].append([x + 21, self.y, 2])
        self.leads(x + 9, 1, 2); self.leads(x + 13, 3, 3); self.leads(x + 24, 1, 3)

    def final(self):
        x = self.tierra(16)
        self.leads(x + 2, 1, 4)
        d = {k: list(v) for k, v in self.d.items()}
        # Terrenos vecinos a la misma altura se unen, para que se dibujen sin costuras
        unidos = []
        for s in d['suelos']:
            if unidos and unidos[-1][1] == s[1] and abs(unidos[-1][0] + unidos[-1][2] - s[0]) < 1e-6: unidos[-1][2] += s[2]
            else: unidos.append(list(s))
        d['suelos'] = unidos
        limpio = json.loads(json.dumps(d), parse_float=lambda v: round(float(v), 2))
        return {'ancho': round(self.x, 2), 'alto': 14, 'inicio': [2, 11], 'meta': [round(x + 9, 2), self.y], **limpio}


# La dificultad sube poco a poco: pruebas/reglas.ts mide el riesgo de cada nivel y falla si no crece suave.
def n1(n):  # Moverse y saltar, casi sin riesgo
    n.lomas([1, 2, 1, 0]); n.zanjas(2); n.descanso()
    n.lomas([1, 2, 3, 2]); n.lomas([0]); n.hueco(2); n.descanso()
    n.azotea_secreta(); n.sube(); n.lomas([0, 1]); n.baja(); n.descanso(premio='curas')
    n.torre(); n.zanjas(2); n.descanso()
    n.sube(); n.lomas([1, 2, 1]); n.baja(); n.hueco(2); n.descanso()
    n.calle('c'); n.lomas([1, 3, 2]); n.lomas([0])

def n2(n):  # Primeros huecos, cortos y separados
    n.zanjas(3); n.lomas([1]); n.hueco(2); n.descanso()
    n.lomas([1, 2, 1]); n.hueco(2); n.zanjas(2); n.descanso(premio='curas')
    n.azotea_secreta(); n.islas([1], g=2, w=7); n.descanso()
    n.torre(); n.lomas([1, 2, 0]); n.descanso(premio='curas')
    n.sube(); n.lomas([0, 1, 2, 1]); n.baja(); n.zanjas(2); n.descanso()
    n.calle('c'); n.lomas([1, 2]); n.hueco(3)

def n3(n):  # Pinchos y primeros enemigos
    n.pinchos(1, 1); n.lomas([1, 2]); n.descanso()
    n.calle('c'); n.hueco(2); n.lomas([1]); n.descanso()
    n.sube(); n.ocultos(2); n.baja(); n.dos_caminos(); n.descanso(premio='curas')
    n.torre(); n.pinchos(2); n.lomas([1, 2, 1]); n.descanso()
    n.zanjas(2); n.patio(); n.descanso(premio='curas')
    n.lomas([1, 2, 3, 1]); n.hueco(3)

def n4(n):  # Trampolines
    n.rebote(); n.calle('s'); n.descanso()
    n.patio(); n.lomas([1, 2, 1]); n.descanso()
    n.sube(); n.calle('c', 's'); n.baja(); n.azotea_secreta(); n.descanso(premio='curas')
    n.rebote(6); n.pinchos(2); n.hueco(2); n.descanso()
    n.rebotes(); n.lomas([1, 2]); n.descanso(premio='escudos')
    n.patio(); n.calle('s'); n.rebote()

def n5(n):  # Plataformas móviles
    n.movil(); n.calle('c'); n.descanso()
    n.lomas([1, 2, 1]); n.hueco(3); n.pinchos(2); n.descanso()
    n.dos_caminos(); n.movil(2); n.baja(); n.descanso(premio='curas')
    n.torre(); n.ocultos(2); n.lomas([1, 2]); n.descanso()
    n.sube(); n.hueco(2); n.baja(); n.rebote(); n.descanso(premio='curas')
    n.lomas([1, 2, 1]); n.movil(); n.calle('s')

# Del 6 al 10, cada nivel tiene un momento propio que no aparece en los demás del mismo modo.
def n6(n):  # Primer láser. Momento propio: la escalinata de tiro
    n.guardia('cs'); n.puente(); n.lomas([1, 2]); n.descanso()
    n.terrazas('cvC'); n.hueco(3); n.descanso()
    n.sube(); n.movil(); n.baja(); n.azotea_secreta(); n.descanso(premio='recargas')
    n.islas([1, 2, 1], enemigo=1); n.patio(); n.descanso(premio='curas')
    n.puente((1, 2, 3)); n.sube(2); n.guardia('Sv'); n.baja(2); n.descanso(premio='curas')
    n.lomas([1, 3, 1]); n.ocultos(2); n.hueco(2)

def n7(n):  # Sierras y suelo falso. Momento propio: los fosos con sierra
    n.sierras(); n.guardia('vs'); n.falso(); n.descanso()
    n.foso(3); n.lomas([1, 2]); n.guardia('C'); n.descanso()
    n.dos_caminos('escudos'); n.falso(dos=True); n.descanso(premio='recargas')
    n.sube(); n.sierra_larga(); n.baja(); n.terrazas('vSv'); n.descanso(premio='curas')
    n.rebote(); n.foso(4); n.descanso(premio='curas')
    n.guardia('V'); n.sierras(); n.movil(); n.hueco(3)

def n8(n):  # Ascensores y prensas. Momento propio: tres persecuciones, cada una con otro refugio
    n.guardia('sv'); n.ascensor(); n.prensas(); n.descanso()
    n.caza(); n.hueco(3); n.descanso()
    n.ascensor(5); n.azotea_secreta('escudos'); n.descanso(premio='recargas')
    n.prensas(); n.caza('doble'); n.descanso(premio='curas')
    n.islas([1, 0], enemigo=1); n.falso(); n.guardia('Cv'); n.descanso(premio='curas')
    n.caza('trampolin'); n.puente()

def n9(n):  # Trampas combinadas. Momento propio: la travesía sobre el vacío
    n.guardia('vv'); n.puente(sierra=True); n.lomas([1, 2]); n.descanso()
    n.cinta(); n.terrazas('sCv'); n.descanso()
    n.relevo(); n.rebotes(); n.movil(); n.descanso(premio='recargas')
    n.torre(); n.foso(3); n.descanso(premio='curas')
    n.caza('doble'); n.prensas(); n.descanso(premio='curas')
    n.falso(); n.guardia('vSv'); n.ocultos(2); n.lomas([1, 2])

def n10(n):  # Reto final: un poco de todo. Momento propio: el último cazador, junto a la meta
    n.guardia('sVc'); n.cinta(); n.descanso()
    n.puente(sierra=True); n.terrazas('vSCv'); n.descanso()
    n.ascensor(5); n.prensas(); n.foso(4); n.descanso(premio='recargas')
    n.guardia('vCv'); n.rebotes(); n.descanso(premio='curas')
    n.dos_caminos('escudos'); n.falso(); n.caza('trampolin'); n.descanso(premio='curas')
    n.sube(); n.ocultos(2, 2); n.baja(); n.puente((1, 2, 3, 2)); n.sierras(); n.caza()


if __name__ == '__main__':
    SALIDA.mkdir(parents=True, exist_ok=True)
    for i, partitura in enumerate((n1, n2, n3, n4, n5, n6, n7, n8, n9, n10), 1):
        n = Nivel()
        n.leads(n.tierra(11) + 5, 1, 4)
        if i >= 6: n.pon('armas', 9.6, 1)  # el láser espera al entrar
        partitura(n)
        d = n.final()
        (SALIDA / f'nivel{i:02}.json').write_text(json.dumps(d, separators=(',', ':')), encoding='utf-8')
        print(f"nivel {i:2}: {d['ancho']:.0f} casillas, {len(d['controles'])} banderas, {len(d['monedas'])} leads, suelo más alto en la fila {min(s[1] for s in d['suelos'])}, termina en {d['meta'][1]}")
