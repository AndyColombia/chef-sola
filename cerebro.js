// =============================================================
//  Chef Katty · Cerebro (NLP)
//  Hace en el navegador lo mismo que hicimos en Colab:
//  limpiar → TF-IDF → regresión logística → extraer datos → responder
// =============================================================

const NOMBRE_CHEF = "Chef Katty";
const NEGOCIO = "Lindos Detalles";
const UMBRAL_CONFIANZA = 0.35;   // por debajo de esto, la chef no adivina
const WHATSAPP = "573506754398";  // número del equipo (con indicativo de Colombia, sin + ni espacios)

// Si la chef ofreció pasar con una persona, aquí guarda la pregunta del cliente
// para enviarla escrita por WhatsApp si el cliente dice que sí.
let preguntaPendiente = null;

// Enlace que abre WhatsApp con el mensaje ya escrito (lo envía el cliente, no la chef)
function enlaceWhatsApp(pregunta) {
  let texto = `Hola ${NEGOCIO}, vengo de la ${NOMBRE_CHEF}.`;
  if (pregunta) texto += ` Mi pregunta es: "${pregunta}"`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
}

function botonWhatsApp(pregunta) {
  return `<br><a class="boton-whatsapp" href="${enlaceWhatsApp(pregunta)}" target="_blank" rel="noopener">💬 Hablar por WhatsApp</a>`;
}

let MODELO = null;   // se llena con modelo.json

// 1. Limpiar el texto (igual que la función limpiar() de Python)
function limpiar(texto) {
  return texto
    .toLowerCase()
    .normalize("NFD").replace(/\p{Mn}/gu, "")   // quita las tildes
    .replace(/[^a-z0-9ñ ]/g, " ")               // quita emojis y signos
    .replace(/\s+/g, " ")
    .trim();
}

// 2. Convertir el texto en números con TF-IDF (igual que TfidfVectorizer(analyzer="char_wb"))
//    La chef lee "pedacitos" de 3 a 5 letras dentro de cada palabra: así entiende que
//    "cámbienme", "cambiar" y "cambio" se parecen, porque comparten "camb".
function pedacitos(textoLimpio) {
  const [minimo, maximo] = MODELO.ngram;
  const lista = [];
  for (const palabra of textoLimpio.split(" ").filter(Boolean)) {
    const p = " " + palabra + " ";
    for (let n = minimo; n <= maximo; n++) {
      let inicio = 0;
      lista.push(p.slice(inicio, inicio + n));
      while (inicio + n < p.length) { inicio++; lista.push(p.slice(inicio, inicio + n)); }
      if (inicio === 0) break;   // la palabra es más corta que el pedacito
    }
  }
  return lista;
}

function aNumeros(textoLimpio) {
  const conteo = {};
  for (const t of pedacitos(textoLimpio)) {
    const indice = MODELO.vocabulario[t];
    if (indice !== undefined) conteo[indice] = (conteo[indice] || 0) + 1;
  }
  const vector = {};
  let norma = 0;
  for (const [i, c] of Object.entries(conteo)) {
    vector[i] = c * MODELO.idf[i];
    norma += vector[i] ** 2;
  }
  norma = Math.sqrt(norma) || 1;
  for (const i in vector) vector[i] /= norma;
  return vector;
}

// 3. Clasificar con la regresión logística: devuelve el tipo y la confianza
function clasificar(mensaje) {
  const vector = aNumeros(limpiar(mensaje));
  const puntajes = MODELO.pesos.map((fila, k) => {
    let s = MODELO.sesgo[k];
    for (const i in vector) s += fila[i] * vector[i];
    return s;
  });
  const maximo = Math.max(...puntajes);
  const exps = puntajes.map(p => Math.exp(p - maximo));
  const total = exps.reduce((a, b) => a + b, 0);
  const probabilidades = exps.map(e => e / total);
  const mejor = probabilidades.indexOf(Math.max(...probabilidades));
  return { tipo: MODELO.clases[mejor], confianza: probabilidades[mejor], probabilidades };
}

// 4. Extraer producto, tamaño, fecha y domicilio (reglas)
const PRODUCTOS = {
  "torta envinada con frutos secos": ["frutos secos", "envinada rectangular"],
  "torta de ciruela envinada": ["envinada", "ciruela"],
  "flan navideño": ["flan"],
  "torta de 3 leches": ["3 leches", "tres leches"],
  "torta de chocolate": ["chocolate", "milky way", "snickers"],
  "torta de maracuyá": ["maracuya"],
  "botella navideña": ["botella", "sabajon", "ponche"],
  "ancheta": ["ancheta"],
  "merengón": ["merengon"],
};
const TAMANOS = ["media libra", "1 libra", "libra", "para 10 personas", "para 15 personas", "para 20 personas",
  "pequena", "mediana", "grande", "familiar", "individual", "750 ml"];
const FECHAS = /(\d{1,2} de diciembre|el \d{1,2}|nochebuena|manana|lunes|martes|miercoles|jueves|viernes|sabado|domingo)/;

