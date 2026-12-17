// Guiones que se ejecutan igual en el modelo de la página y en el sketch compilado.
const clk = (n) => Array.from({ length: n }, () => ['pulsar', 'CLK']);
export const escenarios = [
  { nombre: 'a la izquierda metiendo 1011 por SL', pasos: [
    ['presionar', 'SL'], ...clk(1), ['soltar', 'SL'], ...clk(1), ['presionar', 'SL'], ...clk(2), ['soltar', 'SL'], ...clk(5) ] },
  { nombre: 'a la derecha metiendo unos por SR y de regreso a la izquierda', pasos: [
    ['presionar', 'DIR'], ['presionar', 'SR'], ...clk(3), ['soltar', 'SR'], ...clk(2), ['soltar', 'DIR'], ...clk(4),
    ['presionar', 'DIR'], ...clk(9) ] },
  { nombre: 'reloj automático con el potenciómetro en los dos sentidos', pasos: [
    ['presionar', 'SL'], ['pot', 'VEL', 1023], ['esperar', 280], ['soltar', 'SL'], ['esperar', 160], ['presionar', 'DIR'], ['esperar', 240],
    ['pot', 'VEL', 0], ['esperar', 600], ['soltar', 'DIR'], ['pot', 'VEL', 500], ['esperar', 2600], ...clk(1) ] },
  { nombre: 'órdenes por el monitor serie y reinicio', pasos: [
    ['enviar', 'P10110011'], ['enviar', 'I101'], ['enviar', 'D11'], ['enviar', 'c'], ['enviar', 'p00011000'], ['enviar', 'i0d0'],
    ['enviar', 'P1010'], ['enviar', '111'], ['presionar', 'DIR'], ['enviar', 'cc'], ['enviar', 'I1'], ['soltar', 'DIR'],
    ['reiniciar'], ['enviar', 'I1'], ...clk(1) ] },
];
