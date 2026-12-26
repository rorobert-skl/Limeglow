let carrito = [];
let categoriaActual = "Todos";
let marcasSeleccionadas = new Set();
let descuentoActual = 0;
let cuponNombre = "";
let costoEnvio = 0;
let cpCalculado = "";
let modalProductoActual = null;
let modalCantidad = 1;

// Identificador persistente por dispositivo/cliente
let VISITOR_ID = localStorage.getItem("lumi_visitor_id");
if (!VISITOR_ID) {
  VISITOR_ID = "CLI-" + Math.random().toString(36).substring(2, 7).toUpperCase();
  localStorage.setItem("lumi_visitor_id", VISITOR_ID);
}
const DISPOSITIVO = /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "📱 Móvil" : "💻 PC";

// ================= SISTEMA DE MONITOREO LIMPIO =================
const eventosUnicosSesion = new Set();

function trackEvent(paso, detalle = "") {
  if (paso === "pestana_inicio") return;

  const claveUnica = `${paso}_${detalle}`;
  if (eventosUnicosSesion.has(claveUnica)) return;
  eventosUnicosSesion.add(claveUnica);

  const evento = {
    fecha: new Date().toISOString(),
    sesion: `${VISITOR_ID} (${DISPOSITIVO})`,
    paso: paso,
    detalle: detalle,
    itemsEnCarrito: carrito.reduce((acc, i) => acc + i.qty, 0)
  };

  const logs = JSON.parse(localStorage.getItem("store_analytics") || "[]");
  logs.push(evento);
  localStorage.setItem("store_analytics", JSON.stringify(logs));

  if (CONFIG.workerApi) {
    fetch(CONFIG.workerApi, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(evento)
    }).catch(() => {});
  }
}

// ================= MENÚS Y PESTAÑAS =================
function toggleMobileMenu(open) {
  document.getElementById("mobileMenuOverlay").classList.toggle("open", open);
  document.getElementById("mobileMenuDrawer").classList.toggle("open", open);
}

function toggleFilterDrawer(open) {
  document.getElementById("filterOverlay").classList.toggle("open", open);
  document.getElementById("filtersSidebar").classList.toggle("open", open);
}

function switchTab(tab) {
  document.getElementById("viewInicio").style.display = tab === "inicio" ? "flex" : "none";
  document.getElementById("viewProductos").style.display = tab === "productos" ? "block" : "none";
  document.getElementById("viewContacto").style.display = tab === "contacto" ? "block" : "none";

  document.getElementById("tabInicio").classList.toggle("active", tab === "inicio");
  document.getElementById("tabProductos").classList.toggle("active", tab === "productos");
  document.getElementById("tabContacto").classList.toggle("active", tab === "contacto");

  trackEvent(`pestana_${tab}`, tab);
}

// ================= FILTROS ESTILO BARI GLOW =================
function initFilters() {
  const cats = ["Todos", ...new Set(PRODUCTOS.map(p => p.categoria))];

  // Menú superior PC
  document.getElementById("categoryNav").innerHTML = cats.map(c =>
    `<button class="${c === categoriaActual ? 'active' : ''}" onclick="filterCategory('${c}')">${c}</button>`
  ).join("");

  // Menú lateral móvil (3 rayitas)
  document.getElementById("mobileCategoryList").innerHTML = cats.filter(c => c !== "Todos").map(c =>
    `<button onclick="filterCategory('${c}'); toggleMobileMenu(false)">${c}</button>`
  ).join("");

  // Sidebar Categorías con contador
  document.getElementById("sidebarCategories").innerHTML = cats.map(c => {
    const count = c === "Todos" ? PRODUCTOS.length : PRODUCTOS.filter(p => p.categoria === c).length;
    return `<li><button class="${c === categoriaActual ? 'active' : ''}" onclick="filterCategory('${c}'); toggleFilterDrawer(false)"><span>${c}</span><span>(${count})</span></button></li>`;
  }).join("");

  // Sidebar Marcas con casillas
  const marcas = [...new Set(PRODUCTOS.map(p => p.marca).filter(Boolean))].sort();
  document.getElementById("sidebarBrands").innerHTML = marcas.map(m => {
    const count = PRODUCTOS.filter(p => p.marca === m).length;
    const checked = marcasSeleccionadas.has(m) ? "checked" : "";
    return `
      <label class="brand-check">
        <input type="checkbox" value="${m}" ${checked} onchange="toggleBrandFilter('${m}')">
        <span>${m} (${count})</span>
      </label>`;
  }).join("");
}

