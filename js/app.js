// ══════════════════════════════════════════════════════════
//  MILEAN & ARISEN — App Principal
// ══════════════════════════════════════════════════════════

// ── Estado global ─────────────────────────────────────────
const STATE = {
  inventario:   [],
  ventas:       [],
  gastos:       [],
  compras:      [],
  stats:        null,
  periodoGanancias: 'mes',
  periodoGastos: 'mes',
  ventaEnDevolucion: null,
  chartGanancias: null,
  chartDestinos:  null,
  chartGastos:    null,
  chartProveedores: null,
  chartTimeline: null,
};

// ── Utilidades ────────────────────────────────────────────
const $ = id => document.getElementById(id);
const uid = () => 'ID-' + Date.now() + '-' + Math.floor(Math.random()*9999);
const fmtMoney = n => 'S/. ' + Number(n||0).toFixed(2);
const today = () => new Date().toISOString().slice(0,10);

function toast(msg, type='ok') {
  let wrap = $('toast');
  if (!wrap) { wrap = document.createElement('div'); wrap.id='toast'; document.body.appendChild(wrap); }
  const el = document.createElement('div');
  el.className = `toast-item ${type}`;
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function openModal(id)  { $(id).classList.add('open'); }
function closeModal(id) { $(id).classList.remove('open'); }

// ── Inicialización ────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  poblarSelectProvincias('cProvincia');
  poblarSelectProvincias('vProvincia');
  initSidebar();
  initConfig();
  initModals();
  initSections();
  initCompra();
  initVenta();
  initGasto();
  initDevolucion();
  initPeriodos();

  // Set today on date inputs
  ['cFecha','vFecha','gFecha'].forEach(id => { const el=$(id); if(el) el.value=today(); });

  if (API.getUrl()) {
    await loadAll();
    updateConnectionStatus(true);
  }
});

// ── Sidebar nav ───────────────────────────────────────────
function initSidebar() {
  document.querySelectorAll('.nav-item[data-section]').forEach(btn => {
    btn.addEventListener('click', () => {
      const sec = btn.dataset.section;

      // toggle costos submenu
      if (sec === 'costos') {
        btn.classList.toggle('open');
        $('sub-costos').classList.toggle('open');
        return;
      }

      activateSection(sec, btn);
    });
  });

  document.querySelectorAll('.nav-sub-item[data-section]').forEach(btn => {
    btn.addEventListener('click', () => activateSection(btn.dataset.section, btn));
  });

  $('burger').addEventListener('click', () => {
    $('sidebar').classList.toggle('open');
  });
  document.addEventListener('click', e => {
    if (!$('sidebar').contains(e.target) && !$('burger').contains(e.target)) {
      $('sidebar').classList.remove('open');
    }
  });
}

function activateSection(sec, btn) {
  // hide all
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-item, .nav-sub-item').forEach(b => b.classList.remove('active'));

  // show target
  const target = $('sec-' + sec);
  if (target) target.classList.add('active');
  if (btn) btn.classList.add('active');
  $('topbarTitle').textContent = btn?.textContent?.trim() || sec;

  // lazy load charts on first visit
  if (sec === 'ganancias') renderGanancias();
  if (sec === 'gastos')    renderGastos();
  if (sec === 'timeline')  renderTimeline();
}

// ── Config modal ──────────────────────────────────────────
function initConfig() {
  $('btnConfig').addEventListener('click', () => {
    $('cfgUrl').value = API.getUrl();
    openModal('modalConfig');
  });
  $('btnGuardarConfig').addEventListener('click', async () => {
    const url = $('cfgUrl').value.trim();
    if (!url) { toast('Pega la URL del Apps Script','err'); return; }
    API.setUrl(url);
    closeModal('modalConfig');
    toast('Conectando…','info');
    try {
      await API.init();
      await loadAll();
      updateConnectionStatus(true);
      toast('Conectado a Google Sheets ✓');
    } catch(e) {
      updateConnectionStatus(false);
      toast('Error: ' + e.message, 'err');
    }
  });
}

function updateConnectionStatus(ok) {
  const dot   = document.querySelector('.status-dot');
  const label = $('connLabel');
  dot.className = 'status-dot ' + (ok ? 'ok' : 'err');
  label.textContent = ok ? 'Conectado' : 'Error de conexión';
}

// ── Cerrar modales ────────────────────────────────────────
function initModals() {
  document.querySelectorAll('[data-close]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
  });
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });
}

