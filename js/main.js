/* ============ Página de ventas (cliente) ============ */

let PRODUCTOS = [];
let SELECCION = {};          // { idProducto: cantidad }
let FILTRO = "todos";

const gridEl = document.getElementById("grid-productos");
const filtrosEl = document.getElementById("filtros");
const resumenEl = document.getElementById("resumen-lista");
const totalEl = document.getElementById("resumen-total-val");
const formEl = document.getElementById("form-pedido");
const btnPedir = document.getElementById("btn-pedir");

document.addEventListener("DOMContentLoaded", cargar);

async function cargar() {
  gridEl.innerHTML = Array.from({ length: 6 }).map(() =>
    `<div class="card"><div class="card-media sk"></div><div class="card-cuerpo"><div class="sk" style="height:22px;width:70%"></div><div class="sk" style="height:16px;width:90%;margin-top:8px"></div></div></div>`
  ).join("");

  try {
    PRODUCTOS = await API.getProductos();
    renderFiltros();
    renderProductos();
    renderResumen();
  } catch (e) {
    gridEl.innerHTML = `<div class="estado-vacio"><p><b>No se pudieron cargar los productos.</b></p><p style="color:var(--tinta-sv)">${UI.escape(e.message)}</p></div>`;
  }
}

function categorias() {
  const set = new Set(PRODUCTOS.map(p => (p.categoria || "Vino")));
  return ["todos", ...Array.from(set)];
}

function renderFiltros() {
  filtrosEl.innerHTML = categorias().map(c =>
    `<button class="filtro ${c === FILTRO ? "activo" : ""}" data-cat="${UI.escape(c)}">${c === "todos" ? "Todos" : UI.escape(c)}</button>`
  ).join("");
  filtrosEl.querySelectorAll(".filtro").forEach(b => {
    b.addEventListener("click", () => { FILTRO = b.dataset.cat; renderFiltros(); renderProductos(); });
  });
}

function renderProductos() {
  const lista = PRODUCTOS.filter(p => FILTRO === "todos" || (p.categoria || "Vino") === FILTRO);
  if (!lista.length) {
    gridEl.innerHTML = `<div class="estado-vacio"><div class="em">🍇</div><p>Pronto habrá productos en esta categoría.</p></div>`;
    return;
  }
  gridEl.innerHTML = lista.map(cardHTML).join("");

  gridEl.querySelectorAll("[data-add]").forEach(b =>
    b.addEventListener("click", () => cambiarCantidad(b.dataset.add, 1)));
  gridEl.querySelectorAll("[data-mas]").forEach(b =>
    b.addEventListener("click", () => cambiarCantidad(b.dataset.mas, 1)));
  gridEl.querySelectorAll("[data-menos]").forEach(b =>
    b.addEventListener("click", () => cambiarCantidad(b.dataset.menos, -1)));
}

function cardHTML(p) {
  const disp = String(p.disponible).toLowerCase() !== "false" && p.disponible !== false;
  const media = p.imagen
    ? `<img src="${UI.escape(p.imagen)}" alt="${UI.escape(p.nombre)}" loading="lazy" onerror="this.replaceWith(document.createRange().createContextualFragment(this.dataset.fb))" data-fb='${UI.botellaSVG(p.color, p.sabor)}'>`
    : UI.botellaSVG(p.color, p.sabor);
  const grado = p.grado ? `<div class="card-grado">${UI.escape(p.grado)}°</div>` : "";
  const qty = SELECCION[p.id] || 0;

  let control;
  if (!disp) {
    control = `<div class="card-agotado">Agotado por ahora</div>`;
  } else if (qty > 0) {
    control = `<div class="stepper activo">
        <button data-menos="${p.id}" aria-label="Quitar uno">–</button>
        <span class="qty">${qty}</span>
        <button data-mas="${p.id}" aria-label="Agregar uno">+</button>
      </div>`;
  } else {
    control = `<div class="stepper"><button class="add" data-add="${p.id}">Agregar al pedido</button></div>`;
  }

  return `
  <article class="card">
    <div class="card-media">
      <span class="card-tipo">${UI.escape(p.categoria || "Vino")}</span>
      ${grado}
      ${media}
    </div>
    <div class="card-cuerpo">
      ${p.sabor ? `<span class="flavor">${UI.escape(p.sabor)}</span>` : ""}
      <h3>${UI.escape(p.nombre)}</h3>
      <p class="desc">${UI.escape(p.descripcion || "Vino artesanal 100% natural")}</p>
      <div class="card-precio">${UI.moneda(p.precio)}</div>
      ${control}
    </div>
  </article>`;
}

