// Ejecutar con: node test/registro.test.js
import assert from 'node:assert/strict';
import { crearRegistro, bitsTexto } from '../js/registro.js';

// Importa todos los módulos (detecta errores de sintaxis o de import)
for (const m of ['registro', 'protoboard', 'esquematico', 'cronograma', 'main']) {
  await import(`../js/${m}.js`);
}

let pruebas = 0;
function prueba(nombre, fn) {
  fn();
  pruebas++;
  console.log(`ok - ${nombre}`);
}

function nuevo() {
  const r = crearRegistro();
  const serie = [];
  r.suscribir(ev => { if (ev.tipo === 'serie') serie.push(ev.texto); });
  r.reiniciar();
  return { r, serie };
}

prueba('estado inicial', () => {
  const { r, serie } = nuevo();
  const s = r.estado;
  assert.equal(bitsTexto(s.Q), '00000001');
  assert.deepEqual([s.DIR, s.AUTO, s.CLR], [0, 0, 0]);
  assert.equal(serie[0], 'Registro de corrimiento bidireccional de 8 bits en barril');
  assert.equal(serie[3], 'Estado | DIR=0 (IZQ) | Q7..Q0 = 00000001');
});

prueba('rotación en barril', () => {
  const { r, serie } = nuevo();
  r.comandoSerie('P10000011');
  r.flanco();
  const pasos = [
    [0, '00000111', 1],  // Q7 = 1 entra en Q0
    [0, '00001110', 0],
    [0, '00011100', 0],
    [1, '00001110', 0],
    [1, '00000111', 0],
    [1, '10000011', 1],  // Q0 = 1 entra en Q7
    [1, '11000001', 1],
  ];
  for (const [dir, esperado, sale] of pasos) {
    r.set('DIR', dir);
    const ev = r.flanco();
    assert.equal(bitsTexto(r.estado.Q), esperado);
    assert.equal(ev.sale, sale);
    assert.equal(r.estado.ultimoSale, sale);
  }
  assert.equal(serie.at(-1), 'CLK #8 | DER | Q0=1 -> Q7 | Q7..Q0 = 11000001');
  r.set('DIR', 0);
  r.flanco();
  assert.equal(serie.at(-1), 'CLK #9 | IZQ | Q7=1 -> Q0 | Q7..Q0 = 10000011');
});

prueba('8 giros regresan al patrón original', () => {
  for (const dir of [0, 1]) {
    const { r } = nuevo();
    r.comandoSerie('P10110010');
    r.flanco();
    r.set('DIR', dir);
    const vistos = new Set();
    for (let k = 0; k < 8; k++) {
      r.flanco();
      vistos.add(bitsTexto(r.estado.Q));
      assert.equal(r.estado.Q.reduce((a, b) => a + b), 4);  // ningún bit se pierde
    }
    assert.equal(bitsTexto(r.estado.Q), '10110010');
    assert.equal(vistos.size, 8);
  }
});

prueba('relojes desfasados (P9)', () => {
  const { r } = nuevo();
  r.comandoSerie('P10000000');
  r.flanco();
  r.set('desfasado', true);
  r.set('DIR', 0);
  r.flanco();
  assert.equal(bitsTexto(r.estado.Q), '11111111');
});

prueba('CLR asíncrono y carga paralela', () => {
  const { r, serie } = nuevo();
  r.flanco(); r.flanco();
  assert.equal(bitsTexto(r.estado.Q), '00000100');
  r.setCLR(1);
  assert.equal(bitsTexto(r.estado.Q), '00000000');
  assert.equal(serie.at(-1), 'CLR | Q7..Q0 = 00000000');
  assert.equal(r.flanco(), null);
  assert.equal(bitsTexto(r.estado.Q), '00000000');
  assert.equal(r.estado.numFlanco, 2);
  r.setCLR(0);

  r.comandoSerie('P10110011');
  assert.equal(serie.at(-1), 'Carga paralela lista: 10110011 (se aplica en el siguiente flanco)');
  r.flanco();
  assert.equal(bitsTexto(r.estado.Q), '10110011');
  assert.equal(serie.at(-1), 'CLK #3 | CARGA PARALELA | Q7..Q0 = 10110011');
});

prueba('comandos serie', () => {
  const { r, serie } = nuevo();
  r.comandoSerie('?');
  assert.equal(serie.at(-1), 'Estado | DIR=0 (IZQ) | Q7..Q0 = 00000001');
  r.comandoSerie('P1012');
  assert.equal(serie.at(-1), 'Comandos: P10110011 = carga paralela | ? = estado');
  r.comandoSerie('P1011001x');
  assert.equal(serie.at(-1), 'Formato: P seguido de 8 bits, p. ej. P10110011');
});

prueba('AUTO ignora el CLK manual', () => {
  const { r } = nuevo();
  r.set('AUTO', 1);
  assert.equal(r.flanco('manual'), null);
  assert.ok(r.flanco('auto'));
  assert.equal(bitsTexto(r.estado.Q), '00000010');
});

console.log(`\n${pruebas} pruebas correctas`);
