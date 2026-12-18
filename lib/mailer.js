/* Gmail SMTP — credentials come from the environment, see .env.example */
import nodemailer from 'nodemailer';

let transport;

export const isConfigured = () => Boolean(process.env.GMAIL_USER && process.env.GMAIL_APP_PASSWORD);

export function getTransport() {
  transport ??= nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    // Google displays app passwords in groups of four; the spaces are not part of it
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000
  });
  return transport;
}

const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* fields: [[label, value], …] */
export function buildMail({ subject, fields, replyTo }) {
  const text = fields.map(([k, v]) => (v.includes('\n') ? `${k}:\n${v}` : `${k}: ${v}`)).join('\n\n');
  const rows = fields.map(([k, v]) => `<tr>
<td style="padding:10px 14px;border-bottom:1px solid #e6e9e7;color:#5b6660;vertical-align:top;width:170px">${esc(k)}</td>
<td style="padding:10px 14px;border-bottom:1px solid #e6e9e7;color:#14201a;vertical-align:top;white-space:pre-wrap">${esc(v)}</td>
</tr>`).join('\n');
  return {
    from: { name: 'Explore Logistics Website', address: process.env.GMAIL_USER },
    to: process.env.MAIL_TO || 'dispatch@explorelogistics.com',
    replyTo,
    subject,
    text,
    html: `<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.5;max-width:720px">
<h2 style="font-size:18px;color:#14201a;margin:0 0 14px">${esc(subject)}</h2>
<table role="presentation" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;border-top:1px solid #e6e9e7">
${rows}
</table>
<p style="color:#5b6660;font-size:12px;margin-top:16px">Sent from explorelogistics.com. Reply to this email to answer the sender directly.</p>
</div>`
  };
}

export const sendMail = message => getTransport().sendMail(buildMail(message));
