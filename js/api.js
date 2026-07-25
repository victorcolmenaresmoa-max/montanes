/* ============================================================
   API — comunicación con Apps Script (Google Sheets)
   Usa POST con text/plain para evitar el preflight CORS.
   ============================================================ */

const API = (() => {
  const base = () => (window.CONFIG && window.CONFIG.API_URL) || "";

  function checarConfig() {
    if (!base() || base().includes("PEGA_AQUI")) {
      throw new Error("Falta configurar API_URL en js/config.js");
    }
  }

  // Lectura (GET con parámetros en la URL)
  async function get(action, params = {}) {
    checarConfig();
    const url = new URL(base());
    url.searchParams.set("action", action);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const r = await fetch(url.toString(), { method: "GET" });
    const data = await r.json();
    if (!data.ok) throw new Error(data.error || "Error del servidor");
    return data.data;
  }

  // Escritura (POST con cuerpo text/plain -> sin preflight)
  async function post(action, payload = {}) {
    checarConfig();
    const r = await fetch(base(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action, ...payload })
    });
    const data = await r.json();
    if (!data.ok) throw new Error(data.error || "Error del servidor");
    return data.data;
  }

  return {
    getProductos: () => get("getProductos"),
    crearPedido: (pedido) => post("crearPedido", { pedido }),

    // Admin (requieren contraseña)
    login: (pass) => post("login", { pass }),
    getPedidos: (pass) => get("getPedidos", { pass }),
    actualizarEstado: (pass, id, estado) => post("actualizarEstado", { pass, id, estado }),
    guardarProducto: (pass, producto) => post("guardarProducto", { pass, producto }),
    borrarProducto: (pass, id) => post("borrarProducto", { pass, id })
  };
})();

window.API = API;