function initSections() {
  // search inventario
  $('searchInventario').addEventListener('input', e => {
    renderInventario(e.target.value.toLowerCase());
  });
  // search devolución
  $('searchDevolucion').addEventListener('input', e => {
    renderDevolucionList(e.target.value.toLowerCase());
  });
}

// ── Load all data ─────────────────────────────────────────
async function loadAll() {
  try {
    const [inv, ven, gas, com, stats] = await Promise.all([
      API.leer('Inventario'),
      API.leer('Ventas'),
      API.leer('Gastos'),
      API.leer('Compras'),
      API.stats(),
    ]);
    STATE.inventario = inv.data || [];
    STATE.ventas     = ven.data || [];
    STATE.gastos     = gas.data || [];
    STATE.compras    = com.data || [];
    STATE.stats      = stats;
    renderInventario();
    renderVentas();
    renderGanancias();
    renderGastos();
    renderTimeline();
  } catch(e) {
    toast('No se pudo cargar datos: ' + e.message, 'err');
  }
}

// ══════════════════════════════════════════════════════════
// INVENTARIO
// ══════════════════════════════════════════════════════════
function renderInventario(filtro='') {
  const grid = $('gridInventario');
  if (!grid) return;
  let items = STATE.inventario;
  if (filtro) items = items.filter(p => p.nombre?.toLowerCase().includes(filtro));
  if (!items.length) {
    grid.innerHTML = '<p class="empty-msg">No hay productos en inventario.</p>';
    return;
  }
  grid.innerHTML = items.map(p => {
    const stock = Number(p.stock) || 0;
    const cls   = stock <= 0 ? 'stock-out' : stock <= 5 ? 'stock-low' : 'stock-ok';
    return `
      <div class="product-card">
        <div class="product-card-name">${p.nombre}</div>
        <div class="product-card-stock ${cls}">${stock}</div>
        <div class="product-card-label">unidades en stock</div>
        <div class="product-card-cost">${fmtMoney(p.costo_unitario)} c/u</div>
      </div>`;
  }).join('');
}

// ══════════════════════════════════════════════════════════
// COMPRAS
// ══════════════════════════════════════════════════════════
function initCompra() {
  $('btnNuevaCompra').addEventListener('click', () => {
    $('productosCompra').innerHTML = '';
    $('cFecha').value = today();
    agregarFilaProductoCompra();
    openModal('modalCompra');
  });

  $('cLugarTipo').addEventListener('change', e => {
    $('cProvinciaWrap').style.display = e.target.value === 'Provincia' ? '' : 'none';
  });

  $('btnAddProducto').addEventListener('click', agregarFilaProductoCompra);

  $('btnGuardarCompra').addEventListener('click', async () => {
    const compraId = uid();
    const fecha    = $('cFecha').value;
    const tienda   = $('cTienda').value.trim();
    const vendedor = $('cVendedor').value.trim();
    const lugarTipo= $('cLugarTipo').value;
    const provincia= lugarTipo === 'Provincia' ? $('cProvincia').value : '';
    const totalPag = parseFloat($('cTotal').value) || 0;

    if (!fecha || !tienda) { toast('Completa Fecha y Tienda','err'); return; }

    // recoger productos
    const filas = $('productosCompra').querySelectorAll('.producto-row');
    const productos = [];
    for (const fila of filas) {
      const nombre   = fila.querySelector('.prod-nombre')?.value.trim();
      const costo    = parseFloat(fila.querySelector('.prod-costo')?.value) || 0;
      const cantidad = parseInt(fila.querySelector('.prod-cantidad')?.value)  || 0;
      if (!nombre || cantidad <= 0) continue;
      productos.push({ nombre, costo, cantidad });
    }
    if (!productos.length) { toast('Agrega al menos un producto','err'); return; }

    try {
      // 1. Guardar compra
      await API.insertar('Compras', {
        id: compraId, fecha, tienda, vendedor,
        lugar: lugarTipo, provincia_proveedor: provincia,
        subtotal: totalPag,
        productos_json: JSON.stringify(productos),
      });

      // 2. Actualizar / crear productos en inventario
      for (const p of productos) {
        const existing = STATE.inventario.find(i => i.nombre === p.nombre);
        if (existing) {
          const newStock = Number(existing.stock) + p.cantidad;
          await API.actualizar('Inventario', existing.id, {
            stock: newStock,
            costo_unitario: p.costo,
            fecha_actualizacion: fecha,
          });
          existing.stock = newStock;
        } else {
          const nId = uid();
          await API.insertar('Inventario', {
            id: nId, nombre: p.nombre,
            costo_unitario: p.costo,
            stock: p.cantidad,
            categoria: '',
            fecha_actualizacion: fecha,
          });
          STATE.inventario.push({ id: nId, nombre: p.nombre, costo_unitario: p.costo, stock: p.cantidad });
        }
      }

      // 3. Timeline
      await API.insertar('Timeline', {
        id: uid(), fecha, tipo: 'compra',
        descripcion: `Compra a ${tienda}`,
        monto: -totalPag, categoria: 'proveedor',
      });

      closeModal('modalCompra');
      toast('Compra registrada ✓');
      renderInventario($('searchInventario').value.toLowerCase());
    } catch(e) {
      toast('Error: ' + e.message, 'err');
    }
  });
}

