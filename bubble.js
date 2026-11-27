const canvas = document.getElementById('sortCanvas');
const ctx = canvas.getContext('2d');
const actionText = document.getElementById('action-text');
const startBtn = document.getElementById('start-btn');
const shuffleBtn = document.getElementById('shuffle-btn');
const speedInput = document.getElementById('speed');

let items = [];
let isSorting = false;
let stopRequested = false;

// Boshlang'ich massivni yaratish
function initArray() {
  const values = [5, 2, 8, 1, 6, 3, 7, 4];
  items = values.map((val, idx) => ({
    val,
    x: getSlotX(idx),
    y: 0,
    state: 'default' // 'default', 'compare', 'swap', 'sorted'
  }));
  highlightLine(null);
  actionText.textContent = 'Ready to sort';
  drawScene(null, null);
}

function getSlotX(index) {
  const startX = 110;
  const gap = 52;
  return startX + index * gap;
}

function highlightLine(lineNum) {
  document.querySelectorAll('.code-line').forEach(el => {
    el.classList.toggle('active', Number(el.dataset.line) === lineNum);
  });
}

function sleep(ms) {
  const factor = 6 - Number(speedInput.value);
  return new Promise(resolve => setTimeout(resolve, ms * (factor * 0.45)));
}

// Sahna, O'rgimchak-odam va bloklarni chizish
function drawScene(targetA, targetB) {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Orqa fondagi xira o'rgimchak to'ri
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  for (let r = 60; r <= 240; r += 60) {
    ctx.beginPath();
    ctx.arc(310, 40, r, 0, Math.PI);
    ctx.stroke();
  }

  // Platforma (taglik)
  const baseY = 255;
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.roundRect(85, baseY, 450, 14, 6);
  ctx.fill();

  // O'rgimchak-odam koordinatasi
  let spideyX = 310;
  let spideyY = 75;
  if (targetA && targetB) {
    spideyX = (targetA.x + targetB.x) / 2 + 20;
    spideyY = 82 + Math.sin(Date.now() * 0.008) * 3;
  }

  // Tepadan osilib turgan asosiy ip
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(spideyX, 0);
  ctx.lineTo(spideyX, spideyY - 18);
  ctx.stroke();

  // Bloklarga otilgan ikkita o'rgimchak to'ri
  if (targetA && targetB) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(spideyX - 10, spideyY + 12);
    ctx.lineTo(targetA.x + 20, baseY - targetA.val * 12 - targetA.y);
    ctx.moveTo(spideyX + 10, spideyY + 12);
    ctx.lineTo(targetB.x + 20, baseY - targetB.val * 12 - targetB.y);
    ctx.stroke();
  }

  // O'rgimchak-odamni chizish (minimalistik vektor)
  drawSpidey(spideyX, spideyY);

  // Bloklarni chizish
  items.forEach(item => {
    const w = 40;
    const h = item.val * 12 + 16;
    const x = item.x;
    const y = baseY - h - item.y;

    let color = '#3b82f6'; // Oddiy (ko'k)
    if (item.state === 'compare') color = '#f59e0b'; // Solishtirish (sariq)
    if (item.state === 'swap') color = '#ef4444';    // Almashtirish (qizil)
    if (item.state === 'sorted') color = '#22c55e';  // Saralangan (yashil)

    // Blok soyasi va 3D ustki qismi
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();

    // Yuqori yorug' qirrasi
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.fillRect(x + 2, y + 2, w - 4, 6);

    // Raqam
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Segoe UI';
    ctx.textAlign = 'center';
    ctx.fillText(item.val, x + w / 2, y + h / 2 + 6);
  });
}

function drawSpidey(x, y) {
  ctx.save();
  ctx.translate(x, y);

  // Oyoqlar
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, -10); ctx.lineTo(-12, -22); ctx.lineTo(-5, -30);
  ctx.moveTo(4, -10);  ctx.lineTo(12, -22);  ctx.lineTo(5, -30);
  ctx.stroke();

  // Tana (ko'k va qizil)
  ctx.fillStyle = '#1d4ed8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 9, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.ellipse(0, 2, 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();

  // Qo'llar
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(-7, 5); ctx.lineTo(-15, 16);
  ctx.moveTo(7, 5);  ctx.lineTo(15, 16);
  ctx.stroke();

  // Bosh (teskari osilgan)
  ctx.fillStyle = '#dc2626';
  ctx.beginPath();
  ctx.arc(0, 14, 7.5, 0, Math.PI * 2);
  ctx.fill();

  // Oq ko'zlar
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.ellipse(-3, 15, 2.5, 1.5, -0.3, 0, Math.PI * 2);
  ctx.ellipse(3, 15, 2.5, 1.5, 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

// Silliq joy almashtirish animatsiyasi
async function animateSwap(idxA, idxB) {
  const itemA = items[idxA];
  const itemB = items[idxB];
  const startXA = itemA.x;
  const startXB = itemB.x;
  const frames = 24;

  for (let f = 1; f <= frames; f++) {
    if (stopRequested) return;
    const t = f / frames;
    const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

    itemA.x = startXA + (startXB - startXA) * ease;
    itemB.x = startXB + (startXA - startXB) * ease;
    itemA.y = Math.sin(t * Math.PI) * 26;
    itemB.y = Math.sin(t * Math.PI) * 14;

    drawScene(itemA, itemB);
    await new Promise(r => requestAnimationFrame(r));
  }

  itemA.y = 0;
  itemB.y = 0;
  [items[idxA], items[idxB]] = [items[idxB], items[idxA]];
}

// Bubble Sort algoritmi
async function runBubbleSort() {
  if (isSorting) return;
  isSorting = true;
  stopRequested = false;
  startBtn.disabled = true;

  const n = items.length;
  highlightLine(2);
  await sleep(300);

  for (let p = 0; p < n - 1; p++) {
    if (stopRequested) break;
    highlightLine(3);
    let swapped = false;
    highlightLine(4);
    await sleep(250);

    for (let i = 0; i < n - 1 - p; i++) {
      if (stopRequested) break;
      highlightLine(5);

      items[i].state = 'compare';
      items[i + 1].state = 'compare';
      actionText.textContent = `compare a[${i}], a[${i + 1}]`;
      highlightLine(6);
      drawScene(items[i], items[i + 1]);
      await sleep(450);

      if (items[i].val > items[i + 1].val) {
        items[i].state = 'swap';
        items[i + 1].state = 'swap';
        actionText.textContent = `swap a[${i}], a[${i + 1}]`;
        highlightLine(7);
        await animateSwap(i, i + 1);
        swapped = true;
        highlightLine(8);
        await sleep(200);
      }

      items[i].state = 'default';
      items[i + 1].state = 'default';
    }

    items[n - 1 - p].state = 'sorted';
    drawScene(null, null);

    highlightLine(9);
    if (!swapped) {
      highlightLine(10);
      await sleep(300);
      break;
    }
  }

  if (!stopRequested) {
    items.forEach(it => it.state = 'sorted');
    actionText.textContent = 'Sorted! ✓';
    highlightLine(null);
    drawScene(null, null);
  }

  isSorting = false;
  startBtn.disabled = false;
}

startBtn.onclick = runBubbleSort;
shuffleBtn.onclick = () => {
  stopRequested = true;
  setTimeout(() => {
    isSorting = false;
    startBtn.disabled = false;
    initArray();
  }, 80);
};

initArray();