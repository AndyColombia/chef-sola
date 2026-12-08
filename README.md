# 🎂 Chef Katty: asistente virtual de pedidos con NLP

**Chef Katty** es un chatbot con forma de pastelera animada que atiende los mensajes de los clientes de **Lindos Detalles**, un emprendimiento familiar de tortas y anchetas. Lee cada mensaje, reconoce qué quiere el cliente, anota los datos del pedido y responde con una animación según su estado de ánimo.

👉 **Pruébala aquí:** https://andycolombia.github.io/chef-sola/

![Captura del chat con la Chef Katty](img/captura.png)

## ¿Qué hace?

| El cliente escribe… | La chef entiende… | Y responde… |
|---|---|---|
| "quiero una envinada de 1 libra pa el 24 con domicilio" | **Pedido** | Anota producto, tamaño, fecha y domicilio 😊 |
| "cuánto vale la ancheta?" | **Precio** | Ofrece el catálogo 😊 |
| "hacen domicilios a suba?" | **Domicilio** | Pregunta el barrio 😊 |
| "mejor cámbienme el flan por una de 3 leches" | **Cambio** | Avisa al equipo 📝 |
| "la torta llegó aplastada" | **Opinión** | Pide disculpas 😔 |
| "hola buenas tardes" | **Otro** (saludo) | Saluda y cuenta en qué ayuda 😊 |
| "aceptan tarjeta?" | **Otro** | Ofrece pasar con una persona por WhatsApp 📝 |
| "a qué hora abren?" | *No está segura* | Ofrece pasar con una persona por WhatsApp 🤔 |
| "sí" (después de la oferta) | *Regla* | Muestra el botón **💬 Hablar por WhatsApp** con la pregunta ya escrita |
| "quiero hablar con una persona" | *Regla* | Muestra el botón de WhatsApp de una vez |

## ¿Cómo funciona?

```
Mensaje → Limpieza → TF-IDF → Regresión logística → ¿Confianza ≥ 35 %?
                                                     ├─ Sí → Extrae datos → Responde con animación
                                                     └─ No → ¿Quieres hablar con una persona? → Sí → WhatsApp
```

1. **Limpieza del texto:** minúsculas, sin tildes, sin emojis ni signos.
2. **TF-IDF por pedacitos de palabras:** convierte el mensaje en números usando trozos de 3 a 5 letras. Así reconoce que "cámbienme", "cambiar" y "cambio" se parecen.
3. **Regresión logística:** clasifica el mensaje en una de seis intenciones (pedido, precio, domicilio, cambio, opinión u otro) y da su nivel de confianza. Se eligió frente a Naive Bayes porque fue más precisa y estable (F1 de 0,98 en validación cruzada, frente a 0,91).
4. **Extracción de información:** diccionarios y expresiones regulares para encontrar el producto, el tamaño, la fecha y el domicilio.
5. **Respuesta animada:** la chef se mueve según su ánimo: feliz, atenta, apenada o pensativa.
6. **Pasar con una persona:** si no está segura, si es una pregunta que no aprendió (como el horario) o si el cliente lo pide, ofrece hablar con el equipo. Si el cliente dice que sí, aparece un botón que abre WhatsApp con su pregunta ya escrita. El número está en `cerebro.js` (`WHATSAPP`).

El modelo se entrenó en **Python (scikit-learn)** y se exportó a `modelo.json`. La página repite los mismos cálculos en **JavaScript**, así que funciona directamente en el navegador, sin servidor.

## Estructura del proyecto

```
chef-sola/
├── index.html              ← la página del chat
├── estilos.css             ← diseño y animaciones de la chef
├── cerebro.js              ← NLP: limpieza, TF-IDF, clasificación, extracción, respuestas
├── app.js                  ← lo que se ve en pantalla (mensajes, "escribiendo…")
├── modelo.json             ← lo que aprendió el modelo (vocabulario y pesos)
├── modelo.js               ← el mismo modelo como script (para abrir la página con doble clic)
├── requirements.txt        ← librerías de Python para entrenar
├── img/                    ← imágenes de la chef
├── datos/
│   ├── mensajes_tortas.csv ← 488 mensajes simulados para entrenar
│   └── mensajes_nuevos.csv ← 32 mensajes nuevos para la prueba final
└── entrenamiento/
    ├── Chef_Katty_NLP.ipynb ← notebook de Google Colab con todo el análisis
    └── entrenar_modelo.py  ← entrena el modelo y crea modelo.json
```

## Resultados

| Prueba | Resultado |
|---|---|
| Examen (98 mensajes, 20 %) | 98 % de acierto |
| Validación cruzada (5 rondas) | F1 = 0,98 ± 0,02 |
| Mensajes nuevos escritos a mano (32) | 97 % de acierto (la primera versión, con palabras completas, tenía 73 %) |
| Extracción del producto | 100 % |

El principal límite sigue siendo que los datos son simulados: con clientes reales el acierto seguramente sería menor.

## Volver a entrenar la chef

En Google Colab, la celda 16 del notebook crea `modelo.json`. En VS Code (terminal PowerShell, dentro de la carpeta del proyecto):

```
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python entrenamiento/entrenar_modelo.py
```

El script crea `modelo.json` y `modelo.js`. El notebook `entrenamiento/Chef_Katty_NLP.ipynb` también se puede correr completo en VS Code (kernel: el `.venv` del proyecto); usa los archivos de `datos/` e `img/` sin tener que subirlos.

## Abrir la página en el computador

- **Lo más fácil:** doble clic en `index.html` (funciona gracias a `modelo.js`).
- **Con servidor local:** `python -m http.server 8000` y abrir <http://localhost:8000>. En VS Code también sirve la extensión *Live Server*.

## Limitaciones y ética

- Entrenado con **mensajes simulados**: no se usaron datos reales de clientes.
- La chef **se presenta como asistente automático** y, si no está segura, pasa la conversación a una persona.
- Es un **prototipo**: no guarda pedidos. La página no envía ni almacena los mensajes; el botón de WhatsApp solo abre el chat con el mensaje escrito y es el cliente quien decide enviarlo.

## Equipo

Proyecto de la materia **Inteligencia Artificial** (NRC 66095), Universidad Piloto de Colombia. **Grupo 12:**

- Cindy Andrea Correa Sánchez
- Gabriel Ricardo Hayes Espejo
- Diego Alexander Forero Vargas

Docente: Luis Guillermo M. · Diciembre de 2026
