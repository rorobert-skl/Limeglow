const CONFIG = {
  telefonoWhatsApp: "526646660011",
  metaEnvioGratis: 1599,
  cupones: {
    "LUMI10": 0.10,
    "PRIMERACOMPRA": 0.15
  },
  webhookAnalitica: "https://script.google.com/macros/s/AKfycbwZrqUrsxneudx3ehLtdMT-MwzLzXIiw4waImrZUFRImMBw6v5m6cYh91Mip9WrL88shg/exec"
};

const PRODUCTOS = [
  {
    id: 1,
    nombre: "TOCOBO – Aceite Labial Voluminizador Berry Brandy",
    categoria: "Labios",
    precio: 200,
    precioAnterior: 220,
    stock: 3,
    img: "img/prod-1.png",
    descripcion: "Aceite labial nutritivo con efecto gloss brillante y un sutil tono baya. Formulado con aceites botánicos que hidratan profundamente los labios secos, aportando volumen natural y suavidad sin sensación pegajosa."
  },
  {
    id: 2,
    nombre: "TOCOBO – Aceite Labial Voluminizador Cherry Ade",
    categoria: "Labios",
    precio: 200,
    precioAnterior: 220,
    stock: 3,
    img: "img/prod-2.png",
    descripcion: "Gloss en aceite con extracto de cereza que revitaliza y da un acabado jugoso tipo cristal. Ideal para usar solo o encima de tu tinta favorita para mantener los labios protegidos e hidratados todo el día."
  },
  {
    id: 3,
    nombre: "Sérum Hidratante Ácido Hialurónico 50ml",
    categoria: "Serum",
    precio: 340,
    precioAnterior: 400,
    stock: 5,
    img: "img/prod-3.png",
    descripcion: "Suero facial ligero de rápida absorción con múltiples pesos moleculares de ácido hialurónico. Retiene la humedad en las capas profundas de la piel, rellenando líneas finas y dejando un acabado luminoso y saludable."
  },
  {
    id: 4,
    nombre: "Protector Solar en Barra FPS 50+ PA++++",
    categoria: "Protector Solar",
    precio: 380,
    precioAnterior: 0,
    stock: 2,
    img: "img/prod-4.png",
    descripcion: "Protector solar coreano en formato barra de acabado sedoso y transparente. No deja rastro blanco ni sensación grasosa, facilitando su reaplicación sobre el maquillaje en cualquier momento del día."
  },
  {
    id: 5,
    nombre: "Limpiador Facial Espumoso Suave",
    categoria: "Limpiador facial",
    precio: 250,
    precioAnterior: 0,
    stock: 8,
    img: "img/prod-5.png",
    descripcion: "Limpiador en espuma cremosa con pH balanceado que elimina impurezas, exceso de grasa y restos de protector solar sin resecar ni tirar de la piel. Apto para todo tipo de pieles, incluso sensibles."
  },
  {
    id: 6,
    nombre: "Kit Rutina Glow Completo (3 Pasos)",
    categoria: "Kits",
    precio: 890,
    precioAnterior: 1050,
    stock: 2,
    img: "img/prod-6.png",
    descripcion: "Set esencial de skincare coreano que incluye limpiador suave, sérum hidratante y protector solar. Diseñado para limpiar, hidratar y proteger tu rostro diariamente logrando el efecto 'glass skin'."
  }
];
