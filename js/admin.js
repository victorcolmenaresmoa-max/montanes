/* ============ Panel de administrador ============ */

let PASS = sessionStorage.getItem("montanes_pass") || "";
let PEDIDOS = [];
let PRODS = [];

const loginWrap = document.getElementById("login-wrap");
const appWrap = document.getElementById("app-wrap");

/* -------- Login -------- */
document.getElementById("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const pass = document.getElementById("input-pass").value;
  const errEl = document.getElementById("login-error");
  const btn = e.target.querySelector("button");
  errEl.textContent = "";
  btn.disabled = true; btn.textContent = "Entrando...";
  try {
    await API.login(pass);
    PASS = pass;
    sessionStorage.setItem("montanes_pass", pass);
    entrar();
  } catch (err) {
    errEl.textContent = err.message.includes("incorrect") || err.message.toLowerCase().includes("contrase")
      ? "Contraseña incorrecta." : err.message;
  } finally {
    btn.disabled = false; btn.textContent = "Entrar";
  }
});

document.getElementById("btn-salir").addEventListener("click", () => {
  sessionStorage.removeItem("montanes_pass");
  location.reload();
});

function entrar() {
  loginWrap.style.display = "none";
  appWrap.style.display = "block";
  cargarPedidos();
  cargarProductos();
}

// Autologin si ya había sesión
if (PASS) {
  API.login(PASS).then(entrar).catch(() => { sessionStorage.removeItem("montanes_pass"); });
}

/* -------- Tabs -------- */
document.querySelectorAll(".tab").forEach(tab => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("activo"));
    document.querySelectorAll(".panel").forEach(p => p.classList.add("oculto"));
    tab.classList.add("activo");
    document.getElementById("panel-" + tab.dataset.tab).classList.remove("oculto");
  });
});

document.getElementById("btn-refrescar-pedidos").addEventListener("click", cargarPedidos);
document.getElementById("btn-refrescar-prod").addEventListener("click", cargarProductos);

/* ================= PEDIDOS ================= */
async function cargarPedidos() {
  const cont = document.getElementById("lista-pedidos");
  cont.innerHTML = `<div class="estado-vacio">Cargando pedidos...</div>`;
  try {
    PEDIDOS = await API.getPedidos(PASS);
    PEDIDOS.sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    document.getElementById("contador-pedidos").textContent = PEDIDOS.filter(p => (p.estado || "").toLowerCase() === "pendiente").length;
    renderPedidos();
  } catch (e) {
    cont.innerHTML = `<div class="estado-vacio"><p><b>Error:</b> ${UI.escape(e.message)}</p></div>`;
  }
}

function renderPedidos() {
  const cont = document.getElementById("lista-pedidos");
  if (!PEDIDOS.length) {
    cont.innerHTML = `<div class="estado-vacio"><div class="em">📋</div><p>Aún no hay pedidos.</p></div>`;
    return;
  }
  cont.innerHTML = PEDIDOS.map(pedidoHTML).join("");

  cont.querySelectorAll(".sel-estado").forEach(s =>
    s.addEventListener("change", () => actualizarEstado(s.dataset.id, s.value)));
}

function itemsDePedido(p) {
  try { return typeof p.items === "string" ? JSON.parse(p.items) : (p.items || []); }
  catch { return []; }
}

