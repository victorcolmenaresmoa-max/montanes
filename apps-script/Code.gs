/*************************************************************
 * MONTAÑES — Backend (Google Apps Script + Google Sheets)
 *
 * PASOS (ver instrucciones abajo del chat):
 *  1) Crea una Google Sheet en blanco.
 *  2) Extensiones -> Apps Script. Borra todo y pega ESTE archivo.
 *  3) Cambia ADMIN_PASSWORD por tu contraseña.
 *  4) Guarda y ejecuta la función  setup()  una vez (autoriza permisos).
 *  5) Implementar -> Nueva implementación -> Aplicación web:
 *        Ejecutar como: Yo
 *        Quién tiene acceso: Cualquier persona
 *     Copia la URL (termina en /exec) y pégala en js/config.js
 *************************************************************/

const ADMIN_PASSWORD  = 'montanes2025';   // <-- CAMBIA ESTO
const SHEET_PRODUCTOS = 'Productos';
const SHEET_PEDIDOS   = 'Pedidos';

const H_PRODUCTOS = ['id','nombre','categoria','sabor','precio','grado','descripcion','imagen','color','disponible'];
const H_PEDIDOS   = ['id','fecha','nombre','telefono','direccion','notas','items','total','estado'];

/* ============ Enrutamiento ============ */

function doGet(e) {
  try {
    const action = (e.parameter.action || '').trim();
    if (action === 'getProductos') return _ok(listarProductos_());
    if (action === 'getPedidos')   { verificarPass_(e.parameter.pass); return _ok(listarPedidos_()); }
    return _err('Acción no válida: ' + action);
  } catch (err) { return _err(err.message); }
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = (body.action || '').trim();

    if (action === 'login')        { verificarPass_(body.pass); return _ok({ ok: true }); }
    if (action === 'crearPedido')  return _ok(crearPedido_(body.pedido));

    // A partir de aquí, requieren contraseña
    verificarPass_(body.pass);
    if (action === 'actualizarEstado') return _ok(actualizarEstado_(body.id, body.estado));
    if (action === 'guardarProducto')  return _ok(guardarProducto_(body.producto));
    if (action === 'borrarProducto')   return _ok(borrarProducto_(body.id));

    return _err('Acción no válida: ' + action);
  } catch (err) { return _err(err.message); }
}

/* ============ Utilidades base ============ */