function agregarFilaProductoCompra() {
  const wrap = $('productosCompra');
  const row  = document.createElement('div');
  row.className = 'producto-row';
  row.innerHTML = `
    <div class="autocomplete-wrap">
      <input class="prod-nombre" placeholder="Nombre del producto" autocomplete="off"/>
      <div class="autocomplete-list" style="display:none"></div>
    </div>
    <input class="prod-costo"    type="number" placeholder="Costo S/." min="0" step="0.01" style="width:100px"/>
    <input class="prod-cantidad" type="number" placeholder="Cant."    min="1" style="width:70px"/>
    <button type="button" title="Eliminar">✕</button>`;
  wrap.appendChild(row);

  const input  = row.querySelector('.prod-nombre');
  const acList = row.querySelector('.autocomplete-list');
  const btnDel = row.querySelector('button');

  input.addEventListener('input', () => {
    const q = input.value.toLowerCase();
    if (!q) { acList.style.display='none'; return; }
    const hits = STATE.inventario.filter(i => i.nombre.toLowerCase().includes(q)).slice(0,8);
    if (!hits.length) { acList.style.display='none'; return; }
    acList.style.display = '';
    acList.innerHTML = hits.map(i => `<div class="autocomplete-item" data-nombre="${i.nombre}">${i.nombre}</div>`).join('');
    acList.querySelectorAll('.autocomplete-item').forEach(item => {
      item.addEventListener('click', () => {
        input.value = item.dataset.nombre;
        acList.style.display = 'none';
        const prod = STATE.inventario.find(p => p.nombre === item.dataset.nombre);
        if (prod) row.querySelector('.prod-costo').value = prod.costo_unitario;
      });
    });
  });
  document.addEventListener('click', e => { if (!row.contains(e.target)) acList.style.display='none'; });
  btnDel.addEventListener('click', () => row.remove());
}

// ══════════════════════════════════════════════════════════
// VENTAS
// ══════════════════════════════════════════════════════════
function renderVentas() {
  const tbody = document.querySelector('#tablaVentas tbody');
  if (!tbody) return;
  if (!STATE.ventas.length) {
    tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--text3)">Sin ventas registradas</td></tr>';
    return;
  }
  tbody.innerHTML = STATE.ventas.slice().reverse().map(v => {
    const destLabel = v.tipo_destino === 'Shalom' ? `Shalom — ${v.provincia_destino}` : v.tipo_destino;
    const pill = `<span class="pill pill-${v.estado||'ok'}">${v.estado||'activa'}</span>`;
    const pillD = v.tipo_destino === 'Shalom' ? 'pill-shalom' : v.tipo_destino === 'Indrive' ? 'pill-indrive' : 'pill-tienda';
    return `<tr>
      <td>${v.fecha}</td>
      <td>${v.cliente}</td>
      <td><span class="pill ${pillD}">${destLabel}</span></td>
      <td>${fmtMoney(v.total)}</td>
      <td>${pill}</td>
      <td></td>
    </tr>`;
  }).join('');
}

