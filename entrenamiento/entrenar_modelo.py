# =============================================================
#  Chef Katty · Entrenamiento del modelo y exportación a la web
#  Se puede correr en Google Colab (como una celda) o en VS Code.
#  En VS Code, primero instala las librerías una sola vez en la Terminal:
#      pip install pandas scikit-learn
#  Resultado: el archivo modelo.json que usa la página web.
# =============================================================
import json, re, sys, unicodedata
from pathlib import Path

# Para que los emojis se puedan imprimir en la terminal de Windows
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8")
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression


def limpiar(texto):
    texto = texto.lower()                                     # todo en minúsculas
    texto = unicodedata.normalize("NFD", texto)               # separa las tildes de las letras
    texto = "".join(l for l in texto if unicodedata.category(l) != "Mn")   # quita las tildes
    texto = re.sub(r"[^a-z0-9ñ ]", " ", texto)                # quita emojis y signos
    texto = re.sub(r"\s+", " ", texto).strip()               # quita espacios repetidos
    return texto


# 0. ¿Dónde están los archivos?
#    En VS Code: este archivo está en chef-sola/entrenamiento, los datos en chef-sola/datos
#    y modelo.json se guarda en chef-sola (al lado de index.html).
#    En Colab: todo está en la misma carpeta.
try:
    PROYECTO = Path(__file__).resolve().parent.parent
    ARCHIVO_DATOS = PROYECTO / "datos" / "mensajes_tortas.csv"
    ARCHIVO_MODELO = PROYECTO / "modelo.json"
    ARCHIVO_MODELO_JS = PROYECTO / "modelo.js"
except NameError:   # en Colab no existe __file__
    ARCHIVO_DATOS = Path("mensajes_tortas.csv")
    ARCHIVO_MODELO = Path("modelo.json")
    ARCHIVO_MODELO_JS = Path("modelo.js")

# 1. Leer los mensajes
datos = pd.read_csv(ARCHIVO_DATOS)
X = datos["mensaje"].apply(limpiar)
y = datos["tipo"]

# 2. Entrenar con TODOS los mensajes (las pruebas ya se hicieron en el notebook)
vectorizador = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))   # pedacitos de 3 a 5 letras
X_num = vectorizador.fit_transform(X)
modelo = LogisticRegression(C=10, max_iter=1000)
modelo.fit(X_num, y)

# 3. Guardar lo que aprendió en un archivo que entiende JavaScript
vocabulario = {pedacito: int(i) for pedacito, i in vectorizador.vocabulary_.items()}
exportar = {
    "ngram": [3, 5],
    "clases": list(modelo.classes_),
    "vocabulario": vocabulario,
    "idf": [round(float(v), 6) for v in vectorizador.idf_],
    "pesos": [[round(float(v), 6) for v in fila] for fila in modelo.coef_],
    "sesgo": [round(float(v), 6) for v in modelo.intercept_],
}
with open(ARCHIVO_MODELO, "w", encoding="utf-8") as f:
    json.dump(exportar, f, ensure_ascii=False)

# El mismo modelo como script (modelo.js): así index.html funciona aunque se abra
# con doble clic, sin servidor (el navegador bloquea leer modelo.json desde el disco).
with open(ARCHIVO_MODELO_JS, "w", encoding="utf-8") as f:
    f.write("// Archivo generado por entrenamiento/entrenar_modelo.py. No editar a mano.\n")
    f.write("window.MODELO_DATOS = ")
    json.dump(exportar, f, ensure_ascii=False)
    f.write(";\n")

print(f"✅ modelo.json creado en {ARCHIVO_MODELO}: {len(vocabulario)} pedacitos de palabras, {len(modelo.classes_)} tipos de mensaje")

# 4. (Solo en Colab) descargar el archivo al computador
try:
    from google.colab import files
    files.download("modelo.json")
    files.download("modelo.js")
except ImportError:
    pass