function extraer(mensaje) {
  const t = limpiar(mensaje);
  const producto = Object.keys(PRODUCTOS).find(p => PRODUCTOS[p].some(k => t.includes(k))) || null;
  const tamano = TAMANOS.find(m => t.includes(m)) || null;
  const f = t.match(FECHAS);
  let domicilio = null;
  if (/recoj|recog|paso a|paso por/.test(t)) domicilio = "no (lo recoge)";
  else if (/domicilio|manda|envi|entregar en|llev/.test(t)) domicilio = "sí";
  return { producto, "tamaño": tamano, fecha: f ? f[0].replace("el ", "") : null, domicilio };
}

// 5. Decidir la respuesta y el ánimo de la chef
function responder(mensaje) {
  const t = limpiar(mensaje);

  // a) ¿Está contestando a "¿Quieres hablar con una persona?"
  if (preguntaPendiente !== null) {
    const pregunta = preguntaPendiente;
    preguntaPendiente = null;
    const corto = t.split(" ").length <= 4;
    if (corto && /^(si+|sip|claro|dale|ok|okay|bueno|listo|de una|por favor|porfa|va)\b/.test(t)) {
      return { tipo: "hablar con una persona", animo: "feliz", confianza: null,
        texto: "¡Listo! 💁‍♀️ Toca el botón para escribirle al equipo por WhatsApp. Tu pregunta ya va escrita, solo dale enviar." + botonWhatsApp(pregunta) };
    }
    if (corto && /^(no+|nop|nel|asi esta bien|tranquila|despues)\b/.test(t)) {
      return { tipo: "otro", animo: "feliz", confianza: null,
        texto: "¡Está bien! 😊 Si necesitas algo más, aquí estoy: pedidos, precios o domicilios." };
    }
    // si escribe otra cosa, se atiende como un mensaje nuevo
  }

  // b) El cliente pide directamente hablar con una persona
  if (/(hablar|comunicar|comuniqu|contactar|atienda|pasar).*(persona|humano|asesor|alguien|equipo|duena)|\basesor|\bhumano/.test(t)) {
    return { tipo: "hablar con una persona", animo: "feliz", confianza: null,
      texto: `¡Claro! 💁‍♀️ Toca el botón para escribirle al equipo de ${NEGOCIO} por WhatsApp.` + botonWhatsApp(null) };
  }

  const { tipo, confianza } = clasificar(mensaje);

  // c) Preguntas de horario: el modelo no las aprendió (no había ejemplos), así que
  //    no adivina y ofrece pasar con una persona
  const esHorario = /(a que hora|horario|abren|cierran|abierto|atienden)/.test(t) && tipo !== "pedido";

  if (confianza < UMBRAL_CONFIANZA || esHorario) {
    preguntaPendiente = mensaje;
    return { tipo: "no estoy segura", animo: "pensativa", confianza, ofrecerPersona: true,
      texto: `Mmm… no estoy segura de haberte entendido 🤔. ¿Quieres que te comunique con una persona del equipo de ${NEGOCIO}?` };
  }

  let texto, animo;
  if (tipo === "pedido") {
    const d = extraer(mensaje);
    const etiquetas = { producto: "Producto", "tamaño": "Tamaño", fecha: "Fecha", domicilio: "Domicilio" };
    const lineas = Object.entries(d).filter(([, v]) => v).map(([k, v]) => `• ${etiquetas[k]}: <b>${v}</b>`);
    const faltan = Object.entries(d).filter(([, v]) => !v).map(([k]) => k);
    texto = "¡Con mucho gusto! 🎂 Anoté tu pedido:<br>" + lineas.join("<br>");
    if (faltan.length) texto += `<br><br>Solo me falta saber: <b>${faltan.join(", ")}</b>.`;
    animo = "feliz";
  } else if (tipo === "precio") {
    texto = "¡Claro! 💕 Te comparto nuestro catálogo con todos los precios. ¿Qué producto se te antoja?"; animo = "feliz";
  } else if (tipo === "domicilio") {
    texto = "¡Sí hacemos domicilios! 🚚 Cuéntame el barrio y te digo el valor del envío."; animo = "feliz";
  } else if (tipo === "cambio") {
    texto = "Entendido ✏️. Ya le aviso al equipo para ajustar tu pedido y te confirmamos."; animo = "atenta";
  } else if (tipo === "otro") {
    if (/^(hola+|buenas?|buen dia|buenos dias|buenas tardes|buenas noches|como estan| )+$/.test(t)) {
      texto = "¡Hola! 😊 Puedo tomar tu pedido, darte precios o contarte de los domicilios. ¿Qué necesitas?"; animo = "feliz";
    } else {
      preguntaPendiente = mensaje;
      texto = `Para eso es mejor que te atienda una persona del equipo de ${NEGOCIO} 💁‍♀️. ¿Quieres que te comunique?`; animo = "atenta";
      return { tipo, animo, confianza, texto, ofrecerPersona: true };
    }
  } else {  // opinión
    if (/no me gusto|seca|desabrid|tarde|aplastad|muy dulce/.test(t)) {
      texto = "Lamento mucho que no haya sido perfecto 😔. Gracias por contarnos, vamos a mejorar."; animo = "apenada";
    } else {
      texto = `¡Qué alegría leerte! 🥰 Gracias por preferir ${NEGOCIO}.`; animo = "feliz";
    }
  }
  return { tipo, animo, confianza, texto };
}

// Para poder probar el cerebro fuera del navegador (Node.js)
if (typeof module !== "undefined") module.exports = { limpiar, clasificar, extraer, responder, enlaceWhatsApp, cargar: m => (MODELO = m) };
