"use strict";
const $ = (id) => document.getElementById(id);
const EXPLICA = {
  bubble: "<b>bubble sort</b> — compara vizinhos e troca se estiverem fora de ordem; o maior valor “borbulha” pro fim a cada rodada. simples de entender, lento em listas grandes: O(n²).",
  insertion: "<b>insertion sort</b> — pega um valor por vez e encaixa na parte já ordenada, igual arrumar carta na mão. vai muito bem em listas quase ordenadas: O(n²) no pior caso.",
  selection: "<b>selection sort</b> — procura o menor valor que falta e coloca na posição certa, um por rodada. poucas trocas, muitas comparações: O(n²).",
  quick: "<b>quicksort</b> — escolhe um pivô, separa menores e maiores e resolve cada metade. na prática é o mais rápido dos quatro: O(n log n) em média.",
};

let valores = [], quadros = [], pos = 0, tocando = false, timer = null;

function gerarQuadros(algoritmo, entrada) {
  const a = [...entrada], frames = [];
  let comp = 0, trocas = 0;
  const snap = (comparando = [], trocando = [], prontos = []) =>
    frames.push({ a: [...a], comparando, trocando, prontos, comp, trocas });
  const troca = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; trocas++; };
  snap();
  if (algoritmo === "bubble") {
    for (let fim = a.length - 1; fim > 0; fim--) {
      let trocou = false;
      for (let i = 0; i < fim; i++) {
        comp++; snap([i, i + 1], [], range(fim + 1, a.length));
        if (a[i] > a[i + 1]) { troca(i, i + 1); trocou = true; snap([], [i, i + 1], range(fim + 1, a.length)); }
      }
      if (!trocou) break;
    }
  } else if (algoritmo === "insertion") {
    for (let i = 1; i < a.length; i++) {
      let j = i;
      while (j > 0) {
        comp++; snap([j - 1, j]);
        if (a[j - 1] <= a[j]) break;
        troca(j - 1, j); snap([], [j - 1, j]); j--;
      }
    }
  } else if (algoritmo === "selection") {
    for (let i = 0; i < a.length - 1; i++) {
      let min = i;
      for (let j = i + 1; j < a.length; j++) {
        comp++; snap([min, j], [], range(0, i));
        if (a[j] < a[min]) min = j;
      }
      if (min !== i) { troca(i, min); snap([], [i, min], range(0, i)); }
    }
  } else {
    const qs = (lo, hi) => {
      if (lo >= hi) return;
      const pivo = a[hi]; let i = lo;
      for (let j = lo; j < hi; j++) {
        comp++; snap([j, hi]);
        if (a[j] < pivo) { if (i !== j) { troca(i, j); snap([], [i, j]); } i++; }
      }
      if (i !== hi) { troca(i, hi); snap([], [i, hi]); }
      qs(lo, i - 1); qs(i + 1, hi);
    };
    qs(0, a.length - 1);
  }
  frames.push({ a: [...a], comparando: [], trocando: [], prontos: range(0, a.length), comp, trocas });
  return frames;
}
function range(de, ate) { const r = []; for (let i = de; i < ate; i++) r.push(i); return r; }

function pintar(frame) {
  const max = Math.max(...frame.a);
  $("barras").innerHTML = frame.a.map((v, i) => {
    const cls = frame.trocando.includes(i) ? "trocando"
      : frame.comparando.includes(i) ? "comparando"
      : frame.prontos.includes(i) ? "pronto" : "";
    return `<i class="${cls}" style="height:${Math.max(3, v / max * 100)}%"></i>`;
  }).join("");
  $("comparacoes").textContent = frame.comp;
  $("trocas").textContent = frame.trocas;
  $("passos").textContent = `${pos} / ${quadros.length - 1}`;
}
function preparar(embaralhar) {
  parar();
  const n = Number($("tamanho").value);
  if (embaralhar || valores.length !== n) {
    valores = Array.from({ length: n }, () => 5 + Math.round(Math.random() * 95));
  }
  quadros = gerarQuadros($("algoritmo").value, valores);
  pos = 0; pintar(quadros[0]);
  $("explica").innerHTML = EXPLICA[$("algoritmo").value];
  $("vTamanho").textContent = n;
  $("vVelocidade").textContent = $("velocidade").value + "×";
  $("play").textContent = "ordenar";
}
function avancar() {
  if (pos < quadros.length - 1) { pos++; pintar(quadros[pos]); }
  if (pos >= quadros.length - 1) { parar(); $("play").textContent = "de novo"; }
}
function parar() { tocando = false; clearInterval(timer); }
$("play").addEventListener("click", () => {
  if (tocando) { parar(); $("play").textContent = "continuar"; return; }
  if (pos >= quadros.length - 1) preparar(false);
  tocando = true; $("play").textContent = "pausar";
  const intervalo = Math.max(8, 220 / Number($("velocidade").value) ** 1.6);
  timer = setInterval(avancar, intervalo);
});
$("passo").addEventListener("click", () => { parar(); $("play").textContent = "continuar"; avancar(); });
$("embaralhar").addEventListener("click", () => preparar(true));
$("algoritmo").addEventListener("change", () => preparar(false));
$("tamanho").addEventListener("input", () => preparar(true));
$("velocidade").addEventListener("input", () => { $("vVelocidade").textContent = $("velocidade").value + "×"; if (tocando) { $("play").click(); $("play").click(); } });
preparar(true);
