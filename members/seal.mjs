import { createCipheriv, createHash, randomBytes } from 'node:crypto';
import { gzipSync } from 'node:zlib';
import { createRequire } from 'node:module';
const { lookup, contentType } = createRequire(new URL('./backend/package.json', import.meta.url))(
  'mime-types',
);
export const digest = (bytes) => createHash('sha256').update(bytes).digest('hex');
export function seal(site, name, data) {
  const identity = (site === 'course' ? '/hcia-datacom-fr/' : '/') + name;
  const mime = contentType(lookup(name) || 'application/octet-stream');
  const gzip = /^(text\/|.*(json|javascript|svg|xml))/.test(mime);
  const input = gzip ? gzipSync(data) : data;
  const key = randomBytes(32),
    iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(identity));
  const payload = Buffer.concat([iv, cipher.update(input), cipher.final(), cipher.getAuthTag()]);
  return {
    filename: digest(identity) + '.bin',
    payload,
    id: digest(payload),
    record: { cle: key.toString('base64'), mime, gzip },
  };
}
