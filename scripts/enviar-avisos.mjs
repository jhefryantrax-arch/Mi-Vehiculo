// Envía como notificación los avisos pendientes que se escriben en el panel.
// Los registros de GitHub son públicos: aquí nunca se imprime el contenido ni a quién va.
import { createSign } from 'node:crypto';

const APPS = ['vehiculo', 'ingresos'];
const FIRESTORE = process.env.FIRESTORE_URL || 'https://firestore.googleapis.com';
const FCM = process.env.FCM_URL || 'https://fcm.googleapis.com';

if (!process.env.FIREBASE_ADMIN_KEY) {
  console.log('Falta el secreto FIREBASE_ADMIN_KEY: todavía no se envían notificaciones.');
  process.exit(0);
}
let key;
try {
  key = JSON.parse(process.env.FIREBASE_ADMIN_KEY);
} catch {
  console.error('::error::FIREBASE_ADMIN_KEY no es el archivo JSON completo.');
  process.exit(1);
}

async function call(url, options = {}, token) {
  const res = await fetch(url, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }), ...options.headers }
  });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json();
}

async function getToken() {
  const now = Math.floor(Date.now() / 1000);
  const b64 = value => Buffer.from(JSON.stringify(value)).toString('base64url');
  const unsigned = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: key.client_email,
    scope: 'https://www.googleapis.com/auth/datastore https://www.googleapis.com/auth/firebase.messaging',
    aud: key.token_uri,
    iat: now,
    exp: now + 3600
  })}`;
  const signature = createSign('RSA-SHA256').update(unsigned).sign(key.private_key, 'base64url');
  const { access_token: token } = await call(key.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` })
  });
  return token;
}

const token = await getToken();
const root = `${FIRESTORE}/v1/projects/${key.project_id}/databases/(default)/documents`;

const setState = (name, estado, updateTime) => call(
  `${FIRESTORE}/v1/${name}?updateMask.fieldPaths=estado${updateTime ? `&currentDocument.updateTime=${encodeURIComponent(updateTime)}` : '&currentDocument.exists=true'}`,
  { method: 'PATCH', body: JSON.stringify({ fields: { estado: { stringValue: estado } } }) }, token);

const found = (await call(`${root}:runQuery`, {
  method: 'POST',
  body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: 'avisos' }],
    where: { fieldFilter: { field: { fieldPath: 'estado' }, op: 'EQUAL', value: { stringValue: 'pendiente' } } },
    limit: 20
  } })
}, token)).filter(r => r.document).map(r => r.document);

const today = new Date(Date.now() - 5 * 3600e3).toISOString().slice(0, 10); // Perú
let failed = 0;
for (const doc of found) {
  const text = name => (doc.fields[name] && doc.fields[name].stringValue) || '';
  const apps = ((doc.fields.apps && doc.fields.apps.arrayValue.values) || []).map(v => v.stringValue).filter(a => APPS.includes(a));
  if (text('hasta') < today) {
    await setState(doc.name, 'vencido');
    continue;
  }
  try {
    await setState(doc.name, 'enviando', doc.updateTime); // reservado: no se manda dos veces
  } catch {
    continue;
  }
  try {
    for (const app of apps) {
      await call(`${FCM}/v1/projects/${key.project_id}/messages:send`, {
        method: 'POST',
        body: JSON.stringify({ message: {
          topic: text('para') === 'todos' ? app : `${app}_${text('para')}`,
          notification: { title: text('titulo'), body: text('texto') },
          android: { priority: 'HIGH', notification: { channel_id: 'avisos' } }
        } })
      }, token);
    }
    await setState(doc.name, 'enviado');
  } catch (err) {
    failed++;
    console.error(`::error::Un aviso no se pudo enviar (${err.message}).`);
    await setState(doc.name, 'error').catch(() => {});
  }
}
console.log(`Avisos pendientes: ${found.length}. Con error: ${failed}.`);
process.exit(failed ? 1 : 0);
