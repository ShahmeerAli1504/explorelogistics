/* npm run check:email — logs in to Gmail with the .env credentials. Sends nothing. */
import { getTransport, isConfigured } from '../lib/mailer.js';

if (!isConfigured()) {
  console.error('Set GMAIL_USER and GMAIL_APP_PASSWORD in .env first (see .env.example).');
  process.exit(1);
}
try {
  await getTransport().verify();
  console.log('Gmail login works. Submissions will be delivered.');
} catch (err) {
  console.error('Gmail login failed:', err.message);
  process.exit(1);
}
