/*
  Práctica 4: registro de corrimiento bidireccional de 8 bits
  Arduino UNO. Los 8 flip-flops D y los 8 multiplexores 2:1 viven en el sketch; el circuito
  físico son solo botones y LEDs. Equivalente en hardware: cuatro 74HC74 y dos 74HC157,
  o dos 74HC194 en cascada.

  Ecuación de entrada de cada flip-flop (salida de su multiplexor, selector = DIR):
      Di = DIR' * Q(i-1) + DIR * Q(i+1)        con Q(-1) = SL  y  Q(8) = SR
    DIR = 0  corre a la IZQUIERDA (hacia Q7): entra SL por Q0 y sale Q7
    DIR = 1  corre a la DERECHA  (hacia Q0): entra SR por Q7 y sale Q0
  Los LEDs van de izquierda a derecha: Q7 Q6 Q5 Q4 Q3 Q2 Q1 Q0.

  Conexiones (botones entre el pin y GND, con INPUT_PULLUP: presionado = LOW = 1 lógico):
    D2  botón CLK   cada pulsación es un flanco de reloj
    D3  botón DIR   suelto = izquierda; presionado = derecha
    D4  botón SR    entrada serie para el corrimiento a la derecha
    D5  botón SL    entrada serie para el corrimiento a la izquierda
    D6..D13  LEDs Q7..Q0 (cada uno con su resistencia de 220 ohms a GND)
    A5  potenciómetro VEL: a la izquierda el reloj es manual; al girarlo, automático
  El borrado (CLR) es el botón RESET de la placa: el registro arranca en 00000000.

  Monitor serie a 9600 baudios:
    P10110011  carga paralela (bits en orden Q7..Q0)
    I101       corre a la izquierda una vez por bit, metiendo cada bit por SL
    D101       corre a la derecha una vez por bit, metiendo cada bit por SR
    c          un pulso de reloj con los botones como estén
*/

const uint8_t N = 8;
const uint8_t PIN_CLK = 2, PIN_DIR = 3, PIN_SR = 4, PIN_SL = 5;
const uint8_t PIN_Q[N] = {13, 12, 11, 10, 9, 8, 7, 6};   // Q0 .. Q7
const uint8_t PIN_VEL = A5;
const unsigned long REBOTE_MS = 30;

bool Q[N] = {0, 0, 0, 0, 0, 0, 0, 0};   // salidas de los flip-flops
bool D[N];                              // entradas D = salidas de los multiplexores
unsigned int pulsos = 0;
unsigned long tReloj = 0;               // instante del último flanco automático
unsigned int perAnterior = 0;           // para detectar que cambió la velocidad

// Estado del intérprete de órdenes del monitor serie.
char orden = 0;                         // 'P', 'I', 'D' o 0
uint8_t nBits = 0, carga = 0;

// Botón con antirrebote: acepta el cambio de inmediato y luego ignora el pin 30 ms.
struct Boton { uint8_t pin; bool nivel; unsigned long t; };
Boton bClk = {PIN_CLK, false, 0}, bDir = {PIN_DIR, false, 0}, bSr = {PIN_SR, false, 0}, bSl = {PIN_SL, false, 0};

// Devuelve 1 al presionar, -1 al soltar y 0 si no cambió.
int8_t leer(Boton &b) {
  bool n = digitalRead(b.pin) == LOW;
  if (n != b.nivel && millis() - b.t >= REBOTE_MS) { b.nivel = n; b.t = millis(); return n ? 1 : -1; }
  return 0;
}

// Periodo del reloj automático en ms (0 = reloj manual).
unsigned int periodo() {
  int v = analogRead(PIN_VEL);
  if (v < 24) return 0;
  return map(v, 24, 1023, 1500, 80);
}

void mostrar() {
  for (uint8_t i = 0; i < N; i++) digitalWrite(PIN_Q[i], Q[i] ? HIGH : LOW);
}

void imprimirQ() {
  Serial.print(F("Q7..Q0="));
  for (int8_t i = N - 1; i >= 0; i--) Serial.print(Q[i] ? 1 : 0);
}

