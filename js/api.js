// ── API Layer ─────────────────────────────────────────────
// Comunicación con Google Apps Script

const API = (() => {
  const LS_KEY = 'ma_script_url';

  function getUrl() {
    return localStorage.getItem(LS_KEY) || '';
  }
  function setUrl(url) {
    localStorage.setItem(LS_KEY, url);
  }

  async function get(params) {
    const url = getUrl();
    if (!url) throw new Error('No hay URL configurada');
    const qs = new URLSearchParams(params).toString();
    const res = await fetch(`${url}?${qs}`);
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
  }

  async function post(body) {
    const url = getUrl();
    if (!url) throw new Error('No hay URL configurada');
    const res = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (data.error) throw new Error(data.error);
    return data;
  }

  return {
    getUrl, setUrl,
    init:        ()           => get({ accion: 'init' }),
    leer:        (hoja)       => get({ accion: 'leer', hoja }),
    stats:       ()           => get({ accion: 'stats' }),
    insertar:    (hoja, fila) => post({ accion: 'insertar', hoja, fila }),
    actualizar:  (hoja, id, datos) => post({ accion: 'actualizar', hoja, id, datos }),
    eliminar:    (hoja, id)   => post({ accion: 'eliminar', hoja, id }),
    devolucion:  (body)       => post({ accion: 'devolucion', ...body }),
  };
})();
