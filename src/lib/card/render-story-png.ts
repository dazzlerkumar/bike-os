import {
  formatInr,
  formatNumberIn,
  type SmartRcViewModel,
} from "./smart-rc.ts";

const STORY_WIDTH = 1080;
const STORY_HEIGHT = 1920;
const CARD_X = 72;
const CARD_WIDTH = STORY_WIDTH - CARD_X * 2;
const CARD_HEIGHT = Math.round(CARD_WIDTH / 1.586);
const CARD_RADIUS = 34;

const SANS_STACK =
  '"Geist", "SF Pro Display", "Avenir Next", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
const CONDENSED_STACK =
  '"Barlow Condensed", "DIN Condensed", "Arial Narrow", sans-serif';
const MONO_STACK =
  '"Geist Mono", "SF Mono", ui-monospace, SFMono-Regular, Menlo, monospace';

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (
    clipped.length > 1 &&
    ctx.measureText(`${clipped}…`).width > maxWidth
  ) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = src;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const imgRatio = img.width / img.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.width;
  let sh = img.height;

  if (imgRatio > boxRatio) {
    sw = img.height * boxRatio;
    sx = (img.width - sw) / 2;
  } else {
    sh = img.width / boxRatio;
    sy = (img.height - sh) / 2;
  }

  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawCardBase(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  ctx.save();
  ctx.shadowColor = "rgba(17, 36, 56, 0.16)";
  ctx.shadowBlur = 44;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 18;
  roundRectPath(ctx, x, y, w, h, CARD_RADIUS);
  const baseGrad = ctx.createLinearGradient(x, y, x + w, y + h);
  baseGrad.addColorStop(0, "#ffffff");
  baseGrad.addColorStop(0.55, "#f5f9fc");
  baseGrad.addColorStop(1, "#ebf2f7");
  ctx.fillStyle = baseGrad;
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, CARD_RADIUS);
  ctx.clip();

  const blueGlow = ctx.createRadialGradient(
    x + w * 0.14,
    y + h * 0.04,
    10,
    x + w * 0.14,
    y + h * 0.04,
    w * 0.58,
  );
  blueGlow.addColorStop(0, "rgba(186, 214, 236, 0.52)");
  blueGlow.addColorStop(1, "rgba(186, 214, 236, 0)");
  ctx.fillStyle = blueGlow;
  ctx.fillRect(x, y, w, h);

  const redGlow = ctx.createRadialGradient(
    x + w * 0.9,
    y + h * 0.96,
    10,
    x + w * 0.9,
    y + h * 0.96,
    w * 0.5,
  );
  redGlow.addColorStop(0, "rgba(254, 226, 226, 0.44)");
  redGlow.addColorStop(1, "rgba(254, 226, 226, 0)");
  ctx.fillStyle = redGlow;
  ctx.fillRect(x, y, w, h);

  ctx.strokeStyle = "rgba(35, 92, 148, 0.045)";
  ctx.lineWidth = 1.5;
  for (let r = 36; r < 520; r += 26) {
    ctx.beginPath();
    ctx.arc(x + w * 1.02, y + h * 0.5, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(209, 36, 47, 0.03)";
  for (let r = 42; r < 420; r += 34) {
    ctx.beginPath();
    ctx.arc(x - w * 0.04, y + h * 0.2, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  const holo = ctx.createLinearGradient(x, y, x + w, y + h);
  holo.addColorStop(0.2, "rgba(96, 165, 250, 0)");
  holo.addColorStop(0.38, "rgba(96, 165, 250, 0.11)");
  holo.addColorStop(0.49, "rgba(244, 114, 182, 0.08)");
  holo.addColorStop(0.6, "rgba(52, 211, 153, 0.09)");
  holo.addColorStop(0.76, "rgba(251, 191, 36, 0)");
  ctx.fillStyle = holo;
  ctx.fillRect(x, y, w, h);
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, x, y, w, h, CARD_RADIUS);
  ctx.strokeStyle = "rgba(25, 52, 79, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawBikePlaceholder(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  bikeCode: string,
) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, "#dbe7f2");
  grad.addColorStop(1, "#c2d6e7");
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  const cx = x + w / 2;
  const cy = y + h * 0.44;
  ctx.save();
  ctx.strokeStyle = "#1d4e89";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.arc(cx - 52, cy + 28, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx + 52, cy + 28, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 52, cy + 28);
  ctx.lineTo(cx - 12, cy - 8);
  ctx.lineTo(cx + 28, cy - 8);
  ctx.lineTo(cx + 52, cy + 28);
  ctx.moveTo(cx - 12, cy - 8);
  ctx.lineTo(cx - 2, cy + 24);
  ctx.lineTo(cx + 28, cy - 8);
  ctx.moveTo(cx + 28, cy - 8);
  ctx.lineTo(cx + 42, cy - 28);
  ctx.lineTo(cx + 24, cy - 30);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#1d4e89";
  ctx.font = `700 20px ${MONO_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(bikeCode, cx, y + h * 0.72);
}

function resolveCondensedFont(): string {
  if (typeof document === "undefined") return CONDENSED_STACK;
  const el = document.querySelector(".font-card-condensed");
  if (!el) return CONDENSED_STACK;
  const computed = getComputedStyle(el).fontFamily;
  return computed ? `${computed}, ${CONDENSED_STACK}` : CONDENSED_STACK;
}

function drawFrontCard(
  ctx: CanvasRenderingContext2D,
  vm: SmartRcViewModel,
  x: number,
  y: number,
  w: number,
  h: number,
  photoImg: HTMLImageElement | null,
  condensedFont: string,
) {
  drawCardBase(ctx, x, y, w, h);

  const pad = 42;
  const innerX = x + pad;
  const innerRight = x + w - pad;
  const topY = y + pad;

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#355b7d";
  ctx.font = `600 18px ${SANS_STACK}`;
  ctx.fillText("STATE OF", innerX, topY);

  ctx.fillStyle = "#1b3f5e";
  ctx.font = `800 50px ${condensedFont}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText("RIDERS", innerX, topY + 60);

  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#141b24";
  ctx.font = `800 34px ${SANS_STACK}`;
  ctx.fillText("RIDE CARD", innerRight, topY + 38);

  ctx.fillStyle = "#355b7d";
  ctx.font = `600 18px ${MONO_STACK}`;
  ctx.fillText(String(vm.year), innerRight, topY + 60);

  const headerLineY = topY + 76;
  ctx.strokeStyle = "rgba(27, 63, 94, 0.22)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, headerLineY);
  ctx.lineTo(innerRight, headerLineY);
  ctx.stroke();

  const photoX = innerX;
  const photoY = headerLineY + 40;
  const photoW = 266;
  const photoH = 202;

  ctx.save();
  ctx.shadowColor = "rgba(17, 36, 56, 0.16)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  roundRectPath(ctx, photoX, photoY, photoW, photoH, 18);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  ctx.save();
  roundRectPath(ctx, photoX + 4, photoY + 4, photoW - 8, photoH - 8, 15);
  ctx.clip();
  if (photoImg) {
    drawCoverImage(
      ctx,
      photoImg,
      photoX + 4,
      photoY + 4,
      photoW - 8,
      photoH - 8,
    );
  } else {
    drawBikePlaceholder(
      ctx,
      photoX + 4,
      photoY + 4,
      photoW - 8,
      photoH - 8,
      vm.bikeCode,
    );
  }
  const stripGrad = ctx.createLinearGradient(
    0,
    photoY + photoH - 54,
    0,
    photoY + photoH,
  );
  stripGrad.addColorStop(0, "rgba(0,0,0,0)");
  stripGrad.addColorStop(1, "rgba(0,0,0,0.74)");
  ctx.fillStyle = stripGrad;
  ctx.fillRect(photoX + 4, photoY + photoH - 54, photoW - 8, 50);

  ctx.fillStyle = "#ffffff";
  ctx.font = `700 17px ${MONO_STACK}`;
  ctx.textAlign = "left";
  ctx.textBaseline = "bottom";
  ctx.fillText(
    fitText(ctx, `${vm.bikeCode} • ${vm.displayReg}`, photoW - 28),
    photoX + 16,
    photoY + photoH - 13,
  );
  ctx.restore();

  const chipX = photoX;
  const chipY = photoY + photoH + 28;
  roundRectPath(ctx, chipX, chipY, 82, 60, 11);
  const chipGrad = ctx.createLinearGradient(
    chipX,
    chipY,
    chipX + 82,
    chipY + 60,
  );
  chipGrad.addColorStop(0, "#e7c97f");
  chipGrad.addColorStop(0.4, "#f5e2a8");
  chipGrad.addColorStop(0.7, "#c9a24e");
  chipGrad.addColorStop(1, "#eed58e");
  ctx.fillStyle = chipGrad;
  ctx.fill();
  ctx.strokeStyle = "rgba(120, 86, 20, 0.45)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(chipX + 4, chipY + 30);
  ctx.lineTo(chipX + 78, chipY + 30);
  ctx.moveTo(chipX + 27, chipY + 4);
  ctx.lineTo(chipX + 27, chipY + 56);
  ctx.moveTo(chipX + 55, chipY + 4);
  ctx.lineTo(chipX + 55, chipY + 56);
  ctx.stroke();
  roundRectPath(ctx, chipX + 27, chipY + 16, 28, 28, 4);
  ctx.stroke();

  const sealCx = chipX + 132;
  const sealCy = chipY + 30;
  ctx.save();
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, 28, 0, Math.PI * 2);
  ctx.clip();
  const sealGrad = ctx.createLinearGradient(
    sealCx - 28,
    sealCy - 28,
    sealCx + 28,
    sealCy + 28,
  );
  sealGrad.addColorStop(0, "#bfdbfe");
  sealGrad.addColorStop(0.35, "#fbcfe8");
  sealGrad.addColorStop(0.68, "#bbf7d0");
  sealGrad.addColorStop(1, "#fde68a");
  ctx.fillStyle = sealGrad;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(sealCx, sealCy, 28, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = "rgba(20,27,36,0.75)";
  ctx.font = `900 16px ${SANS_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TM", sealCx, sealCy);

  const infoX = photoX + photoW + 44;
  const infoW = innerRight - infoX;

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#64748b";
  ctx.font = `700 17px ${MONO_STACK}`;
  ctx.fillText("OWNER", infoX, photoY + 2);

  if (vm.handle) {
    ctx.textAlign = "right";
    ctx.fillStyle = "#d1242f";
    ctx.font = `700 22px ${MONO_STACK}`;
    ctx.fillText(
      fitText(ctx, vm.handle, infoW * 0.48),
      innerRight,
      photoY + 20,
    );
  }

  ctx.textAlign = "left";
  ctx.fillStyle = "#141b24";
  ctx.font = `800 36px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, vm.ownerName, vm.handle ? infoW * 0.56 : infoW),
    infoX,
    photoY + 24,
  );

  const midRowY = photoY + 88;
  ctx.fillStyle = "#64748b";
  ctx.font = `700 16px ${MONO_STACK}`;
  ctx.fillText("MACHINE", infoX, midRowY);
  ctx.fillText("SINCE", infoX + infoW * 0.68, midRowY);

  ctx.fillStyle = "#141b24";
  ctx.font = `700 27px ${SANS_STACK}`;
  ctx.fillText(fitText(ctx, vm.bikeLabel, infoW * 0.64), infoX, midRowY + 22);
  ctx.font = `700 26px ${MONO_STACK}`;
  ctx.fillText(String(vm.ridingSinceYear), infoX + infoW * 0.68, midRowY + 22);

  const heroBoxY = photoY + 168;
  const heroBoxH = 122;
  roundRectPath(ctx, infoX, heroBoxY, infoW, heroBoxH, 18);
  ctx.fillStyle = "rgba(237, 244, 250, 0.94)";
  ctx.fill();
  ctx.strokeStyle = "rgba(191, 215, 236, 0.85)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#1d4e89";
  ctx.font = `700 16px ${MONO_STACK}`;
  ctx.textAlign = "left";
  ctx.fillText(`${vm.year} KM`, infoX + 24, heroBoxY + 20);

  ctx.fillStyle = "#141b24";
  ctx.font = `900 54px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, formatNumberIn(vm.distanceKm), infoW * 0.58),
    infoX + 24,
    heroBoxY + 44,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#141b24";
  ctx.font = `700 24px ${MONO_STACK}`;
  ctx.fillText(
    `₹${vm.costPerKmInr.toFixed(1)}/km`,
    innerRight - 24,
    heroBoxY + 34,
  );

  ctx.font = `700 19px ${MONO_STACK}`;
  const chColor = vm.challanIsClean ? "#166534" : "#b45309";
  const accText = `${vm.accidentsCount} ACC`;
  const sepText = " · ";
  const chText = `${vm.challansCount} CH`;
  const chW = ctx.measureText(chText).width;
  const sepW = ctx.measureText(sepText).width;
  ctx.fillStyle = chColor;
  ctx.fillText(chText, innerRight - 24, heroBoxY + 72);
  ctx.fillStyle = "#64748b";
  ctx.fillText(sepText, innerRight - 24 - chW, heroBoxY + 72);
  ctx.fillStyle = "#166534";
  ctx.fillText(accText, innerRight - 24 - chW - sepW, heroBoxY + 72);

  const footerLineY = y + h - 88;
  ctx.strokeStyle = "rgba(20, 27, 36, 0.12)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerLineY);
  ctx.lineTo(innerRight, footerLineY);
  ctx.stroke();

  roundRectPath(ctx, innerX, footerLineY + 20, 82, 36, 8);
  ctx.fillStyle = "#d1242f";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 17px ${MONO_STACK}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("MCWG", innerX + 41, footerLineY + 38);

  ctx.textAlign = "left";
  ctx.fillStyle = "#141b24";
  ctx.font = `800 25px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, vm.archetypeTitle, w - pad * 2 - 220),
    innerX + 98,
    footerLineY + 38,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#64748b";
  ctx.font = `700 19px ${MONO_STACK}`;
  ctx.fillText("tripmeter", innerRight, footerLineY + 38);
}

