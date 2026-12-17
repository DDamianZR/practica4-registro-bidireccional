// Montaje físico: de esta descripción salen el dibujo de la protoboard, la guía pin a pin,
// la tabla de pines y wokwi/diagram.json.
import { crearHW } from '../kit/hw.js';

const b = crearHW()
  .pot('VEL', { col: 1, pin: 'A5', etiqueta: 'VEL (velocidad del reloj)', corto: 'VEL', nota: 'A la izquierda: reloj manual. Al girarlo: reloj automático' })
  .boton('CLK', { col: 9, pin: 'D2', etiqueta: 'CLK', color: 'amarillo', cable: 'amarillo', tecla: 'c', nota: 'Reloj: cada pulsación es un flanco' })
  .boton('DIR', { col: 14, pin: 'D3', etiqueta: 'DIR', color: 'blanco', cable: 'blanco', tecla: 'd', modo: 'nivel', nota: 'Suelto = 0 = izquierda; presionado = 1 = derecha' })
  .boton('SR', { col: 19, pin: 'D4', etiqueta: 'SR', color: 'verde', cable: 'verde', tecla: 'e', modo: 'nivel', nota: 'Entrada serie al correr a la derecha (entra por Q7)' })
  .boton('SL', { col: 24, pin: 'D5', etiqueta: 'SL', color: 'azul', cable: 'azul', tecla: 'i', modo: 'nivel', nota: 'Entrada serie al correr a la izquierda (entra por Q0)' });
const cables = ['naranja', 'violeta', 'gris', 'cafe', 'rosa', 'turquesa', 'naranja', 'violeta'];
for (let k = 0; k < 8; k++) {
  const i = 7 - k; // de izquierda a derecha: Q7 ... Q0
  b.led(`Q${i}`, { col: 29 + 3 * k, pin: `D${6 + k}`, color: 'rojo', cable: cables[k],
    nota: i === 7 ? 'Extremo izquierdo: aquí entra SR y sale el bit al correr a la izquierda' : i === 0 ? 'Extremo derecho (comparte el LED "L" de la placa): aquí entra SL' : 'HIGH = encendido' });
}
export const hw = b.fin();
