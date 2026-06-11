// Serves the Extramarks IFP webpage (content/index.html) at "/"
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

let cached = null;

export async function GET() {
  if (!cached) {
    cached = fs.readFileSync(path.join(process.cwd(), 'content', 'index.html'), 'utf8');
  }
  return new Response(cached, {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}
