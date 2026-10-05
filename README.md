# Registro de corrimiento bidireccional de 8 bits en barril

Simulador web de la práctica: 8 flip-flops D + 8 multiplexores 2:1 conectados en barril (rotación), con la misma lógica y mensajes de monitor serie que `registro_bidireccional_8bits.ino`.

En línea: https://ddamianzr.github.io/Practica-4/

**Uso:** elige el sentido de giro con DIR (0 = izquierda, Q7 vuelve a entrar en Q0; 1 = derecha, Q0 vuelve a entrar en Q7) y da flancos con CLK. Arranca en `00000001`; para otro patrón usa la carga paralela. Incluye vista de protoboard, circuito lógico vivo, carta de tiempos, carga paralela (`P10110011`), reloj automático y la demo de relojes desfasados (P9).

**Atajos:** Espacio = CLK · C = CLR (mientras se mantiene) · D / A = alternar DIR / AUTO.

**Local:** `python -m http.server` en la raíz del repositorio y abrir http://localhost:8000 (los módulos ES no cargan desde `file://`).

**Test:** `node test/registro.test.js`