function toggleBrandFilter(marca) {
  if (marcasSeleccionadas.has(marca)) marcasSeleccionadas.delete(marca);
  else marcasSeleccionadas.add(marca);
  renderProducts();
}

function filterCategory(cat) {
  categoriaActual = cat;
  switchTab("productos");
  document.getElementById("catalogTitle").innerText = cat === "Todos" ? "Productos" : cat;
  document.getElementById("breadcrumbText").innerText = cat === "Todos" ? "Inicio > Productos" : `Inicio > Productos > ${cat}`;
  initFilters();
  renderProducts();
}

function resetAllFilters() {
  categoriaActual = "Todos";
  marcasSeleccionadas.clear();
  document.getElementById("minPriceInput").value = "";
  document.getElementById("maxPriceInput").value = "";
  document.getElementById("searchInput").value = "";
  filterCategory("Todos");
  toggleFilterDrawer(false);
}

function renderProducts() {
  const query = document.getElementById("searchInput").value.toLowerCase();
  const minP = parseFloat(document.getElementById("minPriceInput").value) || 0;
  const maxP = parseFloat(document.getElementById("maxPriceInput").value) || Infinity;
  const orden = document.getElementById("sortSelect").value;

  let filtrados = PRODUCTOS.filter(p => {
    const matchCat = categoriaActual === "Todos" || p.categoria === categoriaActual;
    const matchBrand = marcasSeleccionadas.size === 0 || marcasSeleccionadas.has(p.marca);
    const matchPrice = p.precio >= minP && p.precio <= maxP;
    const matchText = p.nombre.toLowerCase().includes(query) || (p.marca && p.marca.toLowerCase().includes(query));
    return matchCat && matchBrand && matchPrice && matchText;
  });

  // Ordenar productos
  if (orden === "az") filtrados.sort((a, b) => a.nombre.localeCompare(b.nombre));
  else if (orden === "za") filtrados.sort((a, b) => b.nombre.localeCompare(a.nombre));
  else if (orden === "price-asc") filtrados.sort((a, b) => a.precio - b.precio);
  else if (orden === "price-desc") filtrados.sort((a, b) => b.precio - a.precio);
  else if (orden === "newest") filtrados.sort((a, b) => b.id - a.id);

  document.getElementById("productCounter").innerText = `${filtrados.length} productos`;

  const grid = document.getElementById("productGrid");
  grid.innerHTML = filtrados.map(p => {
    const agotado = p.stock <= 0;
    const tieneDescuento = !agotado && p.precioAnterior > p.precio;
    const off = tieneDescuento ? Math.round((1 - p.precio / p.precioAnterior) * 100) : 0;

    let textoStock = "Disponible";
    if (agotado) textoStock = "Agotado";
    else if (p.stock === 1) textoStock = "¡Última unidad!";
    else if (p.stock <= 3) textoStock = `¡Solo quedan ${p.stock} en stock!`;

    return `
      <div class="card ${agotado ? 'sold-out' : ''}">
        <div class="card-img-wrap" onclick="openProductModal(${p.id})">
          ${tieneDescuento ? `<span class="badge-off">${off}% OFF</span>` : ''}
          ${p.destacado === "SI" && !agotado ? `<span class="badge-featured">Destacado</span>` : ''}
          ${agotado ? `<span class="badge-soldout">AGOTADO</span>` : ''}
          <img src="${p.img}" alt="${p.nombre}" loading="lazy">
        </div>
        <div class="card-body">
          <div class="card-cat">${p.marca ? `${p.marca} • ` : ''}${p.categoria}</div>
          <div class="card-title" onclick="openProductModal(${p.id})">${p.nombre}</div>
          <div class="price-row">
            <span class="price-now">$${p.precio.toFixed(2)}</span>
            ${p.precioAnterior > p.precio ? `<span class="price-old">$${p.precioAnterior.toFixed(2)}</span>` : ''}
          </div>
          <div class="stock-tag ${agotado ? 'out' : ''}">${textoStock}</div>
          <button class="btn-add" ${agotado ? 'disabled' : `onclick="addToCart(${p.id}, 1)"`}>
            ${agotado ? 'Sin stock' : 'Comprar'}
          </button>
        </div>
      </div>`;
  }).join("");
}
// ================= MODAL DETALLE DE PRODUCTO =================
function openProductModal(id) {
  const prod = PRODUCTOS.find(p => p.id === id);
  if (!prod) return;

  modalProductoActual = prod;
  modalCantidad = 1;

  const agotado = prod.stock <= 0;
  const tieneDescuento = !agotado && prod.precioAnterior > prod.precio;
  const off = tieneDescuento ? Math.round((1 - prod.precio / prod.precioAnterior) * 100) : 0;
  const ahorro = tieneDescuento ? prod.precioAnterior - prod.precio : 0;

  document.getElementById("modalImg").src = prod.img;
  document.getElementById("modalCat").innerText = `${prod.marca ? prod.marca + ' • ' : ''}${prod.categoria}`;
  document.getElementById("modalTitle").innerText = prod.nombre;
  document.getElementById("modalPriceNow").innerText = `$${prod.precio.toFixed(2)}`;
  document.getElementById("modalPriceOld").innerText = prod.precioAnterior > prod.precio ? `$${prod.precioAnterior.toFixed(2)}` : "";
  document.getElementById("modalOff").style.display = tieneDescuento ? "inline-block" : "none";
  document.getElementById("modalOff").innerText = `${off}% OFF`;
  document.getElementById("modalSavings").style.display = tieneDescuento ? "block" : "none";
  document.getElementById("modalSavings").innerText = `Ahorras: $${ahorro.toFixed(2)}`;

  const stockEl = document.getElementById("modalStock");
  if (agotado) {
    stockEl.innerText = "❌ Agotado temporalmente";
    stockEl.style.color = "#b91c1c";
  } else {
    stockEl.innerText = prod.stock === 1 ? "¡Última unidad disponible!" : `En stock (${prod.stock} disponibles)`;
    stockEl.style.color = "#c05621";
  }

  document.getElementById("modalQtyValue").innerText = agotado ? 0 : modalCantidad;
  document.getElementById("modalDesc").innerText = prod.descripcion;

  const addBtn = document.getElementById("modalAddBtn");
  addBtn.disabled = agotado;
  addBtn.innerText = agotado ? "Sin stock" : "Agregar al carrito";
  addBtn.onclick = () => {
    if (agotado) return;
    addToCart(prod.id, modalCantidad);
    closeProductModal();
  };

  document.getElementById("productModal").classList.add("open");
  trackEvent("3_ver_detalle_producto", prod.nombre);
}