function _ok(data)  { return _salida({ ok: true, data: data }); }
function _err(msg)  { return _salida({ ok: false, error: String(msg) }); }
function _salida(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function verificarPass_(pass) {
  if (String(pass) !== String(ADMIN_PASSWORD)) throw new Error('Contraseña incorrecta');
}

function ss_() { return SpreadsheetApp.getActive(); }

function hoja_(nombre, headers) {
  const ss = ss_();
  let sh = ss.getSheetByName(nombre);
  if (!sh) {
    sh = ss.insertSheet(nombre);
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// Convierte filas de una hoja en objetos según su encabezado
function leerTabla_(sh) {
  const valores = sh.getDataRange().getValues();
  if (valores.length < 2) return [];
  const headers = valores[0];
  return valores.slice(1).map(fila => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = fila[i]);
    return obj;
  }).filter(o => o.id !== '' && o.id != null);
}

/* ============ Productos ============ */

function listarProductos_() {
  const sh = hoja_(SHEET_PRODUCTOS, H_PRODUCTOS);
  return leerTabla_(sh).map(p => ({
    id: String(p.id),
    nombre: p.nombre,
    categoria: p.categoria || 'Vino',
    sabor: p.sabor || '',
    precio: Number(p.precio) || 0,
    grado: p.grado === '' || p.grado == null ? '' : String(p.grado),
    descripcion: p.descripcion || '',
    imagen: p.imagen || '',
    color: p.color || '#6b1f2e',
    disponible: !(String(p.disponible).toLowerCase() === 'false' || p.disponible === false)
  }));
}

function guardarProducto_(prod) {
  if (!prod || !prod.nombre) throw new Error('Falta el nombre del producto');
  const sh = hoja_(SHEET_PRODUCTOS, H_PRODUCTOS);
  const datos = sh.getDataRange().getValues();
  const fila = [
    prod.id || 'p' + Date.now().toString(36),
    prod.nombre, prod.categoria || 'Vino', prod.sabor || '',
    Number(prod.precio) || 0, prod.grado || '', prod.descripcion || '',
    prod.imagen || '', prod.color || '#6b1f2e',
    prod.disponible === false || String(prod.disponible).toLowerCase() === 'false' ? 'FALSE' : 'TRUE'
  ];

  // Si existe el id, actualiza; si no, agrega
  let filaIdx = -1;
  if (prod.id) {
    for (let i = 1; i < datos.length; i++) {
      if (String(datos[i][0]) === String(prod.id)) { filaIdx = i; break; }
    }
  }
  if (filaIdx >= 0) {
    sh.getRange(filaIdx + 1, 1, 1, fila.length).setValues([fila]);
  } else {
    sh.appendRow(fila);
  }
  return { id: fila[0] };
}

function borrarProducto_(id) {
  const sh = hoja_(SHEET_PRODUCTOS, H_PRODUCTOS);
  const datos = sh.getDataRange().getValues();
  for (let i = 1; i < datos.length; i++) {
    if (String(datos[i][0]) === String(id)) { sh.deleteRow(i + 1); return { borrado: true }; }
  }
  throw new Error('Producto no encontrado');
}

/* ============ Pedidos ============ */

function crearPedido_(pedido) {
  if (!pedido || !pedido.nombre || !pedido.telefono) throw new Error('Faltan datos del cliente');
  if (!pedido.items || !pedido.items.length) throw new Error('El pedido no tiene productos');

  const sh = hoja_(SHEET_PEDIDOS, H_PEDIDOS);
  const id = siguienteIdPedido_(sh);
  const fila = [
    id,
    new Date(),
    pedido.nombre,
    "'" + String(pedido.telefono),          // apóstrofo: conserva ceros iniciales
    pedido.direccion || '',
    pedido.notas || '',
    JSON.stringify(pedido.items),
    Number(pedido.total) || 0,
    'Pendiente'
  ];
  sh.appendRow(fila);
  return { id: id };
}

function siguienteIdPedido_(sh) {
  const datos = sh.getDataRange().getValues();
  let max = 1000;
  for (let i = 1; i < datos.length; i++) {
    const n = parseInt(datos[i][0], 10);
    if (!isNaN(n) && n > max) max = n;
  }
  return max + 1;
}

function listarPedidos_() {
  const sh = hoja_(SHEET_PEDIDOS, H_PEDIDOS);
  return leerTabla_(sh).map(p => ({
    id: String(p.id),
    fecha: p.fecha instanceof Date ? p.fecha.toISOString() : p.fecha,
    nombre: p.nombre,
    telefono: String(p.telefono || '').replace(/^'/, ''),
    direccion: p.direccion || '',
    notas: p.notas || '',
    items: p.items || '[]',
    total: Number(p.total) || 0,
    estado: p.estado || 'Pendiente'
  }));
}

function actualizarEstado_(id, estado) {
  const sh = hoja_(SHEET_PEDIDOS, H_PEDIDOS);
  const datos = sh.getDataRange().getValues();
  const colEstado = H_PEDIDOS.indexOf('estado') + 1;
  for (let i = 1; i < datos.length; i++) {
    if (String(datos[i][0]) === String(id)) {
      sh.getRange(i + 1, colEstado).setValue(estado);
      return { actualizado: true };
    }
  }
  throw new Error('Pedido no encontrado');
}

/* ============ Instalación / datos de ejemplo ============ */

function setup() {
  const shProd = hoja_(SHEET_PRODUCTOS, H_PRODUCTOS);
  hoja_(SHEET_PEDIDOS, H_PEDIDOS);

  // Solo siembra productos si la hoja está vacía
  if (leerTabla_(shProd).length === 0) {
    const ejemplos = [
      ['p1','Vino de Mora','Vino','Vino de mora',8,'14','Elaborado con mora andina: dulce, con cuerpo y aroma intenso.','','#5a1230','TRUE'],
      ['p2','Vino de Uva','Vino','Vino de uva',8,'14','El clásico vino de uva, suave y afrutado.','','#6a2b8a','TRUE'],
      ['p3','Vino de Cambur','Vino','Vino de cambur',7,'13','Cremoso y aromático, hecho con cambur bien maduro.','','#d8c9a0','TRUE'],
      ['p4','Vino de Tomate de Árbol','Vino','Vino de tomate de árbol',7,'13','Fresco y con un toque ácido muy original.','','#b23a2e','TRUE'],
      ['p5','Vino de Guayaba','Vino','Vino de guayaba',7,'13','Dorado y frutal, con el aroma de la guayaba del valle.','','#d9a441','TRUE'],
      ['p6','Vinagre Natural','Vinagre','Del campo a tu mesa',5,'','Vinagre artesanal para realzar tus comidas.','','#c99a3c','TRUE']
    ];
    shProd.getRange(2, 1, ejemplos.length, H_PRODUCTOS.length).setValues(ejemplos);
  }
  return 'Listo. Hojas creadas y productos de ejemplo cargados. Ahora implementa como Aplicación web.';
}