function initVenta() {
  $('btnNuevaVenta').addEventListener('click', () => {
    $('productosVenta').innerHTML = '';
    $('vFecha').value = today();
    $('vCliente').value = '';
    document.querySelectorAll('input[name=destino]').forEach(r => r.checked=false);
    $('vProvinciaWrap').style.display = 'none';
    agregarFilaProductoVenta();
    openModal('modalVenta');
  });

  document.querySelectorAll('input[name=destino]').forEach(radio => {
    radio.addEventListener('change', () => {
      $('vProvinciaWrap').style.display = radio.value === 'Shalom' ? '' : 'none';
    });
  });

  $('btnAddProdVenta').addEventListener('click', agregarFilaProductoVenta);

  $('btnGuardarVenta').addEventListener('click', async () => {
    const fecha    = $('vFecha').value;
    const cliente  = $('vCliente').value.trim();
    const destino  = document.querySelector('input[name=destino]:checked')?.value;
    const provincia= destino === 'Shalom' ? $('vProvincia').value : '';

    if (!fecha || !cliente || !destino) { toast('Completa todos los campos','err'); return; }
    if (destino === 'Shalom' && !provincia) { toast('Selecciona la provincia','err'); return; }

    const filas = $('productosVenta').querySelectorAll('.prod-venta-row');
    const productos = [];
    let total = 0;
    for (const fila of filas) {
      const nombre   = fila.querySelector('.vprod-nombre')?.value.trim();
      const precio   = parseFloat(fila.querySelector('.vprod-precio')?.value) || 0;
      const cantidad = parseInt(fila.querySelector('.vprod-cantidad')?.value)  || 0;
      if (!nombre || cantidad <= 0) continue;
      // verificar stock
      const inv = STATE.inventario.find(i => i.nombre === nombre);
      if (!inv || Number(inv.stock) < cantidad) {
        toast(`Stock insuficiente: ${nombre}`, 'err'); return;
      }
      productos.push({ nombre, precio, cantidad });
      total += precio * cantidad;
    }
    if (!productos.length) { toast('Agrega al menos un producto','err'); return; }

    try {
      const ventaId = uid();
      await API.insertar('Ventas', {
        id: ventaId, fecha, cliente,
        tipo_destino: destino,
        destino: destino === 'Shalom' ? provincia : destino,
        provincia_destino: provincia,
        productos_json: JSON.stringify(productos),
        total, estado: 'activa',
      });

      // descontar stock
      for (const p of productos) {
        const inv = STATE.inventario.find(i => i.nombre === p.nombre);
        const newStock = Number(inv.stock) - p.cantidad;
        await API.actualizar('Inventario', inv.id, { stock: newStock });
        inv.stock = newStock;
      }

      // timeline
      await API.insertar('Timeline', {
        id: uid(), fecha, tipo: 'venta',
        descripcion: `Venta a ${cliente}`,
        monto: total, categoria: 'venta',
      });

      STATE.ventas.push({
        id: ventaId, fecha, cliente,
        tipo_destino: destino, provincia_destino: provincia,
        productos_json: JSON.stringify(productos),
        total, estado: 'activa',
      });

      closeModal('modalVenta');
      toast('Venta registrada ✓');
      renderVentas();
      renderInventario($('searchInventario').value.toLowerCase());
    } catch(e) {
      toast('Error: ' + e.message, 'err');
    }
  });
}

function agregarFilaProductoVenta() {
  const wrap = $('productosVenta');
  const row  = document.createElement('div');
  row.className = 'producto-row prod-venta-row';
  row.innerHTML = `
    <div class="autocomplete-wrap">
      <input class="vprod-nombre" placeholder="Producto (autocompletado)" autocomplete="off"/>
      <div class="autocomplete-list" style="display:none"></div>
    </div>
    <input class="vprod-precio"   type="number" placeholder="Precio S/." min="0" step="0.01" style="width:110px"/>
    <input class="vprod-cantidad" type="number" placeholder="Cant." min="1" style="width:70px"/>
    <button type="button" title="Eliminar">✕</button>`;
  wrap.appendChild(row);

  const input  = row.querySelector('.vprod-nombre');
  const acList = row.querySelector('.autocomplete-list');
  const btnDel = row.querySelector('button');

  input.addEventListener('input', () => {
    const q = input.value.toLowerCase();
    if (!q) { acList.style.display='none'; return; }
    const hits = STATE.inventario
      .filter(i => i.nombre.toLowerCase().includes(q) && Number(i.stock) > 0)
      .slice(0,8);
    if (!hits.length) { acList.style.display='none'; return; }
    acList.style.display='';
    acList.innerHTML = hits.map(i =>
      `<div class="autocomplete-item" data-nombre="${i.nombre}" data-stock="${i.stock}">
        ${i.nombre} <small style="color:var(--text3)">(${i.stock} en stock)</small>
      </div>`
    ).join('');
    acList.querySelectorAll('.autocomplete-item').forEach(item => {
      item.addEventListener('click', () => {
        input.value = item.dataset.nombre;
        acList.style.display='none';
        recalcTotal();
      });
    });
  });

  row.querySelector('.vprod-precio').addEventListener('input', recalcTotal);
  row.querySelector('.vprod-cantidad').addEventListener('input', recalcTotal);
  document.addEventListener('click', e => { if (!row.contains(e.target)) acList.style.display='none'; });
  btnDel.addEventListener('click', () => { row.remove(); recalcTotal(); });
}

