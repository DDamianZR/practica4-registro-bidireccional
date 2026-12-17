// Texto de la práctica: objetivo, marco teórico, cuestionario del enunciado y cierre.
export const contenido = {
  objetivo: `<p>Diseñar, implementar y comprobar un registro de corrimiento de 8 bits que desplace su contenido a la izquierda o a la derecha según una señal de control (DIR).</p>
<p>Objetivos específicos: explicar su funcionamiento, analizar el desplazamiento en ambos sentidos, obtener las ecuaciones de entrada de los flip-flops, implementarlo con multiplexores y flip-flops D, probar los dos sentidos y analizar las entradas seriales SL y SR.</p>`,
  teoria: [
    { t: 'Corrimiento en dos sentidos', html: `<p>En un registro de corrimiento cada flip-flop recibe la salida de un vecino. Si recibe la del vecino de menor peso, el dato avanza hacia Q7 (izquierda); si recibe la del de mayor peso, avanza hacia Q0 (derecha). Un registro bidireccional puede hacer las dos cosas: basta con poner en la entrada D de cada flip-flop un multiplexor 2:1 que elija a cuál vecino escuchar, y usar la misma señal de selección, DIR, en los ocho.</p>` },
    { t: 'Ecuaciones de entrada', html: `<p>Para cada flip-flop i (de 0 a 7):</p>
<p><code>Di = DIR'·Q(i−1) + DIR·Q(i+1)</code></p>
<p>En los extremos no hay vecino y entran las entradas seriales: <code>Q(−1) = SL</code> y <code>Q(8) = SR</code>. Es decir:</p>
<ul><li><b>DIR = 0, izquierda:</b> <code>D0 = SL</code> y <code>Di = Q(i−1)</code>. El bit de Q7 sale del registro.</li>
<li><b>DIR = 1, derecha:</b> <code>D7 = SR</code> y <code>Di = Q(i+1)</code>. El bit de Q0 sale del registro.</li></ul>
<p>Visto como número binario, correr a la izquierda con SL = 0 multiplica por 2 y correr a la derecha con SR = 0 divide entre 2 (descartando el residuo).</p>` },
    { t: 'Entradas seriales SL y SR', html: `<p>SL (<i>shift left serial input</i>) es el bit que ocupa el lugar que queda libre en Q0 al correr a la izquierda; SR (<i>shift right serial input</i>) es el que entra en Q7 al correr a la derecha. Con ellas a 0 el registro se va vaciando; con un dato serie se va llenando; y conectando la salida del otro extremo (Q7 a SL, Q0 a SR) el registro rota sin perder bits, que es el registro en barril o contador de anillo.</p>` },
    { t: 'Cómo lo hace el Arduino UNO', html: `<p>Los flip-flops son el arreglo <code>Q[8]</code> y los multiplexores el arreglo <code>D[8]</code>. La función <code>flanco()</code> trabaja en dos tiempos, como el hardware: primero calcula las ocho entradas D con los valores actuales (<code>D[i] = dir ? Q[i+1] : Q[i-1]</code>) y después copia todo D a Q de una sola vez, que es lo que hace el reloj común. El circuito físico son cuatro pulsadores, ocho LEDs y un potenciómetro, y ocupa los 12 pines digitales disponibles (2 a 13).</p>` },
  ],
  equivalente: [
    ['4 × 74HC74', 'Ocho flip-flops D con reloj común', 'El arreglo <code>Q[8]</code>'],
    ['2 × 74HC157', 'Ocho multiplexores 2:1 con selector común', 'El arreglo <code>D[8]</code> y la expresión <code>dir ? der : izq</code>'],
    ['2 × 74HC194', 'Registro universal de 4 bits: retiene, corre a la derecha, a la izquierda y carga en paralelo', 'Todo el circuito, más la carga paralela de la pregunta 10'],
    ['74HC299', 'Registro universal de 8 bits', 'La versión de un solo circuito integrado'],
    ['FPGA, GAL o CPLD', 'Lógica programable', 'Alternativas del enunciado; aquí se usa el Arduino'],
  ],
  cuestionario: [
    { p: '¿Cuántos estados puede almacenar un registro de 8 bits?', r: `<p>2⁸ = 256 estados distintos, de 00000000 a 11111111 (0 a 255). La prueba automática carga los 256 y comprueba que el registro los guarda todos.</p>` },
    { p: '¿Qué función realiza la señal DIR?', r: `<p>Elige el sentido del corrimiento. Es el selector común de los ocho multiplexores: con DIR = 0 cada flip-flop recibe la salida del de su derecha (el dato corre a la izquierda, hacia Q7) y con DIR = 1 recibe la del de su izquierda (corre a la derecha, hacia Q0). No desplaza nada por sí sola: el corrimiento ocurre en el flanco de reloj.</p>` },
    { p: '¿Qué pasa con el bit que abandona el registro al desplazarse?', r: `<p>Se pierde, a menos que algo lo capture en ese pulso. Al correr a la izquierda sale el bit de Q7 y al correr a la derecha el de Q0; antes del flanco ese bit todavía está disponible en la salida del extremo, así que puede usarse como salida serie, guardarse como acarreo, pasarse a otro registro en cascada o regresarse a la entrada del otro extremo para rotar. La columna "Sale" de la tabla lo registra.</p>` },
    { p: '¿Cuál es la función de SL?', r: `<p>Es la entrada serie del corrimiento a la izquierda: el valor que entra en Q0, que es la posición que queda libre cuando todos los bits avanzan hacia Q7. Solo tiene efecto cuando DIR = 0.</p>` },
    { p: '¿Cuál es la función de SR?', r: `<p>Es la entrada serie del corrimiento a la derecha: el valor que entra en Q7 cuando todos los bits avanzan hacia Q0. Solo tiene efecto cuando DIR = 1.</p>` },
    { p: '¿Por qué los ocho flip-flops deben compartir el reloj?', r: `<p>Para que todos capturen al mismo tiempo el valor anterior de su vecino. Así cada bit se mueve exactamente una posición por pulso, en cualquiera de los dos sentidos. En el sketch esto se reproduce calculando primero las ocho entradas D y actualizando después las ocho Q juntas.</p>` },
    { p: '¿Qué ventaja tiene frente a un registro unidireccional?', r: `<p>Mueve el dato en los dos sentidos con el mismo circuito, sin recablear: puede multiplicar y dividir entre 2, recibir o enviar datos serie empezando por el bit más o menos significativo, regresar un dato que se corrió de más y servir de base para operaciones de una unidad aritmética. El costo es un multiplexor 2:1 por bit y una línea de control.</p>` },
    { p: '¿Cuántos MUX 2:1 se requieren?', r: `<p>Ocho, uno por flip-flop, todos con DIR como selector. En circuitos integrados son dos 74HC157, que traen cuatro multiplexores 2:1 cada uno.</p>` },
    { p: '¿Qué pasa si dos flip-flops reciben relojes diferentes?', r: `<p>El corrimiento deja de ser confiable. El flip-flop que recibe el flanco más tarde ve la salida ya actualizada de su vecino y copia el dato nuevo en lugar del anterior: un bit se duplica o avanza dos posiciones y otro se pierde. Además el efecto depende del sentido, porque según DIR el vecino adelantado es la fuente o el destino. Si la diferencia es muy pequeña puede violarse el tiempo de <i>hold</i> y aparecer metaestabilidad.</p>` },
    { p: '¿Cómo agregarías carga paralela?', r: `<p>Ampliando el multiplexor de cada flip-flop. Con un MUX 4:1 y dos líneas de control S1 S0 se tienen cuatro modos: 00 retener (<code>Di = Qi</code>), 01 correr a la derecha, 10 correr a la izquierda y 11 cargar (<code>Di = Pi</code>, la entrada paralela). Es exactamente el 74HC194. Otra forma es dejar el MUX 2:1 de dirección y agregar un segundo MUX 2:1 con una señal LOAD: <code>Di = LOAD·Pi + LOAD'·(DIR'·Q(i−1) + DIR·Q(i+1))</code>. En el sketch la carga paralela existe como orden del Monitor Serie: <code>P10110011</code>.</p>` },
  ],
  decisiones: [
    'Todo se implementa en el Arduino UNO, como autorizó la profesora (el enunciado ya lo lista como alternativa). Flip-flops y multiplexores aparecen solo como equivalente teórico.',
    'En el enunciado original esta práctica no trae número; se numera 4 por su fecha de entrega. El enunciado tampoco especifica entregables.',
    'Se restauraron las entradas seriales SL y SR. La versión anterior había convertido el registro en barril (rotación) y las había eliminado, pero el objetivo pide analizarlas y las preguntas 4 y 5 son sobre ellas.',
    'Convención: DIR = 0 corre a la izquierda (hacia Q7, entra SL por Q0) y DIR = 1 a la derecha (hacia Q0, entra SR por Q7). Los LEDs van de Q7 a Q0 de izquierda a derecha, así el movimiento se ve en el sentido real.',
    'Cuatro botones y ocho LEDs ocupan los 12 pines digitales libres (2 a 13). Por eso no hay botón CLR: el borrado es el RESET de la placa, y Q0 usa el pin 13, que también enciende el LED "L".',
    'DIR, SL y SR son niveles: en la protoboard real se mantienen presionados mientras llegan los pulsos, o se usa el reloj automático del potenciómetro.',
  ],
  problemas: [
    { p: 'Al recorrer el arreglo en un solo ciclo, el sentido del recorrido tenía que cambiar con DIR o un bit se propagaba por todo el registro en un pulso.', s: 'Se calculan primero las ocho entradas D con los valores actuales y luego se copian a Q, igual que los multiplexores y el reloj común.' },
    { p: 'Faltaban pines: 4 entradas y 8 salidas son 12 señales.', s: 'Se usaron los pines 2 a 13 completos, con Q0 en el 13, y el RESET de la placa como CLR. Los pines 0 y 1 quedan para el Monitor Serie.' },
    { p: 'Sostener DIR, SL o SR y pulsar CLK a la vez es incómodo.', s: 'Reloj automático con el potenciómetro, y órdenes por el Monitor Serie (<code>I101</code>, <code>D101</code>).' },
    { p: 'Confusión sobre qué extremo es "izquierda".', s: 'Se fijó la convención por el peso de los bits (izquierda = hacia Q7) y se colocaron los LEDs en ese orden.' },
  ],
  conclusiones: `<p>El registro bidireccional es un registro de corrimiento al que se le agrega un multiplexor 2:1 por bit: la ecuación <code>Di = DIR'·Q(i−1) + DIR·Q(i+1)</code> describe todo el circuito, y la prueba exhaustiva de sus 2048 combinaciones confirma que el modelo y el sketch la cumplen. Con DIR = 0 el dato avanza hacia Q7 y entra SL; con DIR = 1 avanza hacia Q0 y entra SR.</p>
<p>Las pruebas muestran dos hechos prácticos: el bit que sale por un extremo se pierde si nadie lo captura (por eso ir y regresar solo devuelve el dato si no salió ningún 1), y ocho pulsos bastan para llenar o vaciar el registro por cualquiera de los dos lados. La misma estructura, con un multiplexor más grande, da el registro universal con carga paralela.</p>`,
};
