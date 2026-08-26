import "server-only";
import nodemailer from "nodemailer";

export type MailResult = { ok: true } | { ok: false; error: string };

export function isMailConfigured(): boolean {
  if (process.env.RESEND_API_KEY?.trim() && process.env.MAIL_FROM?.trim()) return true;
  if (
    process.env.SMTP_HOST?.trim() &&
    process.env.MAIL_FROM?.trim() &&
    process.env.SMTP_PORT?.trim()
  ) {
    return true;
  }
  return false;
}

export async function sendMail(input: {
  to: string;
  subject: string;
  text: string;
  html?: string;
}): Promise<MailResult> {
  const from = process.env.MAIL_FROM?.trim();
  if (!from) {
    return { ok: false, error: "Correo no configurado (falta MAIL_FROM)" };
  }

  const resendKey = process.env.RESEND_API_KEY?.trim();
  if (resendKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${resendKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [input.to],
          subject: input.subject,
          text: input.text,
          html: input.html ?? input.text,
        }),
      });
      if (!res.ok) {
        const body = await res.text().catch(() => "");
        return { ok: false, error: `Resend ${res.status}: ${body.slice(0, 120)}` };
      }
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : "Error enviando correo",
      };
    }
  }

  const host = process.env.SMTP_HOST?.trim();
  const port = Number(process.env.SMTP_PORT || "0");
  if (!host || !port) {
    return { ok: false, error: "Correo no configurado (SMTP o RESEND_API_KEY)" };
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth:
        process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()
          ? {
              user: process.env.SMTP_USER.trim(),
              pass: process.env.SMTP_PASS.trim(),
            }
          : undefined,
    });
    await transporter.sendMail({
      from,
      to: input.to,
      subject: input.subject,
      text: input.text,
      html: input.html ?? input.text,
    });
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Error SMTP",
    };
  }
}
