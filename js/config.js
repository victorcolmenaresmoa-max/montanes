/* ============================================================
   CONFIGURACIÓN — Edita SOLO este archivo tras desplegar
   ============================================================ */

window.CONFIG = {
  /* 1) Pega aquí la URL del Web App de Apps Script (termina en /exec).
     La obtienes en Apps Script -> Implementar -> Nueva implementación -> App web. */
  API_URL: "https://script.google.com/macros/s/AKfycbyRG20ILI781ORjdCoWA1DgBhAknBhgIUy5yPfBxR4202kFFnj5pU5fkbM7rM4LlKLogA/exec",

  /* 2) Código de país para los enlaces de WhatsApp (Venezuela = 58, sin el "+"). */
  WHATSAPP_PAIS: "58",

  /* 3) Símbolo de moneda que se muestra en precios. */
  MONEDA: "$",

  /* 4) Datos de la marca para el pie de página. */
  NEGOCIO: {
    nombre: "Montañés",
    lema: "Del campo a tu mesa",
    ubicacion: "Lagunillas, Mérida",
    // Teléfono del negocio (con código de país, sin "+") para el footer y contacto.
    telefono: "58 412-6615453",
    instagram: "" // opcional, ej: "montanes.vinos"
  }
};