// Flanco de subida del reloj común. Primero se calculan las 8 entradas D (los multiplexores)
// con los valores actuales, y luego los 8 flip-flops las cargan al mismo tiempo.
void flanco(bool dir, bool sl, bool sr) {
  bool sale = dir ? Q[0] : Q[N - 1];              // el bit que abandona el registro
  for (uint8_t i = 0; i < N; i++) {
    bool izq = (i > 0) ? Q[i - 1] : sl;           // entrada 0 del MUX: vecino de la derecha o SL
    bool der = (i < N - 1) ? Q[i + 1] : sr;       // entrada 1 del MUX: vecino de la izquierda o SR
    D[i] = dir ? der : izq;                       // Di = DIR'*Q(i-1) + DIR*Q(i+1)
  }
  for (uint8_t i = 0; i < N; i++) Q[i] = D[i];
  pulsos++;
  mostrar();
  Serial.print(F("n=")); Serial.print(pulsos);
  Serial.print(F(" DIR=")); Serial.print(dir ? 1 : 0);
  Serial.print(F(" SL=")); Serial.print(sl ? 1 : 0);
  Serial.print(F(" SR=")); Serial.print(sr ? 1 : 0);
  Serial.print(' '); imprimirQ();
  Serial.print(F(" sale=")); Serial.println(sale ? 1 : 0);
}

// Carga paralela directa (respuesta a la pregunta 10): v trae los bits Q7..Q0.
void cargar(uint8_t v) {
  for (uint8_t i = 0; i < N; i++) Q[i] = (v >> i) & 1;
  mostrar();
  Serial.print(F("CARGA -> ")); imprimirQ(); Serial.println();
}

// Interpreta un carácter recibido por el monitor serie.
void recibir(char c) {
  if (c >= 'a' && c <= 'z') c -= 32;              // a mayúsculas
  if (c == 'P') { orden = 'P'; nBits = 0; carga = 0; }
  else if (c == 'I' || c == 'D') orden = c;
  else if (c == 'C') { orden = 0; flanco(bDir.nivel, bSl.nivel, bSr.nivel); }
  else if ((c == '0' || c == '1') && orden) {
    bool b = (c == '1');
    if (orden == 'P') {
      carga = (carga << 1) | (b ? 1 : 0);
      if (++nBits == 8) { cargar(carga); orden = 0; }
    }
    else if (orden == 'I') flanco(false, b, bSr.nivel);
    else flanco(true, bSl.nivel, b);
  }
  else orden = 0;                                 // fin de línea u otro carácter
}

void setup() {
  pinMode(PIN_CLK, INPUT_PULLUP);
  pinMode(PIN_DIR, INPUT_PULLUP);
  pinMode(PIN_SR, INPUT_PULLUP);
  pinMode(PIN_SL, INPUT_PULLUP);
  for (uint8_t i = 0; i < N; i++) pinMode(PIN_Q[i], OUTPUT);
  Serial.begin(9600);
  Serial.println(F("Practica 4: registro bidireccional de 8 bits"));
  Serial.println(F("CLK=D2 DIR=D3 SR=D4 SL=D5. DIR=0 izquierda, DIR=1 derecha."));
  Serial.println(F("Serial: P10110011 carga, I101 corre a la izquierda, D101 a la derecha, c pulso"));
  Serial.print(F("n=0 ")); imprimirQ(); Serial.println();
  mostrar();
}

void loop() {
  leer(bDir); leer(bSr); leer(bSl);             // niveles: solo se actualizan
  if (leer(bClk) == 1) flanco(bDir.nivel, bSl.nivel, bSr.nivel);   // reloj manual

  unsigned int per = periodo();                 // reloj automático

  if (per != perAnterior) {                     // al cambiar la velocidad no se acumulan pulsos atrasados

    perAnterior = per;

    if (per != 0 && millis() - tReloj > per) tReloj = millis() - per;

  }
  if (per == 0) tReloj = millis();
  else if (millis() - tReloj >= per) { tReloj += per; flanco(bDir.nivel, bSl.nivel, bSr.nivel); }

  while (Serial.available()) recibir(Serial.read());
}
