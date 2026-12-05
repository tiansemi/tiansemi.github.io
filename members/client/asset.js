const encoder = new TextEncoder();

export async function fingerprint(bytes) {
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
export function assetAddress(pathname) {
  const course = pathname.startsWith('/hcia-datacom-fr/');
  const prefix = course ? '/hcia-datacom-fr/' : '/';
  const name = pathname.slice(prefix.length);
  const key = name.endsWith('/') ? name + 'index.html' : name;
  return { prefix, identity: encoder.encode(prefix + key) };
}
export async function readAsset(request, url, getDocument) {
  const { prefix, identity } = assetAddress(decodeURIComponent(url.pathname));
  const filename = await fingerprint(identity);
  const packed = await fetch(prefix + 'contenu-chiffre/' + filename + '.bin');
  if (!packed.ok) return new Response(null, { status: packed.status });
  const bytes = new Uint8Array(await packed.arrayBuffer());
  const access = await getDocument('clesContenu/' + (await fingerprint(bytes)));
  if (!access.ok) return new Response(null, { status: access.status });
  const { fields } = await access.json();
  const headers = {
    'Content-Type': fields.mime.stringValue,
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  };
  if (request.method === 'HEAD') return new Response(null, { headers });
  const raw = Uint8Array.from(atob(fields.cle.stringValue), (ch) => ch.charCodeAt(0));
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const plaintext = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: bytes.subarray(0, 12), additionalData: identity },
    key,
    bytes.subarray(12),
  );
  const body = fields.gzip.booleanValue
    ? new Blob([plaintext]).stream().pipeThrough(new DecompressionStream('gzip'))
    : plaintext;
  return new Response(body, { headers });
}