function drawBackCard(
  ctx: CanvasRenderingContext2D,
  vm: SmartRcViewModel,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  drawCardBase(ctx, x, y, w, h);

  ctx.save();
  roundRectPath(ctx, x, y, w, h, CARD_RADIUS);
  ctx.clip();
  ctx.fillStyle = "#141b24";
  ctx.fillRect(x, y, w, 92);
  ctx.restore();

  const pad = 42;
  const innerX = x + pad;
  const innerRight = x + w - pad;

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,255,255,0.94)";
  ctx.font = `600 22px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, `"${vm.stripeNote}"`, w - pad * 2 - 150),
    innerX,
    y + 46,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#9ec1dc";
  ctx.font = `700 17px ${MONO_STACK}`;
  ctx.fillText(`BACK / '${String(vm.year).slice(-2)}`, innerRight, y + 46);

  const statY = y + 126;
  const statGap = 24;
  const statW = (w - pad * 2 - statGap * 2) / 3;
  const statH = 104;

  const stats = [
    {
      label: "TOTAL SPENT",
      value: formatInr(vm.totalSpendInr),
      color: "#141b24",
    },
    {
      label: "COST / KM",
      value: `₹${vm.costPerKmInr.toFixed(2)}`,
      color: "#d1242f",
    },
    {
      label: vm.mileageEstimated ? "AVG MILEAGE (EST)" : "AVG MILEAGE",
      value: `${vm.mileageKml.toFixed(1)} KM/L`,
      color: "#1d4e89",
    },
  ];

  stats.forEach((stat, idx) => {
    const sx = innerX + idx * (statW + statGap);
    roundRectPath(ctx, sx, statY, statW, statH, 18);
    ctx.fillStyle = "rgba(255,255,255,0.88)";
    ctx.fill();
    ctx.strokeStyle = "rgba(20, 27, 36, 0.1)";
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = "#64748b";
    ctx.font = `700 15px ${MONO_STACK}`;
    ctx.fillText(stat.label, sx + statW / 2, statY + 20);

    ctx.fillStyle = stat.color;
    ctx.font = `900 30px ${SANS_STACK}`;
    ctx.fillText(
      fitText(ctx, stat.value, statW - 24),
      sx + statW / 2,
      statY + 46,
    );
  });

  const tableY = statY + statH + 30;
  const tableW = w - pad * 2;
  const headerH = 48;
  const rowH = 60;
  const tableH = headerH + rowH * 3;

  ctx.save();
  roundRectPath(ctx, innerX, tableY, tableW, tableH, 18);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fill();
  ctx.clip();

  ctx.fillStyle = "#e8f1f8";
  ctx.fillRect(innerX, tableY, tableW, headerH);

  ctx.font = `700 16px ${MONO_STACK}`;
  ctx.fillStyle = "#1d4e89";
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText("CLASS", innerX + 24, tableY + headerH / 2);
  ctx.fillText(`ENDORSED FOR (${vm.year})`, innerX + 148, tableY + headerH / 2);
  ctx.textAlign = "right";
  ctx.fillText("STATUS", innerRight - 24, tableY + headerH / 2);

  const rows = [
    {
      cls: "FUEL",
      desc: `${formatNumberIn(vm.litresEstimated)} L (${vm.fuelEstimated ? "~" : ""}${formatInr(vm.fuelSpendInr)})`,
      status: vm.fuelEstimated ? "EST." : "VIP",
      statusColor: "#166534",
    },
    {
      cls: "WRCH",
      desc: `Mods & Service (${formatInr(vm.otherSpendInr)})`,
      status: vm.fuelEstimated ? "EST." : "LOGGED",
      statusColor: "#1d4e89",
    },
    {
      cls: "CHLN",
      desc: vm.challanNote,
      status: vm.challanStatus,
      statusColor: vm.challanIsClean ? "#166534" : "#b45309",
    },
  ];

  rows.forEach((row, idx) => {
    const ry = tableY + headerH + idx * rowH;
    ctx.strokeStyle = "rgba(20, 27, 36, 0.08)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(innerX, ry);
    ctx.lineTo(innerRight, ry);
    ctx.stroke();

    ctx.textAlign = "left";
    ctx.fillStyle = "#141b24";
    ctx.font = `700 18px ${MONO_STACK}`;
    ctx.fillText(row.cls, innerX + 24, ry + rowH / 2);

    ctx.fillStyle = "#475569";
    ctx.font = `500 19px ${SANS_STACK}`;
    ctx.fillText(
      fitText(ctx, row.desc, tableW - 310),
      innerX + 148,
      ry + rowH / 2,
    );

    ctx.textAlign = "right";
    ctx.fillStyle = row.statusColor;
    ctx.font = `700 18px ${MONO_STACK}`;
    ctx.fillText(row.status, innerRight - 24, ry + rowH / 2);
  });
  ctx.restore();

  roundRectPath(ctx, innerX, tableY, tableW, tableH, 18);
  ctx.strokeStyle = "rgba(20, 27, 36, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();

  const footY = y + h - 46;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#334155";
  ctx.font = `italic 500 20px ${SANS_STACK}`;
  ctx.fillText(fitText(ctx, vm.footerFact, w - pad * 2 - 190), innerX, footY);

  ctx.textAlign = "right";
  ctx.fillStyle = "#141b24";
  ctx.font = `700 19px ${MONO_STACK}`;
  ctx.fillText("tripmeter.app", innerRight, footY);
}