function changeModalQty(delta) {
  if (!modalProductoActual) return;
  const nueva = modalCantidad + delta;
  if (nueva >= 1 && nueva <= modalProductoActual.stock) {
    modalCantidad = nueva;
    document.getElementById("modalQtyValue").innerText = modalCantidad;
  }
}

function closeProductModal() { document.getElementById("productModal").classList.remove("open"); }
function closeModalOnBg(e) { if (e.target.id === "productModal") closeProductModal(); }

// ================= CARRITO, CÁLCULO DE ENVÍO Y WHATSAPP =================
function addToCart(id, cantidad = 1) {
  const prod = PRODUCTOS.find(p => p.id === id);
  if (!prod || prod.stock <= 0) return;

  const item = carrito.find(i => i.id === id);
  if (item) {
    if (item.qty + cantidad <= prod.stock) item.qty += cantidad;
    else return alert(`Solo hay ${prod.stock} unidades disponibles en stock.`);
  } else {
    carrito.push({ ...prod, qty: cantidad });
  }

  trackEvent("4_agregar_carrito", `${cantidad}x ${prod.nombre}`);
  updateCartUI();
  toggleCart(true);
}

function changeQty(id, delta) {
  const idx = carrito.findIndex(i => i.id === id);
  if (idx === -1) return;
  const prod = PRODUCTOS.find(p => p.id === id);
  const nuevaCant = carrito[idx].qty + delta;

  if (nuevaCant <= 0) carrito.splice(idx, 1);
  else if (nuevaCant <= prod.stock) carrito[idx].qty = nuevaCant;
  updateCartUI();
}

function calcularEnvioCP() {
  const cp = document.getElementById("cpInput").value.trim();
  if (!/^\d{5}$/.test(cp)) {
    return alert("Por favor ingresa un Código Postal válido de 5 dígitos.");
  }
  cpCalculado = cp;
  // Tijuana (CP 22000-22699) envío local $80, resto de México $160
  if (cp.startsWith("22")) {
    costoEnvio = 80;
    document.getElementById("shippingResultText").innerText = `📍 Entrega local Tijuana (CP ${cp}): $80.00 MXN`;
  } else {
    costoEnvio = 160;
    document.getElementById("shippingResultText").innerText = `📦 Envío Nacional Estándar (CP ${cp}): $160.00 MXN`;
  }
  updateCartUI();
}

