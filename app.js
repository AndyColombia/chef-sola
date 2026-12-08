// =============================================================
//  Chef Katty · Chat (lo que se ve en pantalla)
// =============================================================

const chat = document.getElementById("chat");
const caja = document.getElementById("caja");
const formulario = document.getElementById("formulario");
const NOMBRE_TIPO = { pedido: "pedido", precio: "precio", domicilio: "domicilio", cambio: "cambio de pedido", opinion: "opinión", otro: "otro", "no estoy segura": "no estoy segura", "hablar con una persona": "hablar con una persona" };
const EMOJI = { feliz: "😊", atenta: "📝", apenada: "😔", pensativa: "🤔" };

// Evita que el texto del cliente se interprete como HTML
function seguro(texto) {
  const d = document.createElement("div");
  d.textContent = texto;
  return d.innerHTML;
}

function bajar() { chat.scrollTop = chat.scrollHeight; }

function mensajeCliente(texto) {
  chat.insertAdjacentHTML("beforeend",
    `<div class="fila cliente"><div class="burbuja">${seguro(texto)}</div></div>`);
  bajar();
}

function mensajeChef(r, mostrarEtiqueta = true) {
  const confianza = r.confianza === null || r.confianza === undefined
    ? "respuesta por regla" : `confianza ${Math.round(r.confianza * 100)} %`;
  const etiqueta = mostrarEtiqueta
    ? `<div class="etiqueta">Tipo detectado: ${NOMBRE_TIPO[r.tipo] || r.tipo} · ${confianza}</div>` : "";
  const botones = r.ofrecerPersona
    ? `<div class="respuestas-rapidas"><button>Sí, por favor</button><button>No, gracias</button></div>` : "";
  chat.insertAdjacentHTML("beforeend",
    `<div class="fila">
       <img class="avatar ${r.animo}" src="img/chef_cara.png" alt="Chef Katty ${r.animo}">
       <div><div class="burbuja chefb"><span class="nombre">${NOMBRE_CHEF}</span> ${EMOJI[r.animo]}<br>${r.texto}</div>${botones}${etiqueta}</div>
     </div>`);
  bajar();
}

function escribiendo() {
  chat.insertAdjacentHTML("beforeend",
    `<div class="fila" id="escribiendo">
       <img class="avatar" src="img/chef_cara.png" alt="">
       <div class="burbuja chefb escribiendo"><span></span><span></span><span></span></div>
     </div>`);
  bajar();
}

function enviar(texto) {
  texto = texto.trim();
  if (!texto || !MODELO) return;
  mensajeCliente(texto);
  caja.value = "";
  escribiendo();
  setTimeout(() => {                       // una pausa corta para que parezca que piensa
    document.getElementById("escribiendo").remove();
    mensajeChef(responder(texto));
  }, 700);
}

formulario.addEventListener("submit", e => { e.preventDefault(); enviar(caja.value); });
// Botones "Sí, por favor" / "No, gracias": responden como si el cliente lo escribiera
chat.addEventListener("click", e => {
  const b = e.target.closest(".respuestas-rapidas button");
  if (!b) return;
  document.querySelectorAll(".respuestas-rapidas").forEach(d => d.remove());
  enviar(b.textContent);
});
document.querySelectorAll("#sugerencias button").forEach(b => b.addEventListener("click", () => enviar(b.textContent)));

// Cargar el modelo entrenado y saludar.
// Primero se usa modelo.js (funciona aunque se abra index.html con doble clic);
// si no está, se intenta leer modelo.json (necesita servidor o GitHub Pages).
const cargarModelo = window.MODELO_DATOS
  ? Promise.resolve(window.MODELO_DATOS)
  : fetch("modelo.json").then(r => r.json());

cargarModelo
  .then(m => {
    MODELO = m;
    mensajeChef({ animo: "feliz", texto:
      `¡Hola! Soy ${NOMBRE_CHEF}, la asistente virtual de ${NEGOCIO} 🎂. ` +
      "Soy un programa automático: si necesitas hablar con una persona, solo dímelo. ¿En qué te ayudo?" }, false);
    caja.focus();
  })
  .catch(() => mensajeChef({ animo: "pensativa", texto:
    "No pude cargar mi cerebro (modelo.json) 😅. Si abriste el archivo directo desde tu computador, " +
    "súbelo a GitHub Pages o ábrelo con un servidor local." }, false));
