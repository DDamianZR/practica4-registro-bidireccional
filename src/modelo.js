// Modelo único del registro de corrimiento bidireccional de 8 bits. De aquí salen la protoboard,
// la tabla de estados, la carta de tiempos, el circuito lógico y el monitor serie; el sketch hace
// exactamente lo mismo.
import { periodoVel } from '../kit/arduino.js';

export const N = 8;
export const q7a0 = (q) => [...q].reverse().join('');
export const valor = (q) => q.reduce((a, b, i) => a | (b << i), 0);
export const hex = (v) => v.toString(16).toUpperCase().padStart(2, '0');
export const deTexto = (bits) => [...bits].reverse().map(Number); // "Q7..Q0" -> [Q0..Q7]

// Ecuación de entrada de cada flip-flop (salida de su MUX 2:1, selector = DIR):
//   Di = DIR'·Q(i-1) + DIR·Q(i+1)        con Q(-1) = SL  y  Q(8) = SR
// DIR = 0: corre a la izquierda (hacia Q7), entra SL por Q0 y sale Q7.
// DIR = 1: corre a la derecha (hacia Q0), entra SR por Q7 y sale Q0.
export function entradaD(q, i, dir, sl, sr) {
  const izq = i > 0 ? q[i - 1] : (sl ? 1 : 0);
  const der = i < N - 1 ? q[i + 1] : (sr ? 1 : 0);
  return dir ? der : izq;
}
export const siguiente = (q, dir, sl, sr) => q.map((_, i) => entradaD(q, i, dir, sl, sr));

function flanco(est, dir, sl, sr) {
  const sale = dir ? est.q[0] : est.q[N - 1];
  const q = siguiente(est.q, dir, sl, sr);
  const n = est.n + 1;
  return { est: { ...est, q, n }, flanco: true,
    serie: [`n=${n} DIR=${dir ? 1 : 0} SL=${sl ? 1 : 0} SR=${sr ? 1 : 0} Q7..Q0=${q7a0(q)} sale=${sale}`] };
}

export const modelo = {
  entradas: { CLK: { tipo: 'boton' }, DIR: { tipo: 'boton' }, SR: { tipo: 'boton' }, SL: { tipo: 'boton' }, VEL: { tipo: 'pot', ini: 0 } },
  inicial: () => ({ q: [0, 0, 0, 0, 0, 0, 0, 0], n: 0, forz: null }),
  arranque: () => ['Practica 4: registro bidireccional de 8 bits', 'CLK=D2 DIR=D3 SR=D4 SL=D5. DIR=0 izquierda, DIR=1 derecha.',
    'Serial: P10110011 carga, I101 corre a la izquierda, D101 a la derecha, c pulso', 'n=0 Q7..Q0=00000000'],
  boton(est, id, ent) {
    if (id === 'CLK') return flanco(est, ent.DIR, ent.SL, ent.SR);
    return null; // DIR, SL y SR son niveles
  },
  tick: (est, ent) => flanco(est, ent.DIR, ent.SL, ent.SR),
  periodo: (est, ent) => periodoVel(ent.VEL),
  periodoDe: periodoVel,
  // Por Serial: P + 8 bits = carga paralela (Q7..Q0); I + bits = corre a la izquierda metiendo cada bit
  // por SL; D + bits = corre a la derecha metiendo cada bit por SR; c = pulso con los botones como estén.
  texto(est, txt, ent) {
    const pasos = [];
    let e = est; let orden = ''; let nBits = 0; let carga = 0;
    for (const ch of txt) {
      const c = ch.toUpperCase();
      if (c === 'P') { orden = 'P'; nBits = 0; carga = 0; }
      else if (c === 'I' || c === 'D') orden = c;
      else if (c === 'C') { orden = ''; e = { ...e, forz: null }; const r = flanco(e, ent.DIR, ent.SL, ent.SR); e = r.est; pasos.push(r); }
      else if ((c === '0' || c === '1') && orden) {
        const b = Number(c);
        if (orden === 'P') {
          carga = (carga << 1) | b;
          if (++nBits === 8) {
            const q = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => (carga >> i) & 1);
            e = { ...e, q, forz: null }; pasos.push({ est: e, serie: [`CARGA -> Q7..Q0=${q7a0(q)}`] }); orden = '';
          }
        } else {
          const f = orden === 'I' ? { DIR: 0, SL: b, SR: ent.SR ? 1 : 0 } : { DIR: 1, SL: ent.SL ? 1 : 0, SR: b };
          e = { ...e, forz: f }; pasos.push({ est: e });
          const r = flanco(e, f.DIR, f.SL, f.SR); e = r.est; pasos.push(r);
        }
      } else orden = '';
    }
    pasos.push({ est: { ...e, forz: null } });
    return pasos;
  },
  senales(est, ent) {
    const f = est.forz;
    const s = { DIR: f ? f.DIR : (ent.DIR ? 1 : 0), SL: f ? f.SL : (ent.SL ? 1 : 0), SR: f ? f.SR : (ent.SR ? 1 : 0) };
    for (let i = N - 1; i >= 0; i--) s[`Q${i}`] = est.q[i];
    s.PAR = valor(est.q);
    return s;
  },
  salidas(est) {
    const pines = {};
    est.q.forEach((v, i) => { pines[`D${13 - i}`] = v; }); // Q7 en D6 ... Q0 en D13
    return { pines };
  },
  resumen: (est, ent) => `Q7..Q0 = ${q7a0(est.q)} (0x${hex(valor(est.q))})   DIR = ${ent.DIR ? '1 (derecha)' : '0 (izquierda)'}   SL = ${ent.SL ? 1 : 0}   SR = ${ent.SR ? 1 : 0}   pulsos = ${est.n}`,
};

// Aplica una lista de pulsos a un estado "Q7..Q0". Cada pulso es 'I0', 'I1' (izquierda, bit por SL)
// o 'D0', 'D1' (derecha, bit por SR). Devuelve el estado final como texto.
export function correr(inicial, pulsos) {
  let q = deTexto(inicial);
  for (const p of pulsos) q = p[0] === 'I' ? siguiente(q, 0, Number(p[1]), 0) : siguiente(q, 1, 0, Number(p[1]));
  return q7a0(q);
}
