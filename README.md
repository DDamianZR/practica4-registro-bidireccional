# Práctica 4: Registro bidireccional de 8 bits

Registro de corrimiento de 8 bits que desplaza a la izquierda o a la derecha según la señal DIR, implementado en un **Arduino UNO**. Los ocho flip-flops D y los ocho multiplexores 2:1 viven en el sketch; el circuito físico son cuatro pulsadores, ocho LEDs y un potenciómetro.

**Simulador en línea:** https://ddamianzr.github.io/practica4-registro-bidireccional/

La página incluye la protoboard interactiva, el circuito lógico equivalente (flip-flops D con MUX 2:1, DIR, SL y SR), la tabla de estados, la carta de tiempos, la guía de conexiones imprimible, el sketch y las 10 preguntas del enunciado respondidas. Todo sale de un solo modelo (`src/modelo.js`).

## Funcionamiento

`Di = DIR'·Q(i−1) + DIR·Q(i+1)`, con `Q(−1) = SL` y `Q(8) = SR`.

| DIR | Sentido | Entra | Sale |
|---|---|---|---|
| 0 | Izquierda (hacia Q7) | SL por Q0 | Q7 |
| 1 | Derecha (hacia Q0) | SR por Q7 | Q0 |

Ejemplo, desde 00000000 con DIR = 0 y SL = 1, 0, 1, 1: `00000001`, `00000010`, `00000101`, `00001011`.

## Conexiones

| Pin | Va a | Nota |
|---|---|---|
| 2 | Botón CLK → GND | cada pulsación es un flanco |
| 3 | Botón DIR → GND | suelto = izquierda; presionado = derecha |
| 4 | Botón SR → GND | entrada serie a la derecha (entra por Q7) |
| 5 | Botón SL → GND | entrada serie a la izquierda (entra por Q0) |
| 6 a 13 | LEDs Q7 a Q0 | cada LED con 220 Ω a GND; Q0 comparte el LED "L" |
| A5 | Cursor del potenciómetro VEL | a la izquierda: reloj manual; al girarlo: automático |

El borrado es el botón RESET de la placa. La guía hoyo por hoyo está en la sección **Armado** de la página (botón *Imprimir guía*).

## Archivos

- `arduino/registro_bidireccional/registro_bidireccional.ino`: sketch. Monitor Serie a 9600 baudios: `P10110011` carga paralela, `I101` corre a la izquierda metiendo bits por SL, `D101` a la derecha por SR, `c` un pulso.
- `wokwi/diagram.json`: el mismo hardware para [Wokwi](https://wokwi.com/projects/new/arduino-uno).
- `src/`: modelo, hardware y contenido de la página. `kit/`: componentes comunes a las 10 prácticas (copia de [practicas-dsd](https://github.com/DDamianZR/practicas-dsd)).
- `tests/`: `npm test` (Node 20 o superior, sin dependencias).

## Pruebas

`npm test` verifica la ecuación de entrada en sus 2048 combinaciones, los dos sentidos, las entradas seriales, los límites (bit que sale, llenar y vaciar en 8 pulsos), los 256 estados, que el cableado dibujado sea eléctricamente correcto y que el sketch, compilado con g++ contra un Arduino simulado, produzca los mismos LEDs y el mismo Monitor Serie que el modelo de la página (se omite si no hay g++).

Para verlo en local: `npx serve .` o `python -m http.server` y abrir la dirección que indique (los módulos ES no cargan con `file://`).

Las otras prácticas: https://ddamianzr.github.io/practicas-dsd/
