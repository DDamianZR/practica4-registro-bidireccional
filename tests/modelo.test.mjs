import assert from 'node:assert/strict';
import { test } from 'node:test';
import { crearSim, filasTabla, tramosCarta } from '../kit/sim.js';
import { modelo, siguiente, entradaD, correr, valor, deTexto, q7a0 } from '../src/modelo.js';

const bitsDe = (v) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (v >> i) & 1);

test('ecuación de entrada Di = DIR\'·Q(i-1) + DIR·Q(i+1) en las 2048 combinaciones', () => {
  for (let v = 0; v < 256; v++) for (const dir of [0, 1]) for (const sl of [0, 1]) for (const sr of [0, 1]) {
    const q = bitsDe(v);
    const s = siguiente(q, dir, sl, sr);
    for (let i = 0; i < 8; i++) {
      const izq = i > 0 ? q[i - 1] : sl; const der = i < 7 ? q[i + 1] : sr;
      assert.equal(s[i], ((dir ^ 1) & izq) | (dir & der));
      assert.equal(entradaD(q, i, dir, sl, sr), s[i]);
    }
    // Como número: a la izquierda es multiplicar por 2 y a la derecha dividir entre 2.
    assert.equal(valor(s), dir ? (v >> 1) | (sr << 7) : ((v << 1) & 0xff) | sl);
  }
});
test('a la izquierda (DIR = 0) el bit entra por Q0 desde SL y sale por Q7', () => {
  assert.equal(correr('00000000', ['I1', 'I0', 'I1', 'I1']), '00001011');
  assert.equal(correr('10000000', ['I0']), '00000000');
});
test('a la derecha (DIR = 1) el bit entra por Q7 desde SR y sale por Q0', () => {
  assert.equal(correr('00000000', ['D1', 'D0', 'D1', 'D1']), '11010000');
  assert.equal(correr('00000001', ['D0']), '00000000');
});
test('ida y vuelta: correr k a la izquierda y k a la derecha regresa el dato si no salió ningún 1', () => {
  assert.equal(correr('00011000', ['I0', 'I0', 'I0', 'D0', 'D0', 'D0']), '00011000');
  assert.equal(correr('00011000', ['I0', 'I0', 'I0', 'I0', 'D0', 'D0', 'D0', 'D0']), '00001000'); // el 1 de más arriba se perdió
});
test('límites: 8 pulsos llenan o vacían el registro por cualquiera de los dos lados', () => {
  assert.equal(correr('00000000', Array(8).fill('I1')), '11111111');
  assert.equal(correr('00000000', Array(8).fill('D1')), '11111111');
  assert.equal(correr('11111111', Array(8).fill('I0')), '00000000');
  assert.equal(correr('11111111', Array(8).fill('D0')), '00000000');
});
test('el registro puede guardar los 256 estados (carga paralela por Serial)', () => {
  const sim = crearSim(modelo);
  for (let v = 0; v < 256; v++) {
    sim.enviar(`P${v.toString(2).padStart(8, '0')}`);
    assert.equal(sim.senales().PAR, v);
  }
});
test('el orden de los LEDs: Q7 en D6 ... Q0 en D13', () => {
  const sim = crearSim(modelo);
  sim.enviar('P10000001');
  const p = sim.salidas().pines;
  assert.deepEqual([p.D6, p.D7, p.D8, p.D9, p.D10, p.D11, p.D12, p.D13], [1, 0, 0, 0, 0, 0, 0, 1]);
  assert.deepEqual(deTexto('10000001'), [1, 0, 0, 0, 0, 0, 0, 1]);
  assert.equal(q7a0([1, 1, 0, 0, 0, 0, 0, 0]), '00000011');
});
test('órdenes por el monitor serie: I y D corren metiendo bits; una carga incompleta se ignora', () => {
  const sim = crearSim(modelo);
  sim.enviar('I1011');
  assert.equal(q7a0(sim.est.q), '00001011');
  sim.enviar('D1');
  assert.equal(q7a0(sim.est.q), '10000101');
  assert.equal(sim.serie.at(-1), 'n=5 DIR=1 SL=0 SR=1 Q7..Q0=10000101 sale=1');
  sim.enviar('P1010');
  assert.equal(q7a0(sim.est.q), '10000101');
  assert.deepEqual([sim.senales().DIR, sim.senales().SL, sim.senales().SR], [0, 0, 0]);
});
test('tabla y carta de tiempos salen del mismo historial', () => {
  const sim = crearSim(modelo);
  sim.nivel('SL', 1); sim.pulsar('CLK'); sim.nivel('SL', 0); sim.pulsar('CLK'); sim.pulsar('CLK');
  sim.nivel('DIR', 1); sim.nivel('SR', 1); sim.pulsar('CLK'); sim.pulsar('CLK');
  const cols = [{ k: 'n' }, { k: 'DIR', de: 'antes' }, { k: 'SL', de: 'antes' }, { k: 'SR', de: 'antes' }, { k: 'PAR' }];
  const filas = filasTabla(sim.hist, cols);
  assert.deepEqual(filas.map((f) => f.celdas.join(' ')), ['0 0 0 0 0', '1 0 1 0 1', '2 0 0 0 2', '3 0 0 0 4', '4 1 0 1 130', '5 1 0 1 193']);
  const tr = tramosCarta(sim.hist);
  const flancos = tr.filter((t) => t.flanco);
  assert.deepEqual(flancos.map((t) => t.v.PAR), [1, 2, 4, 130, 193]);
  // Las entradas ya valen lo correcto en el medio ciclo anterior a cada flanco.
  assert.deepEqual(flancos.map((f) => tr[tr.indexOf(f) - 1].v.DIR), [0, 0, 0, 1, 1]);
  assert.deepEqual(flancos.map((f) => tr[tr.indexOf(f) - 1].v.SL), [1, 0, 0, 0, 0]);
});
test('el reloj automático obedece al potenciómetro y se detiene en cero', () => {
  const sim = crearSim(modelo);
  sim.nivel('SL', 1);
  sim.pot('VEL', 1023); // 80 ms por pulso
  sim.avanzar(410);
  assert.equal(sim.n, 5);
  assert.equal(q7a0(sim.est.q), '00011111');
  sim.pot('VEL', 0); sim.avanzar(5000);
  assert.equal(sim.n, 5);
});
test('RESET de la placa borra el registro', () => {
  const sim = crearSim(modelo);
  sim.enviar('P11111111'); sim.reiniciar();
  assert.equal(sim.senales().PAR, 0);
  assert.equal(sim.hist.length, 1);
});
