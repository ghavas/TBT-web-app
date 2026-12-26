import "server-only";

// Sends email through Resend (resend.com) when RESEND_API_KEY is set.
// Without it, the message is printed to the server log so you can test locally.
export async function sendEmail(to: string, subject: string, text: string) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "True Bowling Tournaments <no-reply@truebowlingtournaments.com>";
  if (!key) {
    console.log(`\n[email not sent: no RESEND_API_KEY]\nTo: ${to}\nSubject: ${subject}\n\n${text}\n`);
    return false;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to, subject, text }),
  });
  if (!res.ok) console.error("Email failed", res.status, await res.text());
  return res.ok;
}