function recalcTotal() {
  let total = 0;
  document.querySelectorAll('.prod-venta-row').forEach(fila => {
    const precio   = parseFloat(fila.querySelector('.vprod-precio')?.value) || 0;
    const cantidad = parseInt(fila.querySelector('.vprod-cantidad')?.value)  || 0;
    total += precio * cantidad;
  });
  $('ventaTotalDisplay').textContent = fmtMoney(total);
}

// ══════════════════════════════════════════════════════════
// DEVOLUCIÓN
// ══════════════════════════════════════════════════════════
function initDevolucion() {
  $('btnConfirmarDev').addEventListener('click', async () => {
    const v = STATE.ventaEnDevolucion;
    if (!v) return;
    const motivo = $('devMotivo').value.trim();
    try {
      await API.devolucion({ venta_id: v.id, motivo });
      // update local state
      const local = STATE.ventas.find(x => x.id === v.id);
      if (local) local.estado = 'devuelta';
      const prods = JSON.parse(v.productos_json || '[]');
      prods.forEach(p => {
        const inv = STATE.inventario.find(i => i.nombre === p.nombre);
        if (inv) inv.stock = Number(inv.stock) + Number(p.cantidad);
      });
      closeModal('modalDevConfirm');
      toast('Devolución procesada ✓');
      renderVentas();
      renderInventario($('searchInventario').value.toLowerCase());
      renderDevolucionList($('searchDevolucion').value.toLowerCase());
    } catch(e) {
      toast('Error: ' + e.message, 'err');
    }
  });
}

function renderDevolucionList(filtro='') {
  const wrap = $('listaDevolucion');
  if (!wrap) return;
  let ventas = STATE.ventas.filter(v => v.estado !== 'devuelta');
  if (filtro) {
    ventas = ventas.filter(v =>
      v.cliente?.toLowerCase().includes(filtro) ||
      v.tipo_destino?.toLowerCase().includes(filtro) ||
      v.provincia_destino?.toLowerCase().includes(filtro) ||
      v.productos_json?.toLowerCase().includes(filtro)
    );
  }
  if (!ventas.length) {
    wrap.innerHTML = '<p class="empty-msg">No se encontraron ventas activas.</p>';
    return;
  }
  wrap.innerHTML = ventas.map(v => {
    const prods = (() => { try { return JSON.parse(v.productos_json||'[]'); } catch{ return []; } })();
    const prodStr = prods.map(p => `${p.nombre} x${p.cantidad}`).join(', ');
    return `
      <div class="dev-card">
        <div class="dev-card-info">
          <div class="dev-card-name">${v.cliente}</div>
          <div class="dev-card-meta">${v.fecha} · ${v.tipo_destino}${v.provincia_destino ? ' — '+v.provincia_destino : ''} · ${fmtMoney(v.total)}</div>
          <div class="dev-card-meta" style="margin-top:.25rem;color:var(--text2)">${prodStr}</div>
        </div>
        <button class="btn-danger btn-sm" data-id="${v.id}">Devolver</button>
      </div>`;
  }).join('');
  wrap.querySelectorAll('[data-id]').forEach(btn => {
    btn.addEventListener('click', () => {
      const v = STATE.ventas.find(x => x.id === btn.dataset.id);
      if (!v) return;
      STATE.ventaEnDevolucion = v;
      const prods = (() => { try { return JSON.parse(v.productos_json||'[]'); } catch{ return []; } })();
      $('devConfirmInfo').innerHTML = `
        <strong>${v.cliente}</strong> — ${v.fecha}<br>
        Destino: ${v.tipo_destino}${v.provincia_destino ? ' ('+v.provincia_destino+')' : ''}<br>
        Productos: ${prods.map(p=>`${p.nombre} x${p.cantidad}`).join(', ')}<br>
        Total a revertir: <strong>${fmtMoney(v.total)}</strong>`;
      $('devMotivo').value = '';
      openModal('modalDevConfirm');
    });
  });
}

