/* ============ Utilidades compartidas ============ */

const UI = {
  moneda(n) {
    const s = (window.CONFIG && window.CONFIG.MONEDA) || "$";
    const num = Number(n) || 0;
    return s + num.toLocaleString("es-VE", { minimumFractionDigits: num % 1 ? 2 : 0, maximumFractionDigits: 2 });
  },

  toast(msg, tipo = "") {
    let zona = document.querySelector(".toast-zona");
    if (!zona) {
      zona = document.createElement("div");
      zona.className = "toast-zona";
      document.body.appendChild(zona);
    }
    const t = document.createElement("div");
    t.className = "toast " + tipo;
    t.textContent = msg;
    zona.appendChild(t);
    setTimeout(() => { t.style.opacity = "0"; t.style.transition = "opacity .3s"; }, 3200);
    setTimeout(() => t.remove(), 3600);
  },

  escape(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  },

  // Botella SVG estilizada con el color del producto (cuando no hay foto)
  botellaSVG(color = "#6b1f2e", flavor = "") {
    const c = UI.escape(color);
    return `
    <svg class="botella" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="${c}" stop-opacity="0.95"/>
          <stop offset="1" stop-color="${c}" stop-opacity="0.7"/>
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="120" height="150" fill="#efe6d3"/>
      <g transform="translate(60 12)">
        <rect x="-7" y="0" width="14" height="18" rx="2" fill="#2a2622"/>
        <rect x="-9" y="16" width="18" height="10" fill="#3a352f"/>
        <path d="M-9 26 C-9 40 -18 44 -18 64 L-18 128 C-18 134 -13 138 -6 138 L6 138 C13 138 18 134 18 128 L18 64 C18 44 9 40 9 26 Z" fill="url(#g)" stroke="#241f1b" stroke-opacity="0.15"/>
        <rect x="-16" y="78" width="32" height="46" rx="3" fill="#f6f0e3" stroke="#d9cdb3"/>
        <path d="M-9 84 L-4 78 L0 82 L4 76 L9 84 Z" fill="#2f6b45"/>
        <text x="0" y="100" text-anchor="middle" font-family="Cormorant Garamond, serif" font-size="9" letter-spacing="1" fill="#16301f">MONTAÑÉS</text>
        <text x="0" y="116" text-anchor="middle" font-family="Tangerine, cursive" font-size="13" fill="#2f6b45">${UI.escape(flavor)}</text>
      </g>
    </svg>`;
  },

  // Construye el enlace de WhatsApp a partir de un teléfono del cliente
  waLink(telefono, mensaje) {
    const pais = (window.CONFIG && window.CONFIG.WHATSAPP_PAIS) || "58";
    let num = String(telefono || "").replace(/\D/g, "");
    if (!num) return "";
    if (num.startsWith("00")) num = num.slice(2);
    else if (num.startsWith("0")) num = pais + num.slice(1);
    else if (!num.startsWith(pais)) num = pais + num;
    return `https://wa.me/${num}?text=${encodeURIComponent(mensaje)}`;
  }
};

window.UI = UI;
