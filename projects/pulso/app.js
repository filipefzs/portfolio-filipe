"use strict";
// dados fictícios de demonstração, determinísticos (mesma série a cada visita)
const MESES = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
const CANAIS = { loja: 1.0, online: 0.72, parceiros: 0.41 };
const dados = [];
for (let i = 0; i < 24; i++) {
  const ano = 2025 + Math.floor(i / 12), mes = MESES[i % 12];
  const sazonal = 1 + 0.28 * Math.sin((i % 12) / 12 * Math.PI * 2 - 1.2);
  const tendencia = 1 + i * 0.018;
  for (const [canal, peso] of Object.entries(CANAIS)) {
    const ruido = 1 + 0.12 * Math.sin(i * 7.3 + peso * 19);
    const pedidos = Math.round(420 * peso * sazonal * tendencia * ruido);
    const ticket = 148 * (canal === "online" ? 0.86 : canal === "parceiros" ? 1.24 : 1) * (1 + 0.05 * Math.cos(i * 1.7));
    dados.push({ idx: i, mes: `${mes}/${String(ano).slice(2)}`, canal, pedidos, receita: pedidos * ticket, ticket });
  }
}
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const num = (v) => v.toLocaleString("pt-BR");
const $ = (id) => document.getElementById(id);
let ordem = { k: "idx", dir: 1 };

function filtrados() {
  const meses = Number($("periodo").value), canal = $("canal").value;
  return dados.filter((d) => d.idx >= 24 - meses && (canal === "todos" || d.canal === canal));
}
function porMes(rows) {
  const map = new Map();
  for (const r of rows) {
    const m = map.get(r.idx) || { idx: r.idx, mes: r.mes, receita: 0, pedidos: 0 };
    m.receita += r.receita; m.pedidos += r.pedidos; map.set(r.idx, m);
  }
  return [...map.values()].sort((a, b) => a.idx - b.idx);
}
function variacao(serie, campo) {
  const metade = Math.floor(serie.length / 2);
  const a = serie.slice(0, metade).reduce((s, m) => s + m[campo], 0);
  const b = serie.slice(metade).reduce((s, m) => s + m[campo], 0);
  if (!a) return "";
  const p = (b / a - 1) * 100;
  return `${p >= 0 ? "▲" : "▼"} ${Math.abs(p).toFixed(1).replace(".", ",")}% vs. metade anterior`;
}
function desenhar(serie) {
  const cv = $("grafico"), dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = 320;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
  const padL = 8, padB = 30, padT = 18, max = Math.max(...serie.map((m) => m.receita)) * 1.12;
  const bw = (W - padL * 2) / serie.length;
  const grad = ctx.createLinearGradient(0, padT, 0, H - padB);
  grad.addColorStop(0, "#6db9ff"); grad.addColorStop(1, "#0040dd");
  ctx.font = "12px -apple-system, Helvetica, Arial, sans-serif"; ctx.textAlign = "center";
  serie.forEach((m, i) => {
    const h = (m.receita / max) * (H - padB - padT), x = padL + i * bw + bw * 0.18, w = bw * 0.64;
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, H - padB - h, w, h, [6, 6, 0, 0]); ctx.fill();
    ctx.fillStyle = "#86868b";
    if (serie.length <= 12 || i % 2 === 0) ctx.fillText(m.mes, x + w / 2, H - 10);
  });
  ctx.strokeStyle = "#c7c7cc"; ctx.lineWidth = 2.5; ctx.beginPath();
  serie.forEach((m, i) => {
    const janela = serie.slice(Math.max(0, i - 2), i + 1);
    const media = janela.reduce((s, x) => s + x.receita, 0) / janela.length;
    const x = padL + i * bw + bw / 2, y = H - padB - (media / max) * (H - padB - padT);
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  });
  ctx.stroke();
}
function render() {
  const rows = filtrados(), serie = porMes(rows);
  const receita = rows.reduce((s, r) => s + r.receita, 0);
  const pedidos = rows.reduce((s, r) => s + r.pedidos, 0);
  const melhor = serie.reduce((a, b) => (b.receita > a.receita ? b : a), serie[0]);
  $("kReceita").textContent = brl(receita);
  $("kReceitaVar").textContent = variacao(serie, "receita");
  $("kPedidos").textContent = num(pedidos);
  $("kPedidosVar").textContent = variacao(serie, "pedidos");
  $("kTicket").textContent = brl(pedidos ? receita / pedidos : 0);
  $("kMes").textContent = melhor.mes;
  $("kMesVal").textContent = brl(melhor.receita);
  desenhar(serie);

  const busca = $("busca").value.trim().toLowerCase();
  const visiveis = rows
    .filter((r) => !busca || r.mes.includes(busca) || r.canal.includes(busca))
    .sort((a, b) => {
      const va = a[ordem.k], vb = b[ordem.k];
      return (typeof va === "string" ? va.localeCompare(vb) : va - vb) * ordem.dir;
    });
  document.querySelector("#tabela tbody").innerHTML = visiveis.map((r) =>
    `<tr><td>${r.mes}</td><td>${r.canal}</td><td>${num(r.pedidos)}</td><td>${brl(r.receita)}</td><td>${brl(r.ticket)}</td></tr>`).join("");
  $("vazio").style.display = visiveis.length ? "none" : "block";
}
for (const id of ["periodo", "canal", "busca"]) $(id).addEventListener("input", render);
document.querySelectorAll("th button").forEach((b) => b.addEventListener("click", () => {
  const k = b.dataset.k === "mes" ? "idx" : b.dataset.k;
  ordem.dir = ordem.k === k ? -ordem.dir : 1; ordem.k = k; render();
}));
$("csv").addEventListener("click", () => {
  const linhas = [["mes", "canal", "pedidos", "receita", "ticket_medio"],
    ...filtrados().map((r) => [r.mes, r.canal, r.pedidos, r.receita.toFixed(2), r.ticket.toFixed(2)])];
  const blob = new Blob(["\ufeff" + linhas.map((l) => l.join(";")).join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = "pulso-dados-demo.csv"; a.click();
  URL.revokeObjectURL(a.href);
});
window.addEventListener("resize", render);
render();