function applyCoupon() {
  const code = document.getElementById("couponInput").value.trim().toUpperCase();
  if (CONFIG.cupones[code]) {
    descuentoActual = CONFIG.cupones[code];
    cuponNombre = code;
    trackEvent("6_cupon_aplicado", code);
    alert(`¡Cupón ${code} aplicado (${descuentoActual * 100}% OFF)!`);
  } else {
    descuentoActual = 0;
    cuponNombre = "";
    alert("Cupón no válido.");
  }
  updateCartUI();
}

function updateCartUI() {
  const count = carrito.reduce((acc, i) => acc + i.qty, 0);
  document.getElementById("cartCount").innerText = count;

  const itemsContainer = document.getElementById("cartItems");
  if (carrito.length === 0) {
    itemsContainer.innerHTML = `<p style="text-align:center; color:#777; margin-top:40px;">Tu carrito está vacío</p>`;
  } else {
    itemsContainer.innerHTML = carrito.map(i => `
      <div class="cart-item">
        <img src="${i.img}" alt="${i.nombre}">
        <div class="cart-item-info">
          <div class="cart-item-title">${i.nombre}</div>
          <div>$${(i.precio * i.qty).toFixed(2)}</div>
          <div class="qty-controls">
            <button onclick="changeQty(${i.id}, -1)">-</button>
            <span>${i.qty}</span>
            <button onclick="changeQty(${i.id}, 1)">+</button>
          </div>
        </div>
      </div>`).join("");
  }

  const subtotal = carrito.reduce((acc, i) => acc + (i.precio * i.qty), 0);
  const descuento = subtotal * descuentoActual;
  const subtotalConDesc = subtotal - descuento;

  // Si supera la meta de envío gratis, el envío pasa a $0
  const envioFinal = subtotalConDesc >= CONFIG.metaEnvioGratis ? 0 : costoEnvio;
  const total = subtotalConDesc + envioFinal;

  document.getElementById("headerCartTotal").innerText = `$${total.toFixed(2)}`;
  document.getElementById("subtotalText").innerText = `$${subtotal.toFixed(2)}`;

  const shipRow = document.getElementById("shippingCostRow");
  if (cpCalculado && carrito.length > 0) {
    shipRow.style.display = "flex";
    document.getElementById("shippingCostText").innerText = envioFinal === 0 ? "¡GRATIS!" : `$${envioFinal.toFixed(2)}`;
  } else {
    shipRow.style.display = "none";
  }

  document.getElementById("discountRow").style.display = descuento > 0 ? "flex" : "none";
  document.getElementById("discountText").innerText = `-$${descuento.toFixed(2)}`;
  document.getElementById("totalText").innerText = `$${total.toFixed(2)} MXN`;

  const faltante = Math.max(0, CONFIG.metaEnvioGratis - subtotalConDesc);
  const pct = Math.min(100, (subtotalConDesc / CONFIG.metaEnvioGratis) * 100);
  document.getElementById("shippingBar").innerHTML = faltante === 0
    ? `🎉 <strong>¡Genial! Tienes envío gratis</strong><div class="progress-track"><div class="progress-fill" style="width:100%"></div></div>`
    : `Estás a <strong>$${faltante.toFixed(2)}</strong> de tener envío gratis<div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>`;
}

function toggleCart(open) {
  document.getElementById("overlay").classList.toggle("open", open);
  document.getElementById("cartDrawer").classList.toggle("open", open);
  if (open) trackEvent("5_abrir_carrito", "Revisión de carrito");
}

function abrirChatWA(texto) {
  const base = "https://" + "wa.me/";
  window.open(base + CONFIG.telefonoWhatsApp + "?text=" + encodeURIComponent(texto), "_blank");
}

