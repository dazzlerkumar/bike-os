import {
  formatNumberIn,
  SMART_RC_SITE_HOST,
  type SmartRcBadgeIcon,
  type SmartRcBadgeTone,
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

function resolveCanvasFonts(): {
  sans: string;
  mono: string;
  condensed: string;
} {
  if (typeof document === "undefined") {
    return { sans: SANS_STACK, mono: MONO_STACK, condensed: CONDENSED_STACK };
  }
  const sansEl = document.body;
  const sansComputed = sansEl ? getComputedStyle(sansEl).fontFamily : "";
  const monoEl = document.querySelector(".font-mono");
  const monoComputed = monoEl ? getComputedStyle(monoEl).fontFamily : "";
  const condensedEl = document.querySelector(".font-card-condensed");
  const condensedComputed = condensedEl
    ? getComputedStyle(condensedEl).fontFamily
    : "";

  return {
    sans: sansComputed ? `${sansComputed}, ${SANS_STACK}` : SANS_STACK,
    mono: monoComputed ? `${monoComputed}, ${MONO_STACK}` : MONO_STACK,
    condensed: condensedComputed
      ? `${condensedComputed}, ${CONDENSED_STACK}`
      : CONDENSED_STACK,
  };
}

function drawFrontCard(
  ctx: CanvasRenderingContext2D,
  vm: SmartRcViewModel,
  x: number,
  y: number,
  w: number,
  h: number,
  photoImg: HTMLImageElement | null,
  fonts: { sans: string; mono: string; condensed: string },
) {
  const { sans, mono, condensed } = fonts;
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
  ctx.font = `800 50px ${condensed}`;
  ctx.textBaseline = "alphabetic";
  ctx.fillText("RIDERS", innerX, topY + 60);

  ctx.textAlign = "right";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#141b24";
  ctx.font = `800 34px ${sans}`;
  ctx.fillText("RIDE CARD", innerRight, topY + 38);

  ctx.fillStyle = "#355b7d";
  ctx.font = `600 18px ${mono}`;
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
  ctx.font = `600 18px ${mono}`;
  const rightFooterText = fitText(
    ctx,
    (vm.handle || "TRIPMETER").toUpperCase(),
    240,
  );
  const rightFooterW = ctx.measureText(rightFooterText).width;
  ctx.fillText(
    fitText(
      ctx,
      `MCWG · ${vm.archetypeTitle.toUpperCase()}`,
      w - pad * 2 - rightFooterW - 28,
    ),
    innerX,
    footerLineY + 52,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#355b7d";
  ctx.fillText(rightFooterText, innerRight, footerLineY + 52);
}

const CANVAS_BADGE_TONES: Record<
  SmartRcBadgeTone,
  { ring: string; fill: string; inner: string; icon: string; label: string }
> = {
  navy: {
    ring: "rgba(27, 63, 94, 0.36)",
    fill: "rgba(27, 63, 94, 0.07)",
    inner: "rgba(27, 63, 94, 0.24)",
    icon: "#1b3f5e",
    label: "#1b3f5e",
  },
  green: {
    ring: "rgba(22, 101, 52, 0.36)",
    fill: "rgba(22, 101, 52, 0.08)",
    inner: "rgba(22, 101, 52, 0.24)",
    icon: "#166534",
    label: "#14532d",
  },
  amber: {
    ring: "rgba(154, 91, 8, 0.36)",
    fill: "rgba(180, 83, 9, 0.08)",
    inner: "rgba(154, 91, 8, 0.24)",
    icon: "#9a5b08",
    label: "#78350f",
  },
  red: {
    ring: "rgba(184, 32, 42, 0.36)",
    fill: "rgba(209, 36, 47, 0.08)",
    inner: "rgba(184, 32, 42, 0.24)",
    icon: "#b8202a",
    label: "#991b1b",
  },
  brass: {
    ring: "rgba(138, 101, 24, 0.44)",
    fill: "rgba(201, 162, 78, 0.14)",
    inner: "rgba(138, 101, 24, 0.3)",
    icon: "#7a5610",
    label: "#6b490c",
  },
  slate: {
    ring: "rgba(53, 91, 125, 0.36)",
    fill: "rgba(53, 91, 125, 0.08)",
    inner: "rgba(53, 91, 125, 0.22)",
    icon: "#355b7d",
    label: "#26425c",
  },
};

function drawBadgeGlyph(
  ctx: CanvasRenderingContext2D,
  icon: SmartRcBadgeIcon,
  cx: number,
  cy: number,
  color: string,
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3.2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  switch (icon) {
    case "route": {
      ctx.beginPath();
      ctx.arc(cx - 10, cy + 10, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 10, cy - 10, 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy + 10);
      ctx.bezierCurveTo(cx + 6, cy + 10, cx - 6, cy - 10, cx + 6, cy - 10);
      ctx.stroke();
      break;
    }
    case "shield": {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.lineTo(cx + 12, cy - 9);
      ctx.lineTo(cx + 10, cy + 4);
      ctx.quadraticCurveTo(cx, cy + 15, cx, cy + 15);
      ctx.quadraticCurveTo(cx, cy + 15, cx - 10, cy + 4);
      ctx.lineTo(cx - 12, cy - 9);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy);
      ctx.lineTo(cx - 1, cy + 4);
      ctx.lineTo(cx + 6, cy - 4);
      ctx.stroke();
      break;
    }
    case "check": {
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 6, cy);
      ctx.lineTo(cx - 1, cy + 5);
      ctx.lineTo(cx + 7, cy - 5);
      ctx.stroke();
      break;
    }
    case "compass": {
      ctx.beginPath();
      ctx.arc(cx, cy, 13, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx + 6, cy - 6);
      ctx.lineTo(cx + 2, cy + 2);
      ctx.lineTo(cx - 6, cy + 6);
      ctx.lineTo(cx - 2, cy - 2);
      ctx.closePath();
      ctx.stroke();
      break;
    }
    case "fuel": {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 14);
      ctx.quadraticCurveTo(cx + 12, cy - 1, cx + 10, cy + 6);
      ctx.arc(cx, cy + 5, 10, 0.1, Math.PI - 0.1);
      ctx.quadraticCurveTo(cx - 12, cy - 1, cx, cy - 14);
      ctx.stroke();
      break;
    }
    default: {
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 4);
      ctx.lineTo(cx - 7, cy + 15);
      ctx.lineTo(cx, cy + 11);
      ctx.lineTo(cx + 7, cy + 15);
      ctx.lineTo(cx + 5, cy + 4);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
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
  ctx.fillRect(x, y, w, 86);
  ctx.restore();

  const pad = 42;
  const innerX = x + pad;
  const innerRight = x + w - pad;

  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(255,255,255,0.94)";
  ctx.font = `600 21px ${SANS_STACK}`;
  ctx.fillText(
    fitText(ctx, `"${vm.stripeNote}"`, w - pad * 2 - 90),
    innerX,
    y + 43,
  );

  ctx.textAlign = "right";
  ctx.fillStyle = "#9ec1dc";
  ctx.font = `600 17px ${MONO_STACK}`;
  ctx.fillText(`'${String(vm.year).slice(-2)}`, innerRight, y + 43);

  const cols = 3;
  const colW = (w - pad * 2) / cols;
  const rowCentersY = [y + 184, y + 382];

  vm.badges.slice(0, 6).forEach((badge, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const cx = innerX + col * colW + colW / 2;
    const cy = rowCentersY[row] - 18;
    const tone = CANVAS_BADGE_TONES[badge.tone];

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.fillStyle = tone.fill;
    ctx.fill();
    ctx.strokeStyle = tone.ring;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    ctx.beginPath();
    ctx.setLineDash([6, 4]);
    ctx.arc(cx, cy, 40, 0, Math.PI * 2);
    ctx.strokeStyle = tone.inner;
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1.28, 1.28);
    drawBadgeGlyph(ctx, badge.icon, 0, 0, tone.icon);
    ctx.restore();

    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = tone.label;
    ctx.font = `700 22px ${MONO_STACK}`;
    ctx.fillText(fitText(ctx, badge.label, colW - 18), cx, cy + 64);

    ctx.fillStyle = "#355b7d";
    ctx.font = `600 19px ${MONO_STACK}`;
    ctx.fillText(fitText(ctx, badge.sublabel, colW - 18), cx, cy + 92);
  });

  const footRuleY = y + h - 72;
  ctx.strokeStyle = "rgba(27, 63, 94, 0.15)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(innerX, footRuleY);
  ctx.lineTo(innerRight, footRuleY);
  ctx.stroke();

  const footY = y + h - 38;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#263847";
  ctx.font = `italic 500 18px ${SANS_STACK}`;
  ctx.fillText(fitText(ctx, vm.footerFact, w - pad * 2 - 290), innerX, footY);

  ctx.textAlign = "right";
  ctx.fillStyle = "#1b3f5e";
  ctx.font = `700 17px ${MONO_STACK}`;
  ctx.fillText(SMART_RC_SITE_HOST, innerRight, footY);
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

  const fonts = resolveCanvasFonts();
  drawFrontCard(
    ctx,
    vm,
    CARD_X,
    frontY,
    CARD_WIDTH,
    CARD_HEIGHT,
    photoImg,
    fonts,
  );
  drawBackCard(ctx, vm, CARD_X, backY, CARD_WIDTH, CARD_HEIGHT);

  const footerY = STORY_HEIGHT - 138;
  ctx.textBaseline = "middle";
  ctx.font = `700 24px ${fonts.mono}`;
  ctx.fillStyle = "#52606d";
  ctx.textAlign = "right";
  const urlFooter = fitText(
    ctx,
    `${SMART_RC_SITE_HOST}/card/2026`,
    CARD_WIDTH * 0.62,
  );
  const urlFooterW = ctx.measureText(urlFooter).width;
  ctx.fillText(urlFooter, STORY_WIDTH - CARD_X - 8, footerY);

  ctx.textAlign = "left";
  ctx.fillText(
    fitText(ctx, vm.handle || vm.displayCityCode, CARD_WIDTH - urlFooterW - 36),
    CARD_X + 8,
    footerY,
  );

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
