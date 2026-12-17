import { iniciarPractica } from '../kit/app.js';
import { modelo, correr, hex } from './modelo.js';
import { hw } from './hardware.js';
import { contenido } from './contenido.js';

const hex2 = (v) => `0x${hex(v)}`;
const BITS = [7, 6, 5, 4, 3, 2, 1, 0];
const pulsos = (n) => Array.from({ length: n }, () => ['pulsar', 'CLK']);

iniciarPractica({
  num: 4,
  titulo: 'Registro bidireccional de 8 bits',
  subtitulo: 'Corrimiento a la izquierda o a la derecha con 8 flip-flops D y 8 MUX 2:1 en un Arduino UNO',
  modelo,
  hw,
  sketch: { ruta: 'arduino/registro_bidireccional/registro_bidireccional.ino', nombre: 'registro_bidireccional.ino' },
  ayuda: '<b>DIR</b>, <b>SL</b> y <b>SR</b> se quedan presionados al hacer clic (en la protoboard real se sostienen con un dedo). DIR suelto corre a la izquierda y mete SL por Q0; DIR presionado corre a la derecha y mete SR por Q7. Gira <b>VEL</b> para que el reloj corra solo. Teclas: <kbd>D</kbd> dirección, <kbd>I</kbd> SL, <kbd>E</kbd> SR, <kbd>C</kbd> o <kbd>espacio</kbd> reloj, <kbd>R</kbd> reinicio (borra el registro).',
  controles: {
    paso: { id: 'CLK', etiqueta: 'Pulso de reloj' },
    velocidad: 'VEL',
    demos: [
      { nombre: 'A la izquierda: meter 1011 por SL', pasos: [['reiniciar'], ['nivel', 'DIR', 0], ['nivel', 'SL', 1], ...pulsos(1), ['nivel', 'SL', 0], ...pulsos(1), ['nivel', 'SL', 1], ...pulsos(2), ['nivel', 'SL', 0]] },
      { nombre: 'A la derecha: meter unos por SR', pasos: [['reiniciar'], ['nivel', 'DIR', 1], ['nivel', 'SR', 1], ...pulsos(3), ['nivel', 'SR', 0], ...pulsos(2), ['nivel', 'DIR', 0]] },
      { nombre: 'Ida y vuelta: 3 a la izquierda y 3 a la derecha', pasos: [['reiniciar'], ['enviar', 'P00011000'], ['espera', 700], ...pulsos(3), ['nivel', 'DIR', 1], ...pulsos(3), ['nivel', 'DIR', 0]] },
      { nombre: 'El bit que sale se pierde', pasos: [['reiniciar'], ['enviar', 'P10000001'], ['espera', 700], ...pulsos(1), ['nivel', 'DIR', 1], ...pulsos(2), ['nivel', 'DIR', 0]] },
    ],
  },
  tabla: {
    titulo: 'Tabla de estados',
    leyenda: 'Entradas en cada flanco de reloj y estado del registro después del flanco',
    columnas: [
      { k: 'n', t: 'Pulso', fmt: String },
      { k: 'DIR', t: 'DIR', de: 'antes', ayuda: '0 = izquierda, 1 = derecha' },
      { k: 'SL', t: 'SL', de: 'antes', ayuda: 'Entrada serie al correr a la izquierda' },
      { k: 'SR', t: 'SR', de: 'antes', ayuda: 'Entrada serie al correr a la derecha' },
      ...BITS.map((i) => ({ k: `Q${i}`, t: `Q${i}`, grupo: i === 7 ? 'b' : null })),
      { k: 'PAR', t: 'Hex', grupo: 'b2', fmt: hex2 },
      { k: 'sale', t: 'Sale', fmt: (_, e) => (e.tipo === 'clk' ? (e.antes.DIR ? e.antes.Q0 : e.antes.Q7) : '–'), ayuda: 'Bit que abandonó el registro en ese pulso' },
    ],
    nota: 'DIR, SL y SR son las entradas en el momento del flanco; las Q son el estado después. "Sale" es el bit que abandonó el registro: Q7 al correr a la izquierda y Q0 al correr a la derecha.',
  },
  serie: { ejemplo: 'P10110011', nota: '<code>P10110011</code> carga en paralelo (Q7..Q0). <code>I101</code> corre a la izquierda metiendo esos bits por SL; <code>D101</code> corre a la derecha metiéndolos por SR. <code>c</code> da un pulso con los botones como estén.' },
  carta: {
    senales: [
      { k: 'CLK', tipo: 'clk' },
      { k: 'DIR', entrada: true, cls: 'entrada' },
      { k: 'SL', entrada: true, cls: 'entrada' },
      { k: 'SR', entrada: true, cls: 'entrada' },
      ...BITS.map((i) => ({ k: `Q${i}` })),
      { k: 'PAR', etq: 'Q7..Q0', tipo: 'bus', fmt: hex2 },
    ],
    intro: 'Se dibuja con el mismo historial que llena la tabla: cada número de arriba es un pulso de reloj y corresponde al renglón con ese número. Con DIR = 0 cada Q repite a la de abajo en la carta (el dato sube hacia Q7); con DIR = 1 repite a la de arriba (el dato baja hacia Q0).',
  },
  logica: {
    titulo: 'Circuito lógico equivalente',
    intro: 'Ocho flip-flops D con reloj común y un multiplexor 2:1 en cada entrada D, todos con DIR como selector. La entrada 0 de cada multiplexor viene del flip-flop de su derecha (corrimiento a la izquierda) y la entrada 1 del de su izquierda (corrimiento a la derecha). En los extremos entran SL y SR.',
    w: 1216, h: 244,
    dibujar(e) {
      const my = 74; const paso = 130; const x0 = 92;
      const nivelTrack = (k) => (k % 2 === 0 ? my - 18 : my - 31);
      const et = BITS.map((i, k) => {
        const sx = x0 + k * paso;
        const mux = e.mux2(sx, my);
        const ff = e.ffd(sx + 44, my + 8, { nombre: `FF${i}`, q: `Q${i}`, clr: false });
        e.cable((v) => (v.DIR ? (i < 7 ? v[`Q${i + 1}`] : v.SR) : (i > 0 ? v[`Q${i - 1}`] : v.SL)), [mux.y, ff.d]);
        e.texto(sx + 72, my + 92, `LED D${13 - i}`, { cls: 'tenue', ancla: 'middle' });
        e.union('DIR', mux.s[0], 186); e.cable('DIR', [[mux.s[0], 186], mux.s]);
        e.union(null, sx + 35, 210); e.cable(null, [[sx + 35, 210], [sx + 35, ff.clk[1]], ff.clk]);
        return { i, k, sx, mux, ff, xr: ff.q[0] + 10, qy: ff.q[1] };
      });
      et.forEach((s) => {
        const sig = `Q${s.i}`;
        e.cable(sig, [s.ff.q, [s.xr, s.qy]]);
        // Hacia la derecha: entrada 1 del MUX vecino (corrimiento a la derecha)
        if (s.k < 7) { const d = et[s.k + 1]; e.cable(sig, [[s.xr, s.qy], [d.sx - 8, s.qy], [d.sx - 8, my + 35], d.mux.i1]); }
        // Hacia la izquierda, por arriba: entrada 0 del MUX vecino (corrimiento a la izquierda)
        if (s.k > 0) {
          const iz = et[s.k - 1]; const yt = nivelTrack(s.k);
          e.union(sig, s.xr, s.qy);
          e.cable(sig, [[s.xr, s.qy], [s.xr, yt], [iz.sx - 16, yt], [iz.sx - 16, my + 13], iz.mux.i0]);
        }
      });
      // Entradas serie en los extremos
      const tSR = e.terminal(et[0].sx - 22, my + 35, 'SR', 'SR');
      e.cable('SR', [tSR, et[0].mux.i1]);
      const u = et[7];
      const tSL = e.terminal(u.xr + 36, nivelTrack(8), 'SL', 'SL', { lado: 'der' });
      e.cable('SL', [tSL, [u.sx - 16, nivelTrack(8)], [u.sx - 16, my + 13], u.mux.i0]);
      const tDir = e.terminal(64, 186, 'DIR', 'DIR'); e.cable('DIR', [tDir, [u.mux.s[0], 186]]);
      const tClk = e.terminal(64, 210, 'CLK', null); e.cable(null, [tClk, [u.sx + 35, 210]]);
      e.vivo(22, 236, (v) => (v.DIR ? 'DIR = 1: corre a la derecha (entra SR por Q7, sale Q0)' : 'DIR = 0: corre a la izquierda (entra SL por Q0, sale Q7)'), { ancla: 'start' });
      e.texto(1196, 236, "Di = DIR'·Q(i−1) + DIR·Q(i+1),  Q(−1) = SL,  Q(8) = SR", { cls: 'tenue', ancla: 'end' });
    },
  },
  contenido,
  pruebas() {
    const casos = [
      ['00000000', ['I1', 'I0', 'I1', 'I1'], '00001011', 'Izquierda: 1011 entra por SL'],
      ['00000000', ['D1', 'D0', 'D1', 'D1'], '11010000', 'Derecha: 1011 entra por SR'],
      ['00011000', ['I0', 'I0', 'I0', 'D0', 'D0', 'D0'], '00011000', 'Ida y vuelta sin perder bits'],
      ['10000001', ['I0'], '00000010', 'Izquierda: el bit de Q7 sale y se pierde'],
      ['10000001', ['D0'], '01000000', 'Derecha: el bit de Q0 sale y se pierde'],
      ['00000000', Array(8).fill('I1'), '11111111', 'Límite: 8 pulsos llenan el registro'],
      ['11111111', Array(8).fill('D0'), '00000000', 'Límite: 8 pulsos lo vacían'],
    ];
    const txt = (ps) => { const dir = ps[0][0] === 'I' ? 'izq.' : 'der.'; return ps.every((p) => p[0] === ps[0][0]) ? `${ps.length} × ${dir}, entra ${ps.map((p) => p[1]).join('')}` : ps.map((p) => (p[0] === 'I' ? '←' : '→')).join(' '); };
    return {
      cab: ['Q7..Q0 inicial', 'Pulsos', 'Esperado', 'Obtenido', 'Qué comprueba'],
      filas: casos.map(([ini, ps, esp, nota]) => {
        const obt = correr(ini, ps);
        return { celdas: [`<code>${ini}</code>`, txt(ps), `<code>${esp}</code>`, `<code>${obt}</code>`, nota], ok: obt === esp };
      }),
    };
  },
});