function pedidoHTML(p) {
  const items = itemsDePedido(p);
  const estado = (p.estado || "Pendiente");
  const cls = "estado-" + estado.toLowerCase();
  const fecha = p.fecha ? new Date(p.fecha).toLocaleString("es-VE", { dateStyle: "medium", timeStyle: "short" }) : "";
  const detalle = items.map(i =>
    `<div class="di"><span>${i.cantidad}× ${UI.escape(i.nombre)}</span><span>${UI.moneda(i.subtotal)}</span></div>`).join("");

  const mensajeWA = construirMensajeWA(p, items);
  const wa = UI.waLink(p.telefono, mensajeWA);

  return `
  <div class="pedido-card">
    <div class="pedido-cab">
      <div>
        <p class="cliente">${UI.escape(p.nombre)}</p>
        <span class="meta">#${UI.escape(String(p.id))} · ${UI.escape(fecha)}</span>
      </div>
      <span class="estado-pill ${cls}">${UI.escape(estado)}</span>
    </div>

    <div class="pedido-datos">
      <span><b>Teléfono:</b> ${UI.escape(p.telefono || "—")}</span>
      <span><b>Dirección:</b> ${UI.escape(p.direccion || "—")}</span>
      ${p.notas ? `<span><b>Notas:</b> ${UI.escape(p.notas)}</span>` : ""}
    </div>

    <div class="pedido-detalle">${detalle}</div>
    <div class="pedido-total">Total: ${UI.moneda(p.total)}</div>

    <div class="pedido-acciones">
      <a class="btn-wa" href="${wa}" target="_blank" rel="noopener">
        <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2 22l5.25-1.38c1.45.79 3.08 1.21 4.79 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2m0 18.15c-1.52 0-3.01-.41-4.3-1.18l-.31-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.35c0-4.54 3.7-8.23 8.24-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.69 8.23-8.24 8.23m4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.13-.16.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.16-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.4-.42-.56-.43h-.48c-.17 0-.43.06-.66.31-.22.25-.86.85-.86 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.14-1.18-.06-.11-.22-.17-.47-.29"/></svg>
        Escribir por WhatsApp
      </a>
      <select class="sel-estado" data-id="${UI.escape(String(p.id))}">
        ${["Pendiente","Confirmado","Entregado","Cancelado"].map(o =>
          `<option value="${o}" ${o === estado ? "selected" : ""}>${o}</option>`).join("")}
      </select>
    </div>
  </div>`;
}

function construirMensajeWA(p, items) {
  const neg = (window.CONFIG && window.CONFIG.NEGOCIO && window.CONFIG.NEGOCIO.nombre) || "Montañes";
  const lineas = items.map(i => `• ${i.cantidad}× ${i.nombre} — ${UI.moneda(i.subtotal)}`).join("\n");
  return `¡Hola ${p.nombre}! 👋 Gracias por tu pedido en *${neg}* 🍷\n\n`
    + `*Tu pedido:*\n${lineas}\n\n`
    + `*Total: ${UI.moneda(p.total)}*\n`
    + (p.direccion ? `📍 Entrega: ${p.direccion}\n` : "")
    + `\nPara continuar con el pago, indícanos el método que prefieres y coordinamos la entrega. ¡Salud! 🥂`;
}

async function actualizarEstado(id, estado) {
  try {
    await API.actualizarEstado(PASS, id, estado);
    const p = PEDIDOS.find(x => String(x.id) === String(id));
    if (p) p.estado = estado;
    document.getElementById("contador-pedidos").textContent = PEDIDOS.filter(x => (x.estado || "").toLowerCase() === "pendiente").length;
    renderPedidos();
    UI.toast("Estado actualizado.", "exito");
  } catch (e) { UI.toast("Error: " + e.message, "error"); }
}

/* ================= PRODUCTOS ================= */
async function cargarProductos() {
  const cont = document.getElementById("tabla-productos");
  cont.innerHTML = `<div class="estado-vacio">Cargando productos...</div>`;
  try {
    PRODS = await API.getProductos();
    renderProductosAdmin();
  } catch (e) {
    cont.innerHTML = `<div class="estado-vacio"><p><b>Error:</b> ${UI.escape(e.message)}</p></div>`;
  }
}

function renderProductosAdmin() {
  const cont = document.getElementById("tabla-productos");
  if (!PRODS.length) {
    cont.innerHTML = `<div class="estado-vacio"><div class="em">🍾</div><p>Aún no hay productos. Agrega el primero.</p></div>`;
    return;
  }
  cont.innerHTML = `
  <table class="prod-tabla">
    <thead><tr><th></th><th>Producto</th><th>Categoría</th><th>Precio</th><th>Grado</th><th>Estado</th><th></th></tr></thead>
    <tbody>
      ${PRODS.map(p => {
        const disp = String(p.disponible).toLowerCase() !== "false" && p.disponible !== false;
        const mini = p.imagen
          ? `<img class="p-min" src="${UI.escape(p.imagen)}" alt="">`
          : `<span class="p-swatch" style="background:${UI.escape(p.color || "#6b1f2e")}"></span>`;
        return `<tr>
          <td>${mini}</td>
          <td><div class="p-nom">${UI.escape(p.nombre)}</div><div style="font-size:.8rem;color:var(--tinta-sv)">${UI.escape(p.sabor || "")}</div></td>
          <td>${UI.escape(p.categoria || "Vino")}</td>
          <td>${UI.moneda(p.precio)}</td>
          <td>${p.grado ? UI.escape(p.grado) + "°" : "—"}</td>
          <td><span class="p-disp ${disp ? "si" : "no"}">${disp ? "Disponible" : "Agotado"}</span></td>
          <td class="p-acc">
            <button class="editar" data-editar="${UI.escape(String(p.id))}">Editar</button>
            <button class="borrar" data-borrar="${UI.escape(String(p.id))}">Borrar</button>
          </td>
        </tr>`;
      }).join("")}
    </tbody>
  </table>`;

  cont.querySelectorAll("[data-editar]").forEach(b =>
    b.addEventListener("click", () => abrirModal(PRODS.find(p => String(p.id) === b.dataset.editar))));
  cont.querySelectorAll("[data-borrar]").forEach(b =>
    b.addEventListener("click", () => borrar(b.dataset.borrar)));
}

/* -------- Modal producto -------- */
const modal = document.getElementById("modal-producto");
document.getElementById("btn-nuevo").addEventListener("click", () => abrirModal(null));
document.getElementById("btn-cancelar-modal").addEventListener("click", cerrarModal);
modal.addEventListener("click", (e) => { if (e.target === modal) cerrarModal(); });

function abrirModal(prod) {
  const f = document.getElementById("form-producto");
  f.reset();
  document.getElementById("modal-titulo").textContent = prod ? "Editar producto" : "Nuevo producto";
  f.id.value = prod ? prod.id : "";
  f.nombre.value = prod ? prod.nombre : "";
  f.categoria.value = prod ? (prod.categoria || "Vino") : "Vino";
  f.sabor.value = prod ? (prod.sabor || "") : "";
  f.precio.value = prod ? prod.precio : "";
  f.grado.value = prod ? (prod.grado || "") : "";
  f.descripcion.value = prod ? (prod.descripcion || "") : "";
  f.imagen.value = prod ? (prod.imagen || "") : "";
  f.color.value = prod ? (prod.color || "#6b1f2e") : "#6b1f2e";
  f.disponible.value = prod ? (String(prod.disponible).toLowerCase() !== "false" && prod.disponible !== false ? "true" : "false") : "true";
  modal.classList.add("abierto");
}
function cerrarModal() { modal.classList.remove("abierto"); }

document.getElementById("form-producto").addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const btn = document.getElementById("btn-guardar");
  const producto = {
    id: f.id.value || "",
    nombre: f.nombre.value.trim(),
    categoria: f.categoria.value.trim() || "Vino",
    sabor: f.sabor.value.trim(),
    precio: Number(f.precio.value) || 0,
    grado: f.grado.value.trim(),
    descripcion: f.descripcion.value.trim(),
    imagen: f.imagen.value.trim(),
    color: f.color.value,
    disponible: f.disponible.value === "true"
  };
  if (!producto.nombre) { UI.toast("El nombre es obligatorio.", "error"); return; }

  btn.disabled = true; btn.textContent = "Guardando...";
  try {
    await API.guardarProducto(PASS, producto);
    cerrarModal();
    UI.toast("Producto guardado.", "exito");
    cargarProductos();
  } catch (err) { UI.toast("Error: " + err.message, "error"); }
  finally { btn.disabled = false; btn.textContent = "Guardar producto"; }
});

async function borrar(id) {
  const p = PRODS.find(x => String(x.id) === String(id));
  if (!confirm(`¿Borrar "${p ? p.nombre : "este producto"}"? Esta acción no se puede deshacer.`)) return;
  try {
    await API.borrarProducto(PASS, id);
    UI.toast("Producto borrado.", "exito");
    cargarProductos();
  } catch (e) { UI.toast("Error: " + e.message, "error"); }
}
