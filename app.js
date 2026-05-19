(() => {
  const TOTAL = 100;
  const STORAGE_KEY = "rifa_grid_v1";

  // UI
  const elNumbers = document.getElementById("numbers");
  const elWinner = document.getElementById("winner");
  const elHint = document.getElementById("hint");
  const elSoldCount = document.getElementById("soldCount");
  const elWinnerCount = document.getElementById("winnerCount");
  const elEligibleCount = document.getElementById("eligibleCount");
  const elSearch = document.getElementById("search");
  const elTitle = document.getElementById("raffleTitleText");
  const inputPrice = document.getElementById("price");

  const btnDraw = document.getElementById("btnDraw");
  const btnImage = document.getElementById("btnImage");
  const btnReset = document.getElementById("btnReset");
  const btnClearWinners = document.getElementById("btnClearWinners");

  // Panel
  const elPanelNum = document.getElementById("panelNum");
  const elInfoBox = document.getElementById("infoBox");
  const btnClosePanel = document.getElementById("btnClosePanel");
  const btnNotSold = document.getElementById("btnNotSold");
  const btnSold = document.getElementById("btnSold");
  const inputBuyer = document.getElementById("buyer");
  const btnMarkWinner = document.getElementById("btnMarkWinner");
  const btnUnwin = document.getElementById("btnUnwin");
  const btnCopySold = document.getElementById("btnCopySold");
  const btnExport = document.getElementById("btnExport");

  const toast = document.getElementById("toast");

  // Estado
  // sold: { [n]: "comprador" }  -> vendido (verde en web, rojo en export)
  // winners: Set(n)             -> ganador (dorado)
  let sold = {};
  let winners = new Set();
  let selected = null;
  let price = 0;

  const showToast = (msg) => {
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => toast.classList.remove("show"), 1500);
  };

  const save = () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        sold,
        winners: Array.from(winners),
        price,
      })
    );
  };

  const load = () => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    try {
      const data = JSON.parse(raw);
      sold = data.sold && typeof data.sold === "object" ? data.sold : {};
      winners = new Set(Array.isArray(data.winners) ? data.winners : []);
      price = Number(data.price) || 0;
      if (inputPrice) inputPrice.value = price ? String(price) : "";
    } catch {
      // ignore
    }
  };

  const isSold = (n) => Object.prototype.hasOwnProperty.call(sold, n);
  const isWinner = (n) => winners.has(n);

  // Elegibles: SOLO vendidos, excluyendo ganadores
  const eligible = () =>
    Object.keys(sold)
      .map(Number)
      .filter((n) => !winners.has(n));

  const formatStamp = (d = new Date()) =>
    d.toLocaleString("es-AR", { hour12: false });

  const renderStats = () => {
    const soldCount = Object.keys(sold).length;
    const winnerCount = winners.size;
    const eligCount = eligible().length;

    if (elSoldCount) elSoldCount.textContent = String(soldCount);
    if (elWinnerCount) elWinnerCount.textContent = String(winnerCount);
    if (elEligibleCount) elEligibleCount.textContent = String(eligCount);

    if (btnDraw) btnDraw.disabled = eligCount === 0;

    if (elHint) {
      elHint.innerHTML =
        eligCount === 0
          ? `No hay números <b>vendidos</b> disponibles para sortear. (Marcá algunos).`
          : `Listo: el sorteo elige solo entre los <b>${eligCount}</b> números vendidos.`;
    }
  };

  const setSelected = (n) => {
    selected = n;
    if (elPanelNum) elPanelNum.textContent = n ? `#${n}` : "—";

    if (!n) {
      if (inputBuyer) {
        inputBuyer.value = "";
        inputBuyer.disabled = true;
      }
      if (elInfoBox) elInfoBox.textContent = "Seleccioná un número del tablero.";
      if (btnNotSold) btnNotSold.classList.remove("active", "notSold");
      if (btnSold) btnSold.classList.remove("active", "sold");
      if (btnMarkWinner) btnMarkWinner.disabled = true;
      if (btnUnwin) btnUnwin.disabled = true;
      return;
    }

    const soldState = isSold(n);
    const winnerState = isWinner(n);

    if (btnNotSold) {
      btnNotSold.classList.toggle("active", !soldState);
      btnNotSold.classList.toggle("notSold", !soldState);
    }
    if (btnSold) {
      btnSold.classList.toggle("active", soldState);
      btnSold.classList.toggle("sold", soldState);
    }

    if (inputBuyer) {
      inputBuyer.disabled = !soldState;
      inputBuyer.value = soldState ? sold[n] || "" : "";
    }

    if (btnMarkWinner) btnMarkWinner.disabled = !soldState || winnerState;
    if (btnUnwin) btnUnwin.disabled = !winnerState;

    if (!elInfoBox) return;

    if (winnerState) {
      elInfoBox.innerHTML =
        `Este número ya <b>ganó</b>. No vuelve a salir.<br/>` +
        `Podés “Deshacer ganador” si fue error.`;
    } else if (soldState) {
      elInfoBox.innerHTML =
        `Está <b>vendido</b> y puede salir.<br/>` +
        `Compró: <b>${sold[n] || "—"}</b>`;
    } else {
      elInfoBox.innerHTML =
        `Está <b>no vendido</b>.<br/>No puede salir hasta marcarlo como vendido.`;
    }
  };

  const renderNumbers = () => {
    if (!elNumbers) return;

    const f = (elSearch?.value || "").trim();
    const want = f ? Number(f) : null;

    elNumbers.innerHTML = "";
    for (let i = 1; i <= TOTAL; i++) {
      const div = document.createElement("div");
      div.className = "num";
      div.textContent = i;
      div.setAttribute("role", "listitem");

      if (isSold(i)) div.classList.add("sold");
      if (isWinner(i)) div.classList.add("won");
      if (selected === i) div.classList.add("selected");
      if (want && i !== want) div.classList.add("dim");

      div.addEventListener("click", () => {
        setSelected(i);
        renderNumbers();
      });

      elNumbers.appendChild(div);
    }
  };

  const animateWinner = (n) => {
    if (!elWinner) return;
    elWinner.textContent = String(n);

    try {
      elWinner.animate(
        [
          { transform: "translateY(8px) scale(.96)", filter: "blur(.6px)", opacity: 0.7 },
          { transform: "translateY(0px) scale(1)", filter: "blur(0px)", opacity: 1 },
        ],
        { duration: 280, easing: "cubic-bezier(.2,.9,.2,1)" }
      );
    } catch {
      // anim optional
    }
  };

  const draw = async () => {
    const pool = eligible();
    if (pool.length === 0) {
      showToast("No hay vendidos disponibles.");
      return;
    }

    if (btnDraw) btnDraw.disabled = true;

    // mini ruleta
    const spins = 18;
    for (let i = 0; i < spins; i++) {
      const temp = pool[Math.floor(Math.random() * pool.length)];
      if (elWinner) elWinner.textContent = String(temp);
      await new Promise((r) => setTimeout(r, 35 + i * 6));
    }

    const winner = pool[Math.floor(Math.random() * pool.length)];
    winners.add(winner);
    save();

    animateWinner(winner);

    const buyer = (sold[winner] || "").trim();
    if (elHint) {
      elHint.innerHTML = buyer
        ? `Ganó el <b>#${winner}</b> — <b>${buyer}</b>`
        : `Ganó el <b>#${winner}</b>. (Sin comprador cargado)`;
    }

    if (selected === winner) setSelected(winner);

    renderNumbers();
    renderStats();
    showToast(`Ganador: #${winner}`);

    if (btnDraw) btnDraw.disabled = eligible().length === 0;
  };

  const resetAll = () => {
    sold = {};
    winners = new Set();
    selected = null;
    price = 0;

    localStorage.removeItem(STORAGE_KEY);
    if (inputPrice) inputPrice.value = "";

    if (elWinner) elWinner.textContent = "—";
    if (elHint) elHint.innerHTML = `Marcá números como <b>vendidos</b> para poder sortear.`;

    setSelected(null);
    renderNumbers();
    renderStats();
    showToast("Reiniciado.");
  };

  const clearWinnersOnly = () => {
    winners = new Set();
    save();
    if (selected) setSelected(selected);
    renderNumbers();
    renderStats();
    showToast("Ganadores limpiados.");
  };

  const setSoldState = (n, soldState) => {
    if (!n) return;

    if (soldState) {
      if (!isSold(n)) sold[n] = "";
      showToast(`#${n} vendido`);
    } else {
      if (isSold(n)) delete sold[n];
      showToast(`#${n} no vendido`);
    }

    save();
    setSelected(n);
    renderNumbers();
    renderStats();
  };

  const markWinner = (n) => {
    if (!n) return;
    if (!isSold(n)) {
      showToast("Solo podés marcar ganador un vendido.");
      return;
    }
    if (isWinner(n)) return;

    winners.add(n);
    save();
    setSelected(n);
    renderNumbers();
    renderStats();
    showToast(`#${n} marcado como ganador`);
  };

  const unwin = (n) => {
    if (!n) return;
    if (!isWinner(n)) return;

    winners.delete(n);
    save();
    setSelected(n);
    renderNumbers();
    renderStats();
    showToast(`#${n} volvió a estar elegible si está vendido`);
  };

  const copySoldList = async () => {
    const list = Object.keys(sold)
      .map(Number)
      .sort((a, b) => a - b)
      .map((n) => `#${n} - ${sold[n] || "—"}`)
      .join("\n");

    try {
      await navigator.clipboard.writeText(list);
      showToast("Vendidos copiados.");
    } catch {
      const ta = document.createElement("textarea");
      ta.value = list;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
      showToast("Vendidos copiados.");
    }
  };

  const exportCSV = () => {
    const rows = [["numero", "comprador", "vendido", "ganador", "precio_global"]];
    for (let i = 1; i <= TOTAL; i++) {
      const vendido = isSold(i);
      const ganador = isWinner(i);
      const comprador = vendido ? sold[i] || "" : "";
      rows.push([i, comprador.replaceAll('"', '""'), vendido ? "SI" : "NO", ganador ? "SI" : "NO", price || 0]);
    }
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "rifa_numeros.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("CSV descargado.");
  };

  // ----------------- EXPORT PNG (fondo export_bg.jpg) -----------------
  const roundRect = (ctx, x, y, w, h, r) => {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  };

  const drawCover = (ctx, img, w, h) => {
    const iw = img.width, ih = img.height;
    const scale = Math.max(w / iw, h / ih);
    const nw = iw * scale, nh = ih * scale;
    const x = (w - nw) / 2;
    const y = (h - nh) / 2;
    ctx.drawImage(img, x, y, nw, nh);
  };

  const loadImage = (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });

  const generateGridImage = async () => {
    const W = 1080, H = 1920;
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");

    const EXPORT_BG_FILE = "export_bg.jpg"; // poné este archivo en la carpeta

    const paintFallback = () => {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#0b0b10");
      bg.addColorStop(0.55, "#121226");
      bg.addColorStop(1, "#0b0b10");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    };

    // Fondo
    try {
      const img = await loadImage(EXPORT_BG_FILE);
      drawCover(ctx, img, W, H);

      const overlay = ctx.createLinearGradient(0, 0, 0, H);
      overlay.addColorStop(0, "rgba(0,0,0,.30)");
      overlay.addColorStop(0.55, "rgba(0,0,0,.58)");
      overlay.addColorStop(1, "rgba(0,0,0,.78)");
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, W, H);
    } catch {
      paintFallback();
    }

    // Texto arriba
    const title = (elTitle?.textContent || "Sorteo / Rifa").trim();
    const stamp = `Actualizado: ${formatStamp(new Date())}`;
    const priceText = `Valor: $${Number(price || 0)}`;

    ctx.fillStyle = "rgba(255,255,255,.95)";
    ctx.font = "900 64px ui-sans-serif, system-ui, Segoe UI, Arial";
    ctx.textAlign = "left";
    ctx.fillText(title, 70, 120);

    ctx.fillStyle = "rgba(255,255,255,.70)";
    ctx.font = "650 28px ui-sans-serif, system-ui, Segoe UI, Arial";
    ctx.fillText(stamp, 70, 165);

    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(255,255,255,.92)";
    ctx.font = "950 36px ui-sans-serif, system-ui, Segoe UI, Arial";
    ctx.fillText(priceText, W - 70, 165);
    ctx.textAlign = "left";

    // Contenedor grilla
    const gridX = 70, gridY = 220;
    const gridW = W - 140, gridH = H - gridY - 90;

    ctx.fillStyle = "rgba(18,18,22,.45)";
    ctx.strokeStyle = "rgba(255,255,255,.12)";
    ctx.lineWidth = 2;
    roundRect(ctx, gridX, gridY, gridW, gridH, 36);
    ctx.fill();
    ctx.stroke();

    // Grilla 10x10
    const cols = 10;
    const pad = 34;
    const innerX = gridX + pad;
    const innerY = gridY + pad;
    const innerW = gridW - pad * 2;
    const innerH = gridH - pad * 2;

    const gap = 14;
    const cellW = (innerW - gap * (cols - 1)) / cols;
    const cellH = (innerH - gap * (cols - 1)) / cols; // 10 filas
    const radius = 18;

    for (let n = 1; n <= 100; n++) {
      const idx = n - 1;
      const r = Math.floor(idx / cols);
      const c = idx % cols;

      const x = innerX + c * (cellW + gap);
      const y = innerY + r * (cellH + gap);

      const soldState = isSold(n);
      const winnerState = isWinner(n);

      // Exportación: vendidos -> ROJO, ganadores -> DORADO, resto gris
      let fill = "rgba(255,255,255,.06)";
      let stroke = "rgba(255,255,255,.10)";

      if (soldState && !winnerState) {
        fill = "rgba(239,68,68,.20)";
        stroke = "rgba(239,68,68,.42)";
      }
      if (winnerState) {
        fill = "rgba(245,158,11,.20)";
        stroke = "rgba(245,158,11,.38)";
      }

      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 2;
      roundRect(ctx, x, y, cellW, cellH, radius);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "rgba(255,255,255,.95)";
      ctx.font = "950 34px ui-sans-serif, system-ui, Segoe UI, Arial";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(n), x + cellW / 2, y + cellH / 2);
    }

    // Descargar
    const url = canvas.toDataURL("image/png");
    const a = document.createElement("a");
    a.href = url;
    a.download = "estado_grilla_sorteo.png";
    a.click();
    showToast("Imagen descargada (PNG).");
  };

  // Eventos
  btnDraw?.addEventListener("click", draw);
  btnImage?.addEventListener("click", () => generateGridImage());
  btnReset?.addEventListener("click", resetAll);
  btnClearWinners?.addEventListener("click", clearWinnersOnly);

  elSearch?.addEventListener("input", renderNumbers);

  btnClosePanel?.addEventListener("click", () => {
    selected = null;
    setSelected(null);
    renderNumbers();
  });

  btnNotSold?.addEventListener("click", () => setSoldState(selected, false));
  btnSold?.addEventListener("click", () => setSoldState(selected, true));

  inputBuyer?.addEventListener("input", () => {
    if (!selected) return;
    if (!isSold(selected)) return;
    sold[selected] = inputBuyer.value;
    save();
    setSelected(selected);
  });

  btnMarkWinner?.addEventListener("click", () => markWinner(selected));
  btnUnwin?.addEventListener("click", () => unwin(selected));

  btnCopySold?.addEventListener("click", copySoldList);
  btnExport?.addEventListener("click", exportCSV);

  inputPrice?.addEventListener("input", () => {
    price = Number(inputPrice.value) || 0;
    save();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter") draw();
    if (e.key === "Escape") {
      selected = null;
      setSelected(null);
      renderNumbers();
    }
  });

  // Init
  load();
  setSelected(null);
  renderNumbers();
  renderStats();
})();