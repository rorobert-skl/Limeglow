// Armamos la URL de tu Worker por partes para que nunca se corte
const WORKER_SUBDOMINIO = "lumi-glow-api.rorobert.workers"; // <-- Cambia por el subdominio de tu Worker
const WORKER_URL = "https://" + WORKER_SUBDOMINIO + ".workers.dev";

const CONFIG = {
  telefonoWhatsApp: "526640000000", // <-- Pon tu número real de WhatsApp
  metaEnvioGratis: 899,
  cupones: {
    "LUMI10": 0.10,
    "PRIMERACOMPRA": 0.15
  },
  workerApi: WORKER_URL
};

// Se llenará automáticamente desde Google Sheets al abrir la página
let PRODUCTOS = [];