function cambiarCantidad(id, delta) {
  const actual = SELECCION[id] || 0;
  const nuevo = Math.max(0, actual + delta);
  if (nuevo === 0) delete SELECCION[id]; else SELECCION[id] = nuevo;
  renderProductos();
  renderResumen();
}

function itemsSeleccionados() {
  return Object.entries(SELECCION).map(([id, cant]) => {
    const p = PRODUCTOS.find(x => String(x.id) === String(id));
    return p ? { ...p, cantidad: cant, subtotal: (Number(p.precio) || 0) * cant } : null;
  }).filter(Boolean);
}

function renderResumen() {
  const items = itemsSeleccionados();
  if (!items.length) {
    resumenEl.innerHTML = `<div class="resumen-vacio">Aún no has agregado productos.<br>Elige tus vinos favoritos arriba. 🍷</div>`;
    totalEl.textContent = UI.moneda(0);
    btnPedir.disabled = true;
    return;
  }
  resumenEl.innerHTML = items.map(it => `
    <div class="linea-item">
      <div>
        <div class="li-nom">${it.cantidad}× ${UI.escape(it.nombre)}</div>
        <div class="li-sub">${UI.moneda(it.precio)} c/u</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        <span class="li-precio">${UI.moneda(it.subtotal)}</span>
        <button class="li-quitar" title="Quitar" data-quitar="${it.id}">×</button>
      </div>
    </div>`).join("");
  totalEl.textContent = UI.moneda(items.reduce((s, i) => s + i.subtotal, 0));
  btnPedir.disabled = false;

  resumenEl.querySelectorAll("[data-quitar]").forEach(b =>
    b.addEventListener("click", () => { delete SELECCION[b.dataset.quitar]; renderProductos(); renderResumen(); }));
}

formEl.addEventListener("submit", async (e) => {
  e.preventDefault();
  const items = itemsSeleccionados();
  if (!items.length) { UI.toast("Agrega al menos un producto.", "error"); return; }

  const datos = new FormData(formEl);
  const pedido = {
    nombre: (datos.get("nombre") || "").trim(),
    telefono: (datos.get("telefono") || "").trim(),
    direccion: (datos.get("direccion") || "").trim(),
    notas: (datos.get("notas") || "").trim(),
    items: items.map(i => ({ id: i.id, nombre: i.nombre, sabor: i.sabor || "", precio: Number(i.precio) || 0, cantidad: i.cantidad, subtotal: i.subtotal })),
    total: items.reduce((s, i) => s + i.subtotal, 0)
  };

  if (!pedido.nombre || !pedido.telefono) { UI.toast("Completa tu nombre y teléfono.", "error"); return; }

  btnPedir.disabled = true;
  const txtOriginal = btnPedir.textContent;
  btnPedir.textContent = "Enviando pedido...";
  try {
    await API.crearPedido(pedido);
    SELECCION = {};
    formEl.reset();
    renderProductos();
    renderResumen();
    UI.toast("¡Pedido recibido! Te contactaremos por WhatsApp para el pago. 🍷", "exito");
    document.getElementById("pedido").scrollIntoView({ behavior: "smooth" });
  } catch (err) {
    UI.toast("No se pudo enviar: " + err.message, "error");
  } finally {
    btnPedir.disabled = false;
    btnPedir.textContent = txtOriginal;
  }
});
