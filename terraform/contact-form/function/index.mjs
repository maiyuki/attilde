// Receives the contact form from attilde.com and emails it to RECIPIENT.
// Bots get a normal-looking "ok" so they learn nothing; people get real errors.
import { SESv2Client, SendEmailCommand } from "@aws-sdk/client-sesv2";

const ses = new SESv2Client({});
const { RECIPIENT, SENDER, ALLOWED_ORIGINS } = process.env;
const origins = ALLOWED_ORIGINS.split(",");
const TOPICS = ["advisory", "cloud", "devops", "ai", "labs", "other"];
const TOPIC_NAMES = {
  advisory: "Teknisk rådgivning", cloud: "Moln och automation", devops: "DevOps och automation",
  ai: "AI i verksamheten", labs: "Attilde Labs", other: "Annat",
};
const MIN_SECONDS = 4; // nobody fills in the form faster than this
const MAX_LINKS = 2; // sales spam is usually full of links

const clean = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const oneLine = (s) => s.replace(/[\r\n]+/g, " ");
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);

function parse(event) {
  const raw = event.isBase64Encoded ? Buffer.from(event.body ?? "", "base64").toString() : event.body ?? "";
  const type = event.headers?.["content-type"] ?? "";
  if (type.includes("application/json")) return JSON.parse(raw || "{}");
  return Object.fromEntries(new URLSearchParams(raw));
}

export async function handler(event) {
  const origin = event.headers?.origin ?? "";
  const viaJs = (event.headers?.["content-type"] ?? "").includes("application/json");
  const back = (status) => viaJs
    ? { statusCode: status, headers: { "content-type": "application/json" }, body: JSON.stringify({ ok: status === 200 }) }
    : { statusCode: 303, headers: { location: `${origins.includes(origin) ? origin : origins[0]}/${status === 200 ? "#kontakt-skickat" : "#kontakt-fel"}` } };

  if (event.requestContext?.http?.method !== "POST" || !origins.includes(origin)) return { statusCode: 403, body: "" };

  let data;
  try { data = parse(event); } catch { return back(400); }

  // Bot traps: hidden field filled in, or submitted too fast / with a stale form.
  const age = (Date.now() - Number(data.t)) / 1000;
  if (clean(data.website, 200) || !(age >= MIN_SECONDS && age < 86400)) return back(200);

  const name = oneLine(clean(data.name, 100));
  const company = oneLine(clean(data.company, 150)); // optional
  const email = clean(data.email, 200);
  const topic = TOPICS.includes(data.topic) ? data.topic : "";
  const message = clean(data.message, 4000);
  if (!name || !isEmail(email) || !topic || message.length < 10) return back(400);
  if ((message.match(/https?:\/\/|www\./gi) ?? []).length > MAX_LINKS) return back(200);

  await ses.send(new SendEmailCommand({
    FromEmailAddress: SENDER,
    Destination: { ToAddresses: [RECIPIENT] },
    ReplyToAddresses: [email],
    Content: { Simple: {
      Subject: { Data: `[Förfrågan] ${TOPIC_NAMES[topic]} – ${company || name}`, Charset: "UTF-8" },
      Body: { Text: { Charset: "UTF-8", Data:
        `Namn: ${name}\nFöretag: ${company || "-"}\nE-post: ${email}\nGäller: ${TOPIC_NAMES[topic]}\nSpråk på sidan: ${data.lang === "en" ? "engelska" : "svenska"}\n\n${message}\n` } },
    } },
  }));
  console.log(JSON.stringify({ sent: true, topic })); // no personal data in logs
  return back(200);
}