function sendWhatsApp() {
  if (carrito.length === 0) return alert("Agrega al menos un producto al carrito.");
  let msg = "Hola Lumi Glow! Me gustaría iniciar mi compra:\n\n";
  carrito.forEach(i => {
    msg += `• ${i.qty}x ${i.nombre} ($${(i.precio * i.qty).toFixed(2)})\n`;
  });

  const subtotal = carrito.reduce((acc, i) => acc + (i.precio * i.qty), 0);
  const descuento = subtotal * descuentoActual;
  const subtotalConDesc = subtotal - descuento;
  const envioFinal = subtotalConDesc >= CONFIG.metaEnvioGratis ? 0 : costoEnvio;
  const total = subtotalConDesc + envioFinal;

  if (descuento > 0) msg += `\n🏷️ Cupón: ${cuponNombre} (-$${descuento.toFixed(2)})`;
  if (cpCalculado) msg += `\n📦 Envío a CP ${cpCalculado}: ${envioFinal === 0 ? "GRATIS" : "$" + envioFinal.toFixed(2)}`;
  msg += `\n💰 *Total: $${total.toFixed(2)} MXN*\n\n¿Me confirmas disponibilidad y datos de pago?`;

  trackEvent("7_pedido_whatsapp_enviado", `Total: $${total.toFixed(2)}`);
  abrirChatWA(msg);
}
// ================= CONTACTO Y WHATSAPP FLOTANTE =================
function openDirectWhatsApp() {
  trackEvent("clic_boton_flotante_wa", "Consulta rápida");
  abrirChatWA("Hola Lumi Glow! Me gustaría hacer una consulta sobre sus productos.");
}

function sendContactForm(e) {
  e.preventDefault();
  const nombre = document.getElementById("contactName").value.trim();
  const mensaje = document.getElementById("contactMsg").value.trim();
  trackEvent("enviar_formulario_contacto", nombre);
  abrirChatWA(`Hola Lumi Glow! Soy *${nombre}*.\n\n${mensaje}`);
}

// ================= PANEL SECRETO DE ESTADÍSTICAS =================
let logoClicks = 0;
let logoClickTimer;

const logoEl = document.querySelector(".logo");
if (logoEl) {
  logoEl.addEventListener("dragstart", (e) => e.preventDefault());
  logoEl.addEventListener("click", () => {
    if (logoClicks === 0) switchTab("inicio");
    logoClicks++;
    clearTimeout(logoClickTimer);
    logoClickTimer = setTimeout(() => { logoClicks = 0; }, 3000);
    if (logoClicks >= 5) {
      logoClicks = 0;
      openStatsModal();
    }
  });
}

document.addEventListener("keydown", (e) => {
  if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "e") {
    e.preventDefault();
    openStatsModal();
  }
});

async function openStatsModal() {
  let pin = sessionStorage.getItem("lumi_admin_pin");
  if (!pin) {
    pin = prompt("🔐 Ingresa el PIN de administrador de Lumi Glow:");
    if (!pin) return;
  }

  document.getElementById("statsModal").classList.add("open");
  document.getElementById("statsKpis").innerHTML = `<p style="text-align:center; width:100%;">⏳ Verificando PIN y descargando datos...</p>`;

  let logs = JSON.parse(localStorage.getItem("store_analytics") || "[]");

  if (CONFIG.workerApi) {
    try {
      const res = await fetch(`${CONFIG.workerApi}?tipo=analitica`, { headers: { "x-admin-pin": pin } });
      if (res.status === 401) {
        sessionStorage.removeItem("lumi_admin_pin");
        closeStatsModal();
        return alert("❌ PIN incorrecto. Acceso denegado.");
      }
      if (res.ok) {
        sessionStorage.setItem("lumi_admin_pin", pin);
        logs = await res.json();
      }
    } catch (err) {}
  }

  const clientesUnicos = new Set(logs.map(l => l.sesion)).size;
  const vistasProductos = logs.filter(l => l.paso === "pestana_productos").length;
  const detallesVistos = logs.filter(l => l.paso === "3_ver_detalle_producto").length;
  const agregadosCarrito = logs.filter(l => l.paso === "4_agregar_carrito").length;
  const carritosAbiertos = logs.filter(l => l.paso === "5_abrir_carrito").length;
  const pedidosEnviados = logs.filter(l => l.paso === "7_pedido_whatsapp_enviado").length;

  document.getElementById("statsKpis").innerHTML = `
    <div class="kpi-card" style="border-color: var(--accent);"><div class="kpi-num">${clientesUnicos}</div><div class="kpi-label">Clientes Únicos</div></div>
    <div class="kpi-card"><div class="kpi-num">${vistasProductos}</div><div class="kpi-label">Entraron a Catálogo</div></div>
    <div class="kpi-card"><div class="kpi-num">${detallesVistos}</div><div class="kpi-label">Abrieron Producto</div></div>
    <div class="kpi-card"><div class="kpi-num">${agregadosCarrito}</div><div class="kpi-label">Agregaron al Carrito</div></div>
    <div class="kpi-card"><div class="kpi-num">${carritosAbiertos}</div><div class="kpi-label">Vieron su Carrito</div></div>
    <div class="kpi-card"><div class="kpi-num">${pedidosEnviados}</div><div class="kpi-label">Pedidos WhatsApp</div></div>
  `;

  const statsPorProducto = {};
  logs.forEach(l => {
    const nombreLimpio = String(l.detalle || "").replace(/^\d+x\s/, "");
    if (l.paso === "3_ver_detalle_producto") {
      if (!statsPorProducto[nombreLimpio]) statsPorProducto[nombreLimpio] = { vistas: 0, carrito: 0 };
      statsPorProducto[nombreLimpio].vistas++;
    } else if (l.paso === "4_agregar_carrito") {
      if (!statsPorProducto[nombreLimpio]) statsPorProducto[nombreLimpio] = { vistas: 0, carrito: 0 };
      statsPorProducto[nombreLimpio].carrito++;
    }
  });

  const ranking = Object.entries(statsPorProducto).sort((a, b) => (b[1].vistas + b[1].carrito) - (a[1].vistas + a[1].carrito));
  document.getElementById("statsProducts").innerHTML = ranking.length === 0
    ? `<p style="color:#777;">Aún no hay clics registrados en productos.</p>`
    : ranking.map(([nombre, datos]) => `
        <div class="prod-stat-row">
          <span>${nombre}</span>
          <span>👁️ ${datos.vistas} vistas &nbsp;|&nbsp; 🛍️ <strong>${datos.carrito} al carrito</strong></span>
        </div>`).join("");

  const recientes = [...logs].reverse().slice(0, 30);
  document.getElementById("statsTableBody").innerHTML = recientes.map(l => {
    const hora = new Date(l.fecha).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    return `<tr><td>${hora}</td><td>${l.sesion}</td><td><strong>${l.paso}</strong></td><td>${l.detalle}</td></tr>`;
  }).join("");
}

