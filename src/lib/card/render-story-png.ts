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
  const photoY = headerLineY + 28;
  const photoW = 248;
  const photoH = 312;

  ctx.save();
  roundRectPath(ctx, photoX, photoY, photoW, photoH, 8);
  ctx.clip();
  if (photoImg) {
    drawCoverImage(ctx, photoImg, photoX, photoY, photoW, photoH);
  } else {
    drawBikePlaceholder(ctx, photoX, photoY, photoW, photoH, vm.bikeCode);
  }
  ctx.restore();

  const infoX = photoX + photoW + 42;
  const infoW = innerRight - infoX;

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#355b7d";
  ctx.font = `600 16px ${MONO_STACK}`;
  ctx.fillText("NAME", infoX, photoY + 4);

  ctx.textAlign = "right";
  ctx.fillText("CITY CODE", innerRight, photoY + 4);

  ctx.textAlign = "left";
  ctx.fillStyle = "#141b24";
  ctx.font = `800 34px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, vm.ownerName.toUpperCase(), infoW * 0.72),
    infoX,
    photoY + 26,
  );

  ctx.textAlign = "right";
  ctx.font = `700 34px ${MONO_STACK}`;
  ctx.fillText(vm.displayCityCode, innerRight, photoY + 26);

  const row1LineY = photoY + 80;
  ctx.strokeStyle = "rgba(27, 63, 94, 0.18)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(infoX, row1LineY);
  ctx.lineTo(innerRight, row1LineY);
  ctx.stroke();

  const ghostW = 120;
  const ghostH = 148;
  const ghostX = innerRight - ghostW;
  const ghostY = photoY + photoH - ghostH - 26;

  ctx.save();
  roundRectPath(ctx, ghostX, ghostY, ghostW, ghostH, 6);
  ctx.fillStyle = "rgba(219, 231, 242, 0.7)";
  ctx.fill();
  ctx.clip();
  if (photoImg) {
    ctx.globalAlpha = 0.34;
    drawCoverImage(ctx, photoImg, ghostX, ghostY, ghostW, ghostH);
    ctx.globalAlpha = 1;
  } else {
    ctx.fillStyle = "rgba(29, 78, 137, 0.35)";
    ctx.font = `800 30px ${SANS_STACK}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("TM", ghostX + ghostW / 2, ghostY + ghostH / 2);
  }
  const ghostHolo = ctx.createLinearGradient(
    ghostX,
    ghostY,
    ghostX + ghostW,
    ghostY + ghostH,
  );
  ghostHolo.addColorStop(0.15, "rgba(96, 165, 250, 0.18)");
  ghostHolo.addColorStop(0.5, "rgba(244, 114, 182, 0.16)");
  ghostHolo.addColorStop(0.85, "rgba(52, 211, 153, 0.18)");
  ctx.fillStyle = ghostHolo;
  ctx.fillRect(ghostX, ghostY, ghostW, ghostH);
  ctx.restore();

  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#355b7d";
  ctx.font = `600 14px ${MONO_STACK}`;
  ctx.fillText(
    `${vm.bikeCode} ${vm.year}`,
    ghostX + ghostW / 2,
    ghostY + ghostH + 8,
  );

  const leftDataMaxW = ghostX - infoX - 24;

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#355b7d";
  ctx.font = `600 16px ${MONO_STACK}`;
  ctx.fillText("MACHINE", infoX, row1LineY + 26);

  ctx.fillStyle = "#141b24";
  ctx.font = `800 31px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, vm.bikeLabel.toUpperCase(), leftDataMaxW),
    infoX,
    row1LineY + 48,
  );

  ctx.fillStyle = "#355b7d";
  ctx.font = `600 16px ${MONO_STACK}`;
  ctx.fillText("CLASS", infoX, row1LineY + 104);

  ctx.fillStyle = "#141b24";
  ctx.font = `800 24px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, vm.bikeClassDisplay.toUpperCase(), leftDataMaxW),
    infoX,
    row1LineY + 126,
  );

  const bottomPairY = photoY + photoH - 46;
  ctx.fillStyle = "#355b7d";
  ctx.font = `600 15px ${MONO_STACK}`;
  ctx.fillText("DISTANCE", infoX, bottomPairY);
  ctx.fillText("RIDING SINCE", infoX + 188, bottomPairY);

  ctx.fillStyle = "#141b24";
  ctx.font = `700 22px ${MONO_STACK}`;
  ctx.fillText(`${formatNumberIn(vm.distanceKm)} KM`, infoX, bottomPairY + 20);
  ctx.fillText(String(vm.ridingSinceYear), infoX + 188, bottomPairY + 20);

  const footerLineY = y + h - 94;
  ctx.strokeStyle = "rgba(27, 63, 94, 0.16)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, footerLineY);
  ctx.lineTo(innerRight, footerLineY);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.rect(innerX, footerLineY + 6, w - pad * 2, 26);
  ctx.clip();
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(53, 91, 125, 0.56)";
  ctx.font = `600 13px ${MONO_STACK}`;
  const micro = `STATE OF RIDERS · ${vm.year} · TRIPMETER · `;
  ctx.fillText(micro.repeat(4), innerX, footerLineY + 20);
  ctx.restore();

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#1b3f5e";
  ctx.font = `600 18px ${MONO_STACK}`;
  ctx.fillText(
    fitText(
      ctx,
      `MCWG · ${vm.archetypeTitle.toUpperCase()}`,
      w - pad * 2 - 220,
    ),
    innerX,
    footerLineY + 52,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#355b7d";
  ctx.fillText(
    (vm.handle || "TRIPMETER").toUpperCase(),
    innerRight,
    footerLineY + 52,
  );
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
  ctx.fillText(vm.handle || vm.displayCityCode, CARD_X + 8, footerY);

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
