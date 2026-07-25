# Montañes — Tienda de vinos y vinagres naturales

Página de ventas con **Google Sheets como base de datos** (vía Apps Script), lista para
subir a **GitHub** y desplegar en **Vercel**. Sin carrito: el cliente arma su pedido
directo desde la página y el administrador lo gestiona desde un panel con contraseña,
con un botón que abre WhatsApp con el mensaje del pedido ya escrito.

## Estructura

```
montanes-web/
├── index.html            → Página del cliente (ventas)
├── admin.html            → Panel de administrador (con contraseña)
├── css/
│   ├── styles.css
│   └── admin.css
├── js/
│   ├── config.js         → ⚠️ ÚNICO archivo que debes editar
│   ├── api.js
│   ├── util.js
│   ├── main.js
│   └── admin.js
├── assets/logo.svg
├── apps-script/Code.gs   → Código para pegar en Apps Script
├── vercel.json
└── README.md
```

## Paso 1 — Base de datos (Google Sheets + Apps Script)

1. Crea una **Google Sheet** en blanco.
2. Menú **Extensiones → Apps Script**.
3. Borra el contenido y pega **todo** `apps-script/Code.gs`.
4. Cambia `ADMIN_PASSWORD` por tu contraseña.
5. Guarda (💾) y ejecuta la función **`setup`** una vez. Autoriza los permisos que pida.
6. **Implementar → Nueva implementación → Aplicación web**:
   - *Ejecutar como:* **Yo**
   - *Quién tiene acceso:* **Cualquier persona**
7. Copia la **URL del web app** (termina en `/exec`).

> Cada vez que edites `Code.gs`, usa **Implementar → Administrar implementaciones → Editar → Versión: Nueva** para que los cambios surtan efecto (o crea una implementación nueva).

## Paso 2 — Conectar la web

Abre `js/config.js` y pega tu URL en `API_URL`. Ajusta también el código de país de
WhatsApp, la moneda y los datos del negocio.

## Paso 3 — Subir a GitHub y desplegar en Vercel

1. Sube esta carpeta a un repositorio de GitHub.
2. En [vercel.com](https://vercel.com) → **Add New → Project** → importa el repo.
3. Framework Preset: **Other** (es un sitio estático, sin build). Deploy.
4. Tu tienda queda en `https://tu-proyecto.vercel.app`
   y el panel en `https://tu-proyecto.vercel.app/admin`.

## Uso

- **Cliente:** elige productos, ajusta cantidades, deja sus datos y realiza el pedido.
- **Administrador (`/admin`):**
  - Pestaña **Pedidos:** ve cada pedido, cambia su estado y pulsa
    **Escribir por WhatsApp** para contactar al cliente con el pedido ya redactado.
  - Pestaña **Productos:** crea, edita y elimina productos (nombre, precio, grado,
    foto por URL o color de botella, disponibilidad).

## Notas

- Si un producto no tiene imagen, se dibuja una botella con el color elegido.
- Los productos de ejemplo y sus precios son editables desde el panel.
- El teléfono del cliente se guarda tal cual; el enlace de WhatsApp le antepone el
  código de país automáticamente (Venezuela = 58).
