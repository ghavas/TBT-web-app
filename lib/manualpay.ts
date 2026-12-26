// Venmo, Cash App and Zelle. These apps have no way for a website to confirm a payment,
// so families send the money in the app with a payment code in the note, and the
// director marks the entries paid from the admin dashboard.
// Each option shows only when its setting is filled in (see .env.example).

export type ManualMethod = {
  id: "venmo" | "cashapp" | "zelle";
  label: string;
  sendTo: string;
  recipientName?: string;
  link?: string;
  steps: string[];
};

export const MANUAL_IDS = ["venmo", "cashapp", "zelle"] as const;

export const METHOD_LABELS: Record<string, string> = {
  card: "Card (Stripe)",
  test: "Test payment",
  cash: "Cash",
  check: "Check",
  comp: "Free entry",
  venmo: "Venmo",
  cashapp: "Cash App",
  zelle: "Zelle",
};

export function manualHoldDays() {
  const n = Number(process.env.MANUAL_PAYMENT_HOLD_DAYS || 3);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 30) : 3;
}

export function manualMethods(): ManualMethod[] {
  const out: ManualMethod[] = [];
  const venmo = (process.env.VENMO_HANDLE || "").trim().replace(/^@/, "");
  if (venmo) {
    out.push({
      id: "venmo",
      label: "Venmo",
      sendTo: `@${venmo}`,
      link: `https://venmo.com/u/${encodeURIComponent(venmo)}`,
      steps: ["Open Venmo and find {to}.", "Send exactly {amount}.", "Put {code} in the note so we can match your payment."],
    });
  }
  const cash = (process.env.CASHAPP_CASHTAG || "").trim().replace(/^\$/, "");
  if (cash) {
    out.push({
      id: "cashapp",
      label: "Cash App",
      sendTo: `$${cash}`,
      link: `https://cash.app/$${encodeURIComponent(cash)}`,
      steps: ["Open Cash App and send to {to}.", "Send exactly {amount}.", "Put {code} in the \"For\" note so we can match your payment."],
    });
  }
  const zelle = (process.env.ZELLE_RECIPIENT || "").trim();
  if (zelle) {
    out.push({
      id: "zelle",
      label: "Zelle",
      sendTo: zelle,
      recipientName: (process.env.ZELLE_NAME || "").trim() || undefined,
      steps: [
        "Open your bank's app and choose Zelle.",
        "Send exactly {amount} to {to}{name}.",
        "Put {code} in the memo so we can match your payment.",
      ],
    });
  }
  return out;
}

export function manualMethod(id: string) {
  return manualMethods().find((m) => m.id === id);
}

// Short code families put in the payment note, like TBT-7K3QX. No 0/O or 1/I to avoid typos.
export function newPaymentCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return "TBT-" + Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

export function fillStep(step: string, vals: { to: string; amount: string; code: string; name?: string }) {
  return step
    .replace("{to}", vals.to)
    .replace("{amount}", vals.amount)
    .replace("{code}", vals.code)
    .replace("{name}", vals.name ? ` (${vals.name})` : "");
}
