export function money(value) {
  return `₹${Math.round(Math.abs(Number(value || 0))).toLocaleString("en-IN")}`;
}

export function cleanPhone10(raw) {
  let digits = String(raw || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export function maskPhone(raw) {
  const digits = cleanPhone10(raw).slice(-10);
  if (digits.length < 4) return "******";
  return `******${digits.slice(-4)}`;
}

export function todayIsoIst() {
  const now = new Date();
  const ist = new Date(now.getTime() + 330 * 60_000);
  return ist.toISOString().slice(0, 10);
}

export function nowStampIst() {
  return new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
