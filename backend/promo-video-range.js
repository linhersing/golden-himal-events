// Isolated HTTP byte-range (206 Partial Content) streaming handler for the
// official 2027 promo MP4. Cloudflare Workers Static Assets natively returns
// 200 without Accept-Ranges / Content-Range on Range requests (breaking iOS
// Safari playback and Chrome timeline seeking). Keep this strictly scoped to
// PROMO_VIDEO_PATH so no other static asset or API route is affected.

export const PROMO_VIDEO_PATH = '/media/voice-of-golden-himal-2027-official-promo.mp4';

export function parseByteRange(rangeHeader, total) {
  if (!rangeHeader || typeof rangeHeader !== 'string') return { kind: 'none' };
  const unitMatch = /^bytes=(.+)$/i.exec(rangeHeader.trim());
  if (!unitMatch) return { kind: 'none' };
  const spec = unitMatch[1].trim();
  if (spec.includes(',')) return { kind: 'none' };
  const rangeMatch = /^(\d*)-(\d*)$/.exec(spec);
  if (!rangeMatch || (!rangeMatch[1] && !rangeMatch[2])) return { kind: 'invalid' };
  const [, startStr, endStr] = rangeMatch;
  if (startStr === '') {
    const suffix = Number(endStr);
    if (!Number.isSafeInteger(suffix) || suffix <= 0 || total <= 0) return { kind: 'invalid' };
    return { kind: 'ok', start: Math.max(0, total - suffix), end: total - 1 };
  }
  const start = Number(startStr);
  const end = endStr === '' ? total - 1 : Math.min(Number(endStr), total - 1);
  if (
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    start >= total ||
    start > end
  ) {
    return { kind: 'invalid' };
  }
  return { kind: 'ok', start, end };
}

export function sliceReadableStream(body, start, end) {
  const reader = body.getReader();
  let pos = 0;
  return new ReadableStream({
    async pull(controller) {
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            controller.close();
            return;
          }
          const chunk = value instanceof Uint8Array ? value : new Uint8Array(value);
          if (!chunk.byteLength) continue;
          const chunkStart = pos;
          const chunkEnd = pos + chunk.byteLength - 1;
          pos += chunk.byteLength;
          if (chunkEnd < start) continue;
          if (chunkStart > end) {
            await reader.cancel().catch(() => {});
            controller.close();
            return;
          }
          const sliceFrom = Math.max(0, start - chunkStart);
          const sliceTo = Math.min(chunk.byteLength, end - chunkStart + 1);
          controller.enqueue(chunk.subarray(sliceFrom, sliceTo));
          if (pos > end) {
            await reader.cancel().catch(() => {});
            controller.close();
            return;
          }
          return;
        }
      } catch (err) {
        await reader.cancel().catch(() => {});
        controller.error(err);
      }
    },
    async cancel(reason) {
      await reader.cancel(reason).catch(() => {});
    },
  });
}

function etagMatches(ifNoneMatch, etag) {
  if (!ifNoneMatch || !etag) return false;
  const target = etag.trim().replace(/^W\//, '');
  return ifNoneMatch
    .split(',')
    .map((part) => part.trim())
    .some((token) => token === '*' || token.replace(/^W\//, '') === target);
}

export async function servePromoVideoRange(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response(null, {
      status: 405,
      headers: { Allow: 'GET, HEAD', 'X-Content-Type-Options': 'nosniff' },
    });
  }
  // Always issue a clean GET to env.ASSETS because Workers Static Assets omits
  // Content-Length on HEAD and ignores Range headers.
  const asset = await env.ASSETS.fetch(new Request(new URL(PROMO_VIDEO_PATH, request.url), { method: 'GET' }));
  if (!asset.ok) return asset;

  const headers = new Headers(asset.headers);
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Content-Type', 'video/mp4');
  headers.delete('Content-Encoding');
  headers.set('Cache-Control', 'public, max-age=86400');

  const rawLen = asset.headers.get('Content-Length');
  let total = 0;
  let fullBytes = null;
  if (rawLen && /^\d+$/.test(rawLen.trim()) && Number(rawLen.trim()) > 0) {
    total = Number(rawLen.trim());
  } else {
    fullBytes = new Uint8Array(await asset.arrayBuffer());
    total = fullBytes.byteLength;
  }

  const cancelAssetBody = () => {
    if (!fullBytes && asset.body) asset.body.cancel().catch(() => {});
  };
  const isHead = request.method === 'HEAD';
  const etag = headers.get('ETag');
  let rangeHeader = request.headers.get('Range');

  if (!rangeHeader && etag && etagMatches(request.headers.get('If-None-Match'), etag)) {
    cancelAssetBody();
    headers.delete('Content-Length');
    return new Response(null, { status: 304, headers });
  }

  if (rangeHeader && request.headers.get('If-Range')) {
    const ifRange = request.headers.get('If-Range').trim();
    if (etag && ifRange !== etag && ifRange !== etag.replace(/^W\//, '')) {
      rangeHeader = null;
    }
  }

  const parsed = parseByteRange(rangeHeader, total);
  if (parsed.kind === 'none' || total === 0) {
    headers.set('Content-Length', String(total));
    if (isHead) {
      cancelAssetBody();
      return new Response(null, { status: 200, headers });
    }
    return new Response(fullBytes ?? asset.body, { status: 200, headers });
  }

  if (parsed.kind === 'invalid') {
    cancelAssetBody();
    headers.set('Content-Range', `bytes */${total}`);
    headers.set('Content-Length', '0');
    return new Response(null, { status: 416, headers });
  }

  const { start, end } = parsed;
  headers.set('Content-Range', `bytes ${start}-${end}/${total}`);
  headers.set('Content-Length', String(end - start + 1));
  if (isHead) {
    cancelAssetBody();
    return new Response(null, { status: 206, headers });
  }
  if (fullBytes) {
    return new Response(fullBytes.subarray(start, end + 1), { status: 206, headers });
  }
  if (!asset.body) {
    return new Response(null, { status: 500, headers: { 'X-Content-Type-Options': 'nosniff' } });
  }
  return new Response(sliceReadableStream(asset.body, start, end), { status: 206, headers });
}
