// FirmaDev: firma oculta de jafloresmtz.
function mostrarFirmaDev() {
  if (document.getElementById('firmadev')) return;
  const VERDE = '#19E08A', ORO = '#E8B64C', TEXTO = '#E6EBF0', TENUE = '#97A2AF';
  const lineas = [
    { t: 'whoami', c: TEXTO, prompt: true },
    { t: 'jafloresmtz', c: VERDE },
    { t: 'cat autor.txt', c: TEXTO, prompt: true },
    { t: 'Desarrollado por', c: TENUE },
    { t: 'José Antonio Flores Martínez', c: ORO, grande: true },
    { t: '"Soluciones que te facilitan las cosas y resuelven problemas."', c: TEXTO },
    { t: `© ${new Date().getFullYear()} · Planeación Inteligente v2.9.1`, c: TENUE },
  ];
  const mono = "'JetBrains Mono',Consolas,monospace";
  const velo = document.createElement('div');
  velo.id = 'firmadev';
  velo.setAttribute('role', 'dialog');
  velo.setAttribute('aria-label', 'Firma del desarrollador');
  velo.style.cssText = 'position:fixed;inset:0;z-index:2147483647;display:grid;place-items:center;padding:20px;background:rgba(5,7,10,.84);';
  velo.innerHTML = `
    <style>@keyframes parpadeo{50%{opacity:0}} #firmadev .cur{animation:parpadeo 1.06s steps(1) infinite;color:${VERDE}}</style>
    <div style="width:min(480px,94vw);background:#0A0D12;border:1.5px solid rgba(232,182,76,.85);border-radius:14px;overflow:hidden;box-shadow:0 0 30px rgba(25,224,138,.18);font-family:${mono};">
      <div style="display:flex;gap:6px;align-items:center;padding:10px 14px;background:#10141B;">
        <span style="width:10px;height:10px;border-radius:50%;background:#E5705F"></span>
        <span style="width:10px;height:10px;border-radius:50%;background:${ORO}"></span>
        <span style="width:10px;height:10px;border-radius:50%;background:${VERDE}"></span>
        <span style="margin-left:8px;flex:1;font-size:12px;color:${TENUE}">jafloresmtz@firmadev: ~</span>
        <span style="display:grid;place-items:center;width:24px;height:24px;border-radius:26%;background:#0A0D12;border:1px solid ${ORO};color:${VERDE};font:700 9px ${mono};text-shadow:0 0 6px rgba(25,224,138,.6)">JA</span>
      </div>
      <div class="cuerpo" style="padding:18px;display:flex;flex-direction:column;gap:6px;min-height:230px;"></div>
    </div>`;
  const cuerpo = velo.querySelector('.cuerpo');
  const cursor = () => { const s = document.createElement('span'); s.className = 'cur'; s.textContent = '█'; return s; };
  const nuevaFila = (l) => {
    const fila = document.createElement('div');
    fila.style.cssText = `font:${l.grande ? '700 19px/25px' : '400 14px/19px'} ${mono};white-space:pre-wrap;word-break:break-word;`;
    if (l.prompt) { const p = document.createElement('span'); p.style.color = VERDE; p.textContent = '$ '; fila.appendChild(p); }
    const txt = document.createElement('span'); txt.style.color = l.c; fila.appendChild(txt);
    cuerpo.appendChild(fila);
    return { fila, txt };
  };
  let reloj = 0, cerrado = false;
  const esperar = (ms) => new Promise((ok) => { reloj = setTimeout(ok, ms); });
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  (async () => {
    if (!quieto) await esperar(350);
    for (const l of lineas) {
      if (cerrado) return;
      if (l.prompt && !quieto) await esperar(260);
      const { fila, txt } = nuevaFila(l);
      const cur = cursor(); fila.appendChild(cur);
      const paso = l.prompt ? 55 : l.grande ? 45 : 14;
      for (let i = 1; i <= l.t.length && !quieto; i++) {
        if (cerrado) return;
        txt.textContent = l.t.slice(0, i);
        await esperar(paso);
      }
      txt.textContent = l.t; cur.remove();
      if (!quieto) await esperar(l.grande ? 420 : 160);
    }
    if (cerrado) return;
    nuevaFila({ t: '', c: VERDE, prompt: true }).fila.appendChild(cursor());
    const ayuda = document.createElement('div');
    ayuda.style.cssText = `margin-top:4px;font:400 11px ${mono};color:#59626E;`;
    ayuda.textContent = 'Esc o clic para cerrar';
    cuerpo.appendChild(ayuda);
  })();
  const cerrar = () => { cerrado = true; clearTimeout(reloj); velo.remove(); document.removeEventListener('keydown', alTeclear, true); };
  const alTeclear = (e) => { if (e.key === 'Escape') cerrar(); };
  velo.addEventListener('click', cerrar);
  document.addEventListener('keydown', alTeclear, true);
  document.body.appendChild(velo);
}
export { mostrarFirmaDev };
