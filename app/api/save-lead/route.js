// Receives the "Book a Demo" form and saves it to data/leads.json
import { addLead } from '../../../lib/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const json = (obj, status = 200) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });

export async function POST(req) {
  let form;
  try {
    form = await req.formData();
  } catch (e) {
    return json({ ok: false, error: 'Invalid request.' }, 400);
  }

  const get = (k, max) => String(form.get(k) || '').trim().slice(0, max);

  // Honeypot — bots fill this hidden field, humans don't
  if (get('website', 50)) return json({ ok: true }); // pretend success, save nothing

  const mobile = get('mobile', 15);
  const name = get('name', 100);
  const role = get('role', 50);
  const institute = get('institute', 150);
  const city = get('city', 100);
  const message = get('message', 1000);

  if (!/^[0-9+\-\s]{8,15}$/.test(mobile)) {
    return json({ ok: false, error: 'Invalid mobile number.' });
  }
  if (!name || !role || !institute || !city) {
    return json({ ok: false, error: 'Please fill all required fields.' });
  }

  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
      req.headers.get('x-real-ip') ||
      '';
    addLead({ mobile, name, role, institute, city, message, ip });
    return json({ ok: true });
  } catch (e) {
    return json({ ok: false, error: 'Server error. Please try again later.' }, 500);
  }
}
