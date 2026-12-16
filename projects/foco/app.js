"use strict";
const $ = (id) => document.getElementById(id);
const CIRC = 2 * Math.PI * 122;
$("anel").style.strokeDasharray = CIRC;

let total = 25 * 60, restante = total, rodando = false, timer = null, nomeModo = "foco";
let stats = JSON.parse(localStorage.getItem("foco-stats") || '{"sessoes":0,"minutos":0}');
let tarefas = JSON.parse(localStorage.getItem("foco-tarefas") || "[]");

function fmt(s) { return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; }
function pintar() {
  $("relogio").textContent = fmt(restante);
  $("anel").style.strokeDashoffset = CIRC * (1 - (total ? restante / total : 0));
  document.title = `${fmt(restante)} · foco`;
  $("sessoes").textContent = stats.sessoes;
  $("minutos").textContent = stats.minutos;
}
function bip() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [880, 1174].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.22);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.22 + 0.2);
      o.start(ctx.currentTime + i * 0.22); o.stop(ctx.currentTime + i * 0.22 + 0.22);
    });
  } catch (e) { /* sem áudio, sem problema */ }
}
function parar(rotulo) {
  rodando = false; clearInterval(timer); $("play").textContent = rotulo;
}
function concluir() {
  parar("começar"); bip();
  $("modo").textContent = nomeModo.startsWith("pausa") ? "pausa feita. bora voltar?" : "sessão concluída. respira.";
  if (!nomeModo.startsWith("pausa")) {
    stats.sessoes += 1; stats.minutos += Math.round(total / 60);
    localStorage.setItem("foco-stats", JSON.stringify(stats));
  }
  restante = total; pintar();
}
$("play").addEventListener("click", () => {
  if (rodando) { parar("continuar"); $("modo").textContent = "pausado"; return; }
  rodando = true; $("play").textContent = "pausar"; $("modo").textContent = nomeModo + " em andamento";
  const fim = Date.now() + restante * 1000;
  timer = setInterval(() => {
    restante = Math.max(0, Math.round((fim - Date.now()) / 1000));
    pintar();
    if (restante <= 0) concluir();
  }, 250);
});
$("reset").addEventListener("click", () => { parar("começar"); restante = total; $("modo").textContent = "pronto pra focar"; pintar(); });
document.querySelectorAll(".preset").forEach((b) => b.addEventListener("click", () => {
  document.querySelectorAll(".preset").forEach((x) => x.classList.remove("ativo"));
  b.classList.add("ativo");
  nomeModo = b.dataset.nome; total = restante = Number(b.dataset.min) * 60;
  parar("começar"); $("modo").textContent = "pronto pra " + nomeModo; pintar();
}));

function pintarTarefas() {
  $("vazio").style.display = tarefas.length ? "none" : "block";
  $("lista").innerHTML = "";
  tarefas.forEach((t, i) => {
    const li = document.createElement("li");
    if (t.feita) li.className = "feita";
    const check = document.createElement("input");
    check.type = "checkbox"; check.checked = t.feita;
    check.setAttribute("aria-label", "marcar tarefa como feita");
    check.addEventListener("change", () => { t.feita = check.checked; salvar(); pintarTarefas(); });
    const span = document.createElement("span"); span.textContent = t.texto;
    const del = document.createElement("button");
    del.className = "del"; del.type = "button"; del.textContent = "×";
    del.setAttribute("aria-label", "apagar tarefa");
    del.addEventListener("click", () => { tarefas.splice(i, 1); salvar(); pintarTarefas(); });
    li.append(check, span, del); $("lista").appendChild(li);
  });
}
function salvar() { localStorage.setItem("foco-tarefas", JSON.stringify(tarefas)); }
$("form").addEventListener("submit", (e) => {
  e.preventDefault();
  const texto = $("nova").value.trim();
  if (!texto) return;
  tarefas.push({ texto, feita: false }); $("nova").value = "";
  salvar(); pintarTarefas();
});
pintar(); pintarTarefas();