// ══════════════════════════════════════════════════════════
// GASTOS
// ══════════════════════════════════════════════════════════
function initGasto() {
  $('btnNuevoGasto').addEventListener('click', () => {
    $('gFecha').value = today();
    openModal('modalGasto');
  });
  $('btnGuardarGasto').addEventListener('click', async () => {
    const fecha  = $('gFecha').value;
    const cat    = $('gCategoria').value;
    const desc   = $('gDesc').value.trim();
    const prov   = $('gProveedor').value.trim();
    const monto  = parseFloat($('gMonto').value) || 0;
    if (!fecha || !desc || monto <= 0) { toast('Completa todos los campos','err'); return; }
    const id = uid();
    try {
      await API.insertar('Gastos', { id, fecha, categoria: cat, descripcion: desc, proveedor: prov, monto });
      await API.insertar('Timeline', {
        id: uid(), fecha, tipo: 'gasto',
        descripcion: desc, monto: -monto, categoria: cat,
      });
      STATE.gastos.push({ id, fecha, categoria: cat, descripcion: desc, proveedor: prov, monto });
      closeModal('modalGasto');
      toast('Gasto registrado ✓');
      renderGastos();
    } catch(e) {
      toast('Error: '+e.message,'err');
    }
  });
}

// ══════════════════════════════════════════════════════════
// PERÍODOS
// ══════════════════════════════════════════════════════════
function initPeriodos() {
  document.querySelectorAll('[data-periodo]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-periodo]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.periodoGanancias = btn.dataset.periodo;
      renderGanancias();
    });
  });
  document.querySelectorAll('[data-periodo-gasto]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-periodo-gasto]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      STATE.periodoGastos = btn.dataset.periodoGasto;
      renderGastos();
    });
  });
}

// ══════════════════════════════════════════════════════════
// GANANCIAS
// ══════════════════════════════════════════════════════════
function filtrarPorPeriodo(lista, campo, periodo) {
  const hoy = new Date();
  return lista.filter(item => {
    const d = new Date(item[campo]);
    if (isNaN(d)) return false;
    const diff = (hoy - d) / 86400000;
    if (periodo === 'semana')  return diff <= 7;
    if (periodo === 'mes')     return diff <= 30;
    if (periodo === '2meses')  return diff <= 60;
    if (periodo === '3meses')  return diff <= 90;
    if (periodo === 'año')     return diff <= 365;
    return true;
  });
}