function closeStatsModal() { document.getElementById("statsModal").classList.remove("open"); }
function clearAnalytics() {
  if (confirm("¿Seguro que deseas borrar el historial local de clics?")) {
    localStorage.removeItem("store_analytics");
    openStatsModal();
  }
}

// ================= CARGA DE CATÁLOGO Y BANNER =================
async function cargarCatalogoDesdeSheets() {
  const grid = document.getElementById("productGrid");
  grid.innerHTML = `<p style="text-align:center; grid-column: 1/-1; padding: 40px; color: #777;">✨ Cargando catálogo actualizado...</p>`;

  try {
    const res = await fetch(`${CONFIG.workerApi}?tipo=productos`);
    if (res.ok) {
      PRODUCTOS = await res.json();
      initFilters();
      renderProducts();
    } else {
      grid.innerHTML = `<p style="text-align:center; grid-column: 1/-1; color: #b91c1c;">No se pudo cargar el catálogo.</p>`;
    }
  } catch (err) {
    grid.innerHTML = `<p style="text-align:center; grid-column: 1/-1; color: #b91c1c;">Error de conexión con el servidor.</p>`;
  }
}

async function cargarBannerDesdeSheets() {
  try {
    const res = await fetch(`${CONFIG.workerApi}?tipo=banner`);
    if (!res.ok) return;
    const b = await res.json();
    const box = document.getElementById("promoBanner");

    if (b.activo === "SI" && box) {
      box.innerHTML = `
        <div class="promo-banner">
          <div>
            ${b.etiqueta ? `<span class="promo-badge">${b.etiqueta}</span>` : ""}
            <h3>${b.titulo}</h3>
            <p>${b.subtitulo}</p>
          </div>
          <button class="promo-btn" onclick="activarPromocion('${b.categoriaFiltro}')">Ver promoción</button>
        </div>`;
    }
  } catch (err) {}
}

function activarPromocion(cat) {
  trackEvent("clic_banner_promocional", cat);
  filterCategory(cat);
  document.getElementById("catalogTitle").scrollIntoView({ behavior: "smooth" });
}

document.getElementById("searchInput").addEventListener("input", (e) => {
  if (e.target.value.trim()) switchTab("productos");
  renderProducts();
});

trackEvent("0_visita_tienda", "Entró a la tienda");
updateCartUI();
switchTab("inicio");
cargarCatalogoDesdeSheets();
cargarBannerDesdeSheets();
