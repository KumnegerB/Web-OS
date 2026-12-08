import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function isBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local')
  ) {
    return true;
  }
  const parts = host.split('.');
  if (parts.length === 4 && parts.every((p) => /^\d+$/.test(p))) {
    const [a, b] = parts.map(Number);
    if (a === 10 || a === 127 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31)) {
      return true;
    }
  }
  return false;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function extractReaderData(html: string, finalUrl: string) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1].trim()) : finalUrl;

  const cleaned = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ')
    .replace(/<\/(p|h1|h2|h3|h4|li|blockquote|div|section|article|tr)>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, ' ');

  const lines = decodeHtmlEntities(cleaned)
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l.length > 0);

  return {
    title,
    url: finalUrl,
    text: lines.join('\n\n').slice(0, 35000),
  };
}

function injectProxyBridge(html: string, finalUrl: string): string {
  const safeBase = finalUrl.replace(/"/g, '&quot;');
  const bridge = `<base href="${safeBase}">
<script>
(function(){
  try {
    var BASE_URL = '${safeBase}';
    var PROXY_ORIGIN = window.location.origin;

    function toProxyUrl(rawUrl) {
      try {
        if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
        if (rawUrl.startsWith(PROXY_ORIGIN + '/api/proxy') || rawUrl.startsWith('/api/proxy')) {
          return rawUrl;
        }
        if (rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) return rawUrl;
        var resolved = new URL(rawUrl, BASE_URL).href;
        if (!/^https?:/i.test(resolved)) return rawUrl;
        return PROXY_ORIGIN + '/api/proxy?url=' + encodeURIComponent(resolved);
      } catch (e) {
        return rawUrl;
      }
    }

    // Intercept window.fetch so SPA same-origin/API calls route through /api/proxy
    if (window.fetch) {
      var origFetch = window.fetch.bind(window);
      window.fetch = function(input, init) {
        try {
          if (typeof input === 'string') {
            return origFetch(toProxyUrl(input), init);
          }
          if (input && typeof input === 'object' && input.url) {
            var proxied = toProxyUrl(input.url);
            if (proxied !== input.url) {
              var clonedInit = init ? Object.assign({}, init) : {};
              if (!clonedInit.method) clonedInit.method = input.method;
              if (!clonedInit.headers) clonedInit.headers = input.headers;
              if (!clonedInit.body && input.method !== 'GET' && input.method !== 'HEAD') {
                return input.clone().arrayBuffer().then(function(buf) {
                  clonedInit.body = buf;
                  return origFetch(proxied, clonedInit);
                });
              }
              return origFetch(proxied, clonedInit);
            }
          }
        } catch (e) {}
        return origFetch(input, init);
      };
    }

    // Intercept XMLHttpRequest.open
    if (window.XMLHttpRequest && window.XMLHttpRequest.prototype.open) {
      var origOpen = window.XMLHttpRequest.prototype.open;
      window.XMLHttpRequest.prototype.open = function(method, url) {
        var args = Array.prototype.slice.call(arguments);
        if (typeof url === 'string') {
          args[1] = toProxyUrl(url);
        }
        return origOpen.apply(this, args);
      };
    }

    if (document.title) {
      window.parent.postMessage({ type: 'webos-browser-title', title: document.title }, '*');
    }
    window.addEventListener('DOMContentLoaded', function() {
      if (document.title) {
        window.parent.postMessage({ type: 'webos-browser-title', title: document.title }, '*');
      }
    });
    document.addEventListener('click', function(e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var rawHref = a.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) return;
      e.preventDefault();
      try {
        var resolved = new URL(rawHref, BASE_URL).href;
        window.parent.postMessage({ type: 'webos-browser-navigate', url: resolved }, '*');
      } catch (err) {}
    }, true);
    document.addEventListener('submit', function(e) {
      var form = e.target;
      if (!form || !form.tagName || form.tagName.toLowerCase() !== 'form') return;
      var method = (form.getAttribute('method') || 'get').toLowerCase();
      if (method !== 'get') return;
      e.preventDefault();
      try {
        var action = form.getAttribute('action') || BASE_URL;
        var targetUrl = new URL(action, BASE_URL);
        var fd = new FormData(form);
        fd.forEach(function(val, key) {
          targetUrl.searchParams.set(key, String(val));
        });
        window.parent.postMessage({ type: 'webos-browser-navigate', url: targetUrl.href }, '*');
      } catch (err) {}
    }, true);
  } catch (err) {}
})();
</script>`;

  // Remove meta CSP / X-Frame-Options tags that could block iframe rendering
  const withoutMetaCsp = html.replace(
    /<meta[^>]+http-equiv=["']?(Content-Security-Policy|X-Frame-Options)["']?[^>]*>/gi,
    '',
  );

  if (/<head[^>]*>/i.test(withoutMetaCsp)) {
    return withoutMetaCsp.replace(/<head[^>]*>/i, (m) => `${m}\n${bridge}`);
  }
  return `${bridge}\n${withoutMetaCsp}`;
}

function readRequestBody(req: NodeJS.ReadableStream): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk) => chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function webosProxyPlugin(): Plugin {
  return {
    name: 'webos-browser-proxy',
    configureServer(server) {
      server.middlewares.use('/api/proxy', async (req, res) => {
        try {
          if (req.method === 'OPTIONS') {
            res.statusCode = 204;
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', '*');
            res.end();
            return;
          }

          const reqUrl = new URL(req.url ?? '', 'http://localhost');
          const targetRaw = reqUrl.searchParams.get('url') ?? '';
          const mode = reqUrl.searchParams.get('mode') === 'reader' ? 'reader' : 'proxy';

          let parsedTarget: URL;
          try {
            parsedTarget = new URL(targetRaw);
          } catch {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Invalid target URL' }));
            return;
          }

          if (!['http:', 'https:'].includes(parsedTarget.protocol)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Only HTTP/HTTPS URLs are supported' }));
            return;
          }

          if (isBlockedHost(parsedTarget.hostname)) {
            res.statusCode = 403;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ ok: false, error: 'Local/private addresses are blocked' }));
            return;
          }

          const method = (req.method || 'GET').toUpperCase();
          const hasBody = !['GET', 'HEAD'].includes(method);
          const bodyBuf = hasBody ? await readRequestBody(req) : undefined;

          const headers: Record<string, string> = {
            'User-Agent':
              'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
            Accept:
              'text/html,application/xhtml+xml,application/xml;q=0.9,application/json,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.9',
          };
          if (hasBody && req.headers['content-type']) {
            headers['Content-Type'] = String(req.headers['content-type']);
          }

          const upstream = await fetch(parsedTarget.href, {
            method,
            redirect: 'follow',
            headers,
            body: bodyBuf && bodyBuf.length > 0 ? new Uint8Array(bodyBuf) : undefined,
          });

          const contentType = upstream.headers.get('content-type') ?? 'text/html; charset=utf-8';
          const finalUrl = upstream.url || parsedTarget.href;

          res.setHeader('Access-Control-Allow-Origin', '*');

          if (mode === 'reader') {
            const html = await upstream.text();
            const reader = extractReaderData(html, finalUrl);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, ...reader }));
            return;
          }

          if (contentType.includes('text/html')) {
            const html = await upstream.text();
            const patched = injectProxyBridge(html, finalUrl);
            res.statusCode = upstream.status;
            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.end(patched);
            return;
          }

          const buf = Buffer.from(await upstream.arrayBuffer());
          res.statusCode = upstream.status;
          res.setHeader('Content-Type', contentType);
          res.end(buf);
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              ok: false,
              error: err instanceof Error ? err.message : 'Proxy fetch failed',
            }),
          );
        }
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), webosProxyPlugin()],
});