function renderGanancias() {
  const kpi = $('kpiGanancias');
  if (!kpi) return;

  const periodo = STATE.periodoGanancias;
  const ventasFilt = filtrarPorPeriodo(
    STATE.ventas.filter(v => v.estado !== 'devuelta'), 'fecha', periodo
  );

  const totalVentas = ventasFilt.reduce((s,v) => s + Number(v.total||0), 0);
  const gastosFilt  = filtrarPorPeriodo(STATE.gastos, 'fecha', periodo);
  const totalGastos = gastosFilt.reduce((s,g) => s + Number(g.monto||0), 0);
  const ganancia    = totalVentas - totalGastos;

  kpi.innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Ventas</div><div class="kpi-value">${fmtMoney(totalVentas)}</div></div>
    <div class="kpi-card"><div class="kpi-label">Gastos</div><div class="kpi-value">${fmtMoney(totalGastos)}</div></div>
    <div class="kpi-card"><div class="kpi-label">Ganancia neta</div><div class="kpi-value" style="color:${ganancia>=0?'var(--success)':'var(--danger)'}">${fmtMoney(ganancia)}</div></div>
    <div class="kpi-card"><div class="kpi-label">N° ventas</div><div class="kpi-value">${ventasFilt.length}</div></div>`;

  // Gráfico ventas por fecha
  const porFecha = {};
  ventasFilt.forEach(v => {
    const k = v.fecha?.slice(0,7) || '';
    porFecha[k] = (porFecha[k]||0) + Number(v.total||0);
  });
  const labels  = Object.keys(porFecha).sort();
  const valores = labels.map(l => porFecha[l]);

  const ctx1 = $('chartGanancias')?.getContext('2d');
  if (ctx1) {
    if (STATE.chartGanancias) STATE.chartGanancias.destroy();
    STATE.chartGanancias = new Chart(ctx1, {
      type: 'bar',
      data: {
        labels,
        datasets: [{ label: 'Ventas S/.', data: valores,
          backgroundColor: 'rgba(167,139,250,.6)', borderColor: 'rgba(167,139,250,1)',
          borderWidth: 2, borderRadius: 6 }]
      },
      options: chartOpts('S/.')
    });
  }

  // Gráfico destinos
  const destinos = STATE.stats?.destinos || {};
  const ctx2 = $('chartDestinos')?.getContext('2d');
  if (ctx2 && Object.keys(destinos).length) {
    if (STATE.chartDestinos) STATE.chartDestinos.destroy();
    const dLabels = Object.keys(destinos);
    const dVals   = dLabels.map(l => destinos[l]);
    STATE.chartDestinos = new Chart(ctx2, {
      type: 'doughnut',
      data: {
        labels: dLabels,
        datasets: [{ data: dVals,
          backgroundColor: ['rgba(167,139,250,.7)','rgba(244,114,182,.7)','rgba(45,212,191,.7)'],
          borderColor: 'rgba(255,255,255,.1)', borderWidth: 2 }]
      },
      options: { responsive: true, plugins: { legend: { labels: { color: '#9896b8' } } } }
    });
  }
}

// ══════════════════════════════════════════════════════════
// GASTOS
// ══════════════════════════════════════════════════════════
function renderGastos() {
  const kpi = $('kpiGastos');
  if (!kpi) return;

  const periodo    = STATE.periodoGastos;
  const gastosFilt = filtrarPorPeriodo(STATE.gastos, 'fecha', periodo);
  const total      = gastosFilt.reduce((s,g) => s + Number(g.monto||0), 0);
  const cats       = {};
  gastosFilt.forEach(g => { cats[g.categoria] = (cats[g.categoria]||0) + Number(g.monto||0); });
  const topCat = Object.entries(cats).sort((a,b)=>b[1]-a[1])[0];

  kpi.innerHTML = `
    <div class="kpi-card"><div class="kpi-label">Total gastos</div><div class="kpi-value">${fmtMoney(total)}</div></div>
    <div class="kpi-card"><div class="kpi-label">N° registros</div><div class="kpi-value">${gastosFilt.length}</div></div>
    ${topCat ? `<div class="kpi-card"><div class="kpi-label">Mayor categoría</div><div class="kpi-value" style="font-size:1.2rem">${topCat[0]}</div><div class="kpi-delta">${fmtMoney(topCat[1])}</div></div>` : ''}`;

  // Gráfico por mes
  const porMes = {};
  gastosFilt.forEach(g => {
    const k = g.fecha?.slice(0,7)||'';
    porMes[k] = (porMes[k]||0) + Number(g.monto||0);
  });
  const labels  = Object.keys(porMes).sort();
  const valores = labels.map(l => porMes[l]);

  const ctx3 = $('chartGastos')?.getContext('2d');
  if (ctx3) {
    if (STATE.chartGastos) STATE.chartGastos.destroy();
    STATE.chartGastos = new Chart(ctx3, {
      type: 'line',
      data: {
        labels,
        datasets: [{ label: 'Gastos S/.', data: valores,
          borderColor: 'rgba(248,113,113,1)', backgroundColor: 'rgba(248,113,113,.15)',
          borderWidth: 2, tension: .4, fill: true, pointRadius: 4,
          pointBackgroundColor: 'rgba(248,113,113,1)' }]
      },
      options: chartOpts('S/.')
    });
  }

  // Por proveedor
  const provs = STATE.stats?.gastosPorProv || {};
  const ctx4  = $('chartProveedores')?.getContext('2d');
  if (ctx4 && Object.keys(provs).length) {
    if (STATE.chartProveedores) STATE.chartProveedores.destroy();
    const sorted = Object.entries(provs).sort((a,b)=>b[1]-a[1]).slice(0,8);
    STATE.chartProveedores = new Chart(ctx4, {
      type: 'bar',
      data: {
        labels: sorted.map(x=>x[0]),
        datasets: [{ label: 'Gasto S/.', data: sorted.map(x=>x[1]),
          backgroundColor: 'rgba(244,114,182,.6)', borderColor: 'rgba(244,114,182,1)',
          borderWidth: 2, borderRadius: 6 }]
      },
      options: { ...chartOpts('S/.'), indexAxis: 'y' }
    });
  }

  // Tabla
  const tbody = document.querySelector('#tablaGastos tbody');
  if (!tbody) return;
  if (!gastosFilt.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--text3)">Sin gastos en este período</td></tr>';
    return;
  }
  tbody.innerHTML = gastosFilt.slice().reverse().map(g =>
    `<tr>
      <td>${g.fecha}</td>
      <td>${g.categoria}</td>
      <td>${g.descripcion}</td>
      <td>${g.proveedor||'—'}</td>
      <td>${fmtMoney(g.monto)}</td>
    </tr>`
  ).join('');
}

// ══════════════════════════════════════════════════════════
// TIMELINE
// ══════════════════════════════════════════════════════════
async function renderTimeline() {
  // load timeline from sheets
  let tl = [];
  try {
    const res = await API.leer('Timeline');
    tl = res.data || [];
  } catch { tl = []; }

  // agrupar por año y mes
  const byYear = {};
  tl.forEach(item => {
    const y = item.fecha?.slice(0,4) || 'Sin fecha';
    const m = item.fecha?.slice(5,7) || '00';
    if (!byYear[y]) byYear[y] = {};
    if (!byYear[y][m]) byYear[y][m] = { ingresos: 0, egresos: 0, items: [] };
    const monto = Number(item.monto||0);
    if (monto >= 0) byYear[y][m].ingresos += monto;
    else            byYear[y][m].egresos  += Math.abs(monto);
    byYear[y][m].items.push(item);
  });

  const MESES = ['','Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];

  const wrap = $('timelineList');
  if (!wrap) return;

  const años = Object.keys(byYear).sort().reverse();
  wrap.innerHTML = años.map(año => {
    const meses = Object.keys(byYear[año]).sort();
    const mesesHtml = meses.map(m => {
      const data = byYear[año][m];
      const net  = data.ingresos - data.egresos;
      const netCls = net >= 0 ? 'pos' : 'neg';
      return `<div class="tl-month">
        <div class="tl-month-name">${MESES[parseInt(m)]||m}</div>
        <div class="tl-month-body">
          <div class="tl-stat"><div class="tl-stat-label">Ingresos</div><div class="tl-stat-val income">${fmtMoney(data.ingresos)}</div></div>
          <div class="tl-stat"><div class="tl-stat-label">Egresos</div><div class="tl-stat-val expense">${fmtMoney(data.egresos)}</div></div>
          <div class="tl-stat"><div class="tl-stat-label">Balance</div><div class="tl-stat-val net ${netCls}">${fmtMoney(net)}</div></div>
        </div>
      </div>`;
    }).join('');
    const totIng  = meses.reduce((s,m) => s+byYear[año][m].ingresos, 0);
    const totEgr  = meses.reduce((s,m) => s+byYear[año][m].egresos, 0);
    return `<div class="tl-year">
      <div class="tl-year-label">${año} — Ingresos ${fmtMoney(totIng)} · Egresos ${fmtMoney(totEgr)} · Balance ${fmtMoney(totIng-totEgr)}</div>
      <div class="tl-months">${mesesHtml}</div>
    </div>`;
  }).join('') || '<p class="empty-msg">Sin registros en la línea de tiempo aún.</p>';

  // gráfico doble eje
  const allMonths = [];
  años.slice().reverse().forEach(año => {
    Object.keys(byYear[año]).sort().forEach(m => {
      allMonths.push({ label: `${MESES[parseInt(m)]||m} ${año}`, ...byYear[año][m] });
    });
  });

  const ctx = $('chartTimeline')?.getContext('2d');
  if (ctx && allMonths.length) {
    if (STATE.chartTimeline) STATE.chartTimeline.destroy();
    STATE.chartTimeline = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: allMonths.map(x=>x.label),
        datasets: [
          { label: 'Ingresos', data: allMonths.map(x=>x.ingresos),
            backgroundColor: 'rgba(74,222,128,.5)', borderColor: 'rgba(74,222,128,1)', borderWidth: 2, borderRadius: 4 },
          { label: 'Egresos', data: allMonths.map(x=>x.egresos),
            backgroundColor: 'rgba(248,113,113,.5)', borderColor: 'rgba(248,113,113,1)', borderWidth: 2, borderRadius: 4 },
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { labels: { color: '#9896b8' } } },
        scales: {
          x: { ticks: { color: '#9896b8' }, grid: { color: 'rgba(255,255,255,.05)' } },
          y: { ticks: { color: '#9896b8', callback: v => 'S/. '+v }, grid: { color: 'rgba(255,255,255,.05)' } }
        }
      }
    });
  }
}

// ── Chart defaults ────────────────────────────────────────
function chartOpts(unit='') {
  return {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: {
      x: { ticks: { color: '#9896b8' }, grid: { color: 'rgba(255,255,255,.04)' } },
      y: { ticks: { color: '#9896b8', callback: v => (unit==='S/.' ? 'S/. ' : '')+v }, grid: { color: 'rgba(255,255,255,.04)' } }
    }
  };
}
