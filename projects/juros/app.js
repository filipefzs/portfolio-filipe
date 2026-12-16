"use strict";
const $ = (id) => document.getElementById(id);
const brl = (v) => v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

function simular(inicial, mensal, taxaAnual, anos) {
  const taxaMes = Math.pow(1 + taxaAnual / 100, 1 / 12) - 1;
  let saldo = inicial, investido = inicial;
  const serie = [{ ano: 0, investido, jurosAno: 0, saldo }];
  for (let ano = 1; ano <= anos; ano++) {
    let jurosAno = 0;
    for (let m = 0; m < 12; m++) {
      const j = saldo * taxaMes;
      saldo += j + mensal; investido += mensal; jurosAno += j;
    }
    serie.push({ ano, investido, jurosAno, saldo });
  }
  return serie;
}
function desenhar(serie) {
  const cv = $("grafico"), dpr = window.devicePixelRatio || 1;
  const W = cv.clientWidth, H = 300;
  cv.width = W * dpr; cv.height = H * dpr;
  const ctx = cv.getContext("2d"); ctx.scale(dpr, dpr); ctx.clearRect(0, 0, W, H);
  const pad = { l: 10, r: 10, t: 16, b: 30 };
  const max = Math.max(...serie.map((s) => s.saldo)) * 1.08 || 1;
  const x = (i) => pad.l + (i / (serie.length - 1 || 1)) * (W - pad.l - pad.r);
  const y = (v) => H - pad.b - (v / max) * (H - pad.b - pad.t);
  const grad = ctx.createLinearGradient(0, pad.t, 0, H - pad.b);
  grad.addColorStop(0, "rgba(41,151,255,.5)"); grad.addColorStop(1, "rgba(41,151,255,0)");
  ctx.beginPath();
  serie.forEach((s, i) => i === 0 ? ctx.moveTo(x(i), y(s.saldo)) : ctx.lineTo(x(i), y(s.saldo)));
  ctx.lineTo(x(serie.length - 1), H - pad.b); ctx.lineTo(x(0), H - pad.b); ctx.closePath();
  ctx.fillStyle = grad; ctx.fill();
  const linha = (campo, cor, largura) => {
    ctx.beginPath(); ctx.strokeStyle = cor; ctx.lineWidth = largura; ctx.lineJoin = "round";
    serie.forEach((s, i) => i === 0 ? ctx.moveTo(x(i), y(s[campo])) : ctx.lineTo(x(i), y(s[campo])));
    ctx.stroke();
  };
  linha("investido", "#86868b", 2);
  linha("saldo", "#2997ff", 3);
  ctx.font = "12px -apple-system, Helvetica, Arial, sans-serif"; ctx.fillStyle = "#86868b"; ctx.textAlign = "center";
  const passo = Math.max(1, Math.ceil(serie.length / 8));
  serie.forEach((s, i) => { if (i % passo === 0 || i === serie.length - 1) ctx.fillText(`${s.ano}a`, x(i), H - 10); });
}
function render() {
  const inicial = Number($("inicial").value), mensal = Number($("mensal").value);
  const taxa = Number($("taxa").value), anos = Number($("anos").value);
  $("vInicial").textContent = brl(inicial);
  $("vMensal").textContent = brl(mensal) + "/mês";
  $("vTaxa").textContent = taxa.toLocaleString("pt-BR") + "% a.a.";
  $("vAnos").textContent = anos + (anos === 1 ? " ano" : " anos");
  const serie = simular(inicial, mensal, taxa, anos);
  const fim = serie[serie.length - 1];
  $("kFinal").textContent = brl(fim.saldo);
  $("kInvestido").textContent = brl(fim.investido);
  $("kJuros").textContent = brl(fim.saldo - fim.investido);
  desenhar(serie);
  $("corpo").innerHTML = serie.slice(1).map((s) =>
    `<tr><td>${s.ano}</td><td>${brl(s.investido)}</td><td>${brl(s.jurosAno)}</td><td><b>${brl(s.saldo)}</b></td></tr>`).join("");
}
for (const id of ["inicial", "mensal", "taxa", "anos"]) $(id).addEventListener("input", render);
window.addEventListener("resize", render);
render();
