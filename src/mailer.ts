import nodemailer from "nodemailer";

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
}

export interface MailConfig {
  user: string;
  appPassword: string;
  to: string;
}

/** Reads SMTP settings from the environment; returns null when email is not configured. */
export function mailConfigFromEnv(env: NodeJS.ProcessEnv = process.env): MailConfig | null {
  const user = env.SMTP_USER;
  const appPassword = env.SMTP_APP_PASSWORD;
  if (!user || !appPassword) return null;
  return { user, appPassword, to: env.MAIL_TO ?? user };
}

const oneLine = (s: string): string => s.replace(/[\r\n]+/g, " ").trim();

/** Sends the contact message to the owner as plain text (no HTML, so visitor input cannot inject markup). */
export async function sendContactEmail(config: MailConfig, msg: ContactMessage): Promise<void> {
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: config.user, pass: config.appPassword },
  });
  await transport.sendMail({
    from: `"Portfolio contact form" <${config.user}>`,
    to: config.to,
    replyTo: `"${oneLine(msg.name).replace(/"/g, "")}" <${msg.email}>`,
    subject: `New portfolio message from ${oneLine(msg.name)}`,
    text: `Name: ${msg.name}\nEmail: ${msg.email}\n\n${msg.message}\n`,
  });
}
