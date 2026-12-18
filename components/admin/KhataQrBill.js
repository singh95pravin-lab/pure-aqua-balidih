import { drawQrToCanvas } from "../../lib/qrMatrix";

export function generateCustomerQrStickerDataUrl(customer, qrToken, siteSettings = {}) {
  const qrUrl = `https://pure-aqua-balidih.vercel.app/?q=${qrToken}`;
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 760;
  const ctx = canvas.getContext("2d");
  if (!ctx) return { qrUrl, dataUrl: "" };

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 600, 760);
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(0, 0, 600, 128);
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 34px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("💧 PURE AQUA BALIDIH", 300, 62);
  ctx.font = "700 18px Arial, sans-serif";
  ctx.fillStyle = "#bae6fd";
  ctx.fillText("20L Shuddh RO Water • Fast Delivery", 300, 98);
  ctx.fillStyle = "#0f172a";
  ctx.font = "900 28px Arial, sans-serif";
  ctx.fillText(String(customer?.name || "Customer").slice(0, 28), 300, 178);
  ctx.fillStyle = "#475569";
  ctx.font = "700 16px Arial, sans-serif";
  ctx.fillText(String(customer?.address || "Balidih").slice(0, 36), 300, 208);

  drawQrToCanvas(ctx, qrUrl, 120, 232, 360, "#0f172a", "#ffffff");
  ctx.strokeStyle = "#bae6fd";
  ctx.lineWidth = 4;
  ctx.strokeRect(114, 226, 372, 372);

  ctx.fillStyle = "#0369a1";
  ctx.font = "800 21px Arial, sans-serif";
  ctx.fillText("Paani khatam? Scan karein aur", 300, 650);
  ctx.fillText("1 tap me Jar mangwayein!", 300, 682);
  ctx.fillStyle = "#64748b";
  ctx.font = "600 14px Arial, sans-serif";
  ctx.fillText(`Call: ${siteSettings?.phone || "9798093596"}`, 300, 725);

  return { qrUrl, dataUrl: canvas.toDataURL("image/png") };
}
