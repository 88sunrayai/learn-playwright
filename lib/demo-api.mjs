import crypto from 'node:crypto';

export const SHOWS = [
  { id: 1, title: 'The Quiet Harbor', genre: 'Drama', price: 42, date: '2027-02-12', venue: 'Main Stage', rating: 4.6, soldOut: false },
  { id: 2, title: 'Seven Minutes Late', genre: 'Comedy', price: 28, date: '2027-02-14', venue: 'Studio B', rating: 4.2, soldOut: false },
  { id: 3, title: 'Lanterns over Delft', genre: 'Musical', price: 65, date: '2027-02-20', venue: 'Main Stage', rating: 4.8, soldOut: false },
  { id: 4, title: 'Nocturne for Two', genre: 'Opera', price: 88, date: '2027-02-22', venue: 'Grand Hall', rating: 4.9, soldOut: true },
  { id: 5, title: 'The Understudy', genre: 'Comedy', price: 31, date: '2027-03-01', venue: 'Studio B', rating: 4.0, soldOut: false },
  { id: 6, title: 'Salt and Iron', genre: 'Drama', price: 38, date: '2027-03-05', venue: 'Studio A', rating: 4.4, soldOut: false },
  { id: 7, title: 'A Chorus of Strangers', genre: 'Musical', price: 59, date: '2027-03-09', venue: 'Main Stage', rating: 4.5, soldOut: false },
  { id: 8, title: 'Midnight at the Orchard', genre: 'Opera', price: 94, date: '2027-03-15', venue: 'Grand Hall', rating: 4.7, soldOut: false },
];

const sessions = new Map();
let orderSeq = 1000;
let flakyCalls = 0;
const USER = { email: 'demo@playhouse.test', password: 'stage123', name: 'Demo Patron' };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function json(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers });
  res.end(JSON.stringify(body));
}

function readBody(req, limit = 5_000_000) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => { size += c.length; if (size > limit) { reject(new Error('too large')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

async function readJson(req) {
  const buf = await readBody(req);
  try { return buf.length ? JSON.parse(buf.toString('utf8')) : {}; } catch { return null; }
}

function sessionOf(req) {
  const m = /(?:^|;\s*)session=([\w-]+)/.exec(req.headers.cookie || '');
  return m && sessions.has(m[1]) ? sessions.get(m[1]) : null;
}

export async function handleApi(req, res, url) {
  const p = url.pathname;
  const q = url.searchParams;

  if (p === '/api/shows' && req.method === 'GET') {
    await sleep(Number(q.get('delay') ?? 450));
    if (q.get('fail')) return json(res, 500, { error: 'Box office is on fire (simulated)' });
    let list = SHOWS;
    if (q.get('genre')) list = list.filter((s) => s.genre.toLowerCase() === q.get('genre').toLowerCase());
    if (q.get('q')) list = list.filter((s) => s.title.toLowerCase().includes(q.get('q').toLowerCase()));
    return json(res, 200, { total: list.length, shows: list });
  }

  if (p === '/api/export.csv') {
    const csv = ['id,title,genre,price,date', ...SHOWS.map((s) => `${s.id},"${s.title}",${s.genre},${s.price},${s.date}`)].join('\n');
    res.writeHead(200, { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="shows.csv"' });
    return res.end(csv);
  }

  if (p === '/api/login' && req.method === 'POST') {
    const body = await readJson(req);
    if (body && body.email === USER.email && body.password === USER.password) {
      const token = crypto.randomBytes(12).toString('hex');
      sessions.set(token, { email: USER.email, name: USER.name });
      return json(res, 200, { ok: true, name: USER.name }, { 'Set-Cookie': `session=${token}; Path=/; HttpOnly; SameSite=Lax` });
    }
    return json(res, 401, { ok: false, error: 'Wrong email or password' });
  }

  if (p === '/api/me') {
    const s = sessionOf(req);
    return s ? json(res, 200, s) : json(res, 401, { error: 'Not signed in' });
  }

  if (p === '/api/logout' && req.method === 'POST') {
    const m = /session=([\w-]+)/.exec(req.headers.cookie || '');
    if (m) sessions.delete(m[1]);
    return json(res, 200, { ok: true }, { 'Set-Cookie': 'session=; Path=/; Max-Age=0' });
  }

  if (p === '/api/orders' && req.method === 'POST') {
    const b = await readJson(req);
    if (!b) return json(res, 400, { error: 'Invalid JSON' });
    const errors = {};
    if (!b.name || String(b.name).trim().length < 2) errors.name = 'Name is required';
    if (!/^\S+@\S+\.\S+$/.test(b.email || '')) errors.email = 'Enter a valid email';
    const tickets = Number(b.tickets);
    if (!Number.isInteger(tickets) || tickets < 1 || tickets > 8) errors.tickets = 'Choose 1 to 8 tickets';
    const show = SHOWS.find((s) => s.id === Number(b.showId));
    if (!show) errors.showId = 'Unknown show';
    else if (show.soldOut) errors.showId = 'Sold out';
    if (Object.keys(errors).length) return json(res, 422, { errors });
    const premium = b.seat === 'premium';
    const total = tickets * (show.price + (premium ? 20 : 0));
    return json(res, 201, { id: `ORD-${++orderSeq}`, show: show.title, tickets, seat: premium ? 'premium' : 'standard', total });
  }

  if (p === '/api/flaky') {
    flakyCalls += 1;
    if (flakyCalls % 3 !== 0) return json(res, 503, { error: 'Try again', attempt: flakyCalls });
    return json(res, 200, { ok: true, attempt: flakyCalls });
  }
  if (p === '/api/flaky/reset') { flakyCalls = 0; return json(res, 200, { ok: true }); }

  if (p === '/api/slow') {
    await sleep(Math.min(Number(q.get('ms') ?? 1500), 10_000));
    return json(res, 200, { ok: true, waited: q.get('ms') ?? 1500 });
  }

  if (p === '/api/upload' && req.method === 'POST') {
    const buf = await readBody(req);
    const text = buf.toString('latin1');
    const name = /filename="([^"]*)"/.exec(text)?.[1] ?? '';
    const start = text.indexOf('\r\n\r\n') + 4;
    const end = text.lastIndexOf('\r\n--');
    return json(res, 200, { name, size: Math.max(0, end - start) });
  }

  if (p === '/api/reset' && req.method === 'POST') {
    sessions.clear(); flakyCalls = 0; orderSeq = 1000;
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: 'Unknown endpoint' });
}