export async function renderSmartRcStoryPng(
  vm: SmartRcViewModel,
): Promise<Blob> {
  if (typeof document !== "undefined" && document.fonts?.ready) {
    await document.fonts.ready;
  }
  const canvas = document.createElement("canvas");
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Canvas 2D context unavailable.");
  }

  const bg = ctx.createLinearGradient(0, 0, 0, STORY_HEIGHT);
  bg.addColorStop(0, "#f8fbfe");
  bg.addColorStop(1, "#e6edf4");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  const topAura = ctx.createRadialGradient(140, 120, 20, 140, 120, 620);
  topAura.addColorStop(0, "rgba(162, 200, 224, 0.56)");
  topAura.addColorStop(1, "rgba(162, 200, 224, 0)");
  ctx.fillStyle = topAura;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  const bottomAura = ctx.createRadialGradient(960, 1740, 20, 960, 1740, 520);
  bottomAura.addColorStop(0, "rgba(209, 36, 47, 0.14)");
  bottomAura.addColorStop(1, "rgba(209, 36, 47, 0)");
  ctx.fillStyle = bottomAura;
  ctx.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#d1242f";
  ctx.font = `700 26px ${MONO_STACK}`;
  ctx.fillText(`TRIPMETER • ${vm.year} RECAP`, STORY_WIDTH / 2, 138);

  ctx.fillStyle = "#141b24";
  ctx.font = `800 54px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, `${vm.ownerName}'s Official Rider Card`, STORY_WIDTH - 120),
    STORY_WIDTH / 2,
    186,
  );

  let photoImg: HTMLImageElement | null = null;
  if (vm.photoDataUrl) {
    try {
      photoImg = await loadImage(vm.photoDataUrl);
    } catch {
      photoImg = null;
    }
  }

  const frontY = 330;
  const backY = frontY + CARD_HEIGHT + 74;

  const condensedFont = resolveCondensedFont();
  drawFrontCard(
    ctx,
    vm,
    CARD_X,
    frontY,
    CARD_WIDTH,
    CARD_HEIGHT,
    photoImg,
    condensedFont,
  );
  drawBackCard(ctx, vm, CARD_X, backY, CARD_WIDTH, CARD_HEIGHT);

  const footerY = STORY_HEIGHT - 138;
  ctx.textBaseline = "middle";
  ctx.font = `700 24px ${MONO_STACK}`;
  ctx.fillStyle = "#52606d";
  ctx.textAlign = "left";
  ctx.fillText(vm.handle || vm.displayReg, CARD_X + 8, footerY);

  ctx.textAlign = "right";
  ctx.fillText("GET YOURS · /CARD/2026", STORY_WIDTH - CARD_X - 8, footerY);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Failed to encode PNG."));
        return;
      }
      resolve(blob);
    }, "image/png");
  });
}
