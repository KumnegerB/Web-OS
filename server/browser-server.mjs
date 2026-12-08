import http from 'node:http';
import { WebSocketServer } from 'ws';

async function loadChromium() {
  try {
    const pw = await import('playwright');
    return pw.chromium;
  } catch {
    const pwc = await import('playwright-core');
    return pwc.chromium;
  }
}

const PORT = Number(process.env.PORT || process.env.BROWSER_STREAM_PORT || 4173);

let browserPromise = null;

async function getBrowser() {
  if (!browserPromise) {
    browserPromise = (async () => {
      const chromium = await loadChromium();
      const baseArgs = [
        '--disable-blink-features=AutomationControlled',
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
      ];

      // 1. Try bundled Playwright Chromium (Docker / Render)
      try {
        const browser = await chromium.launch({ headless: true, args: baseArgs });
        console.log('[WebOS Browser Stream] Launched bundled Chromium');
        return browser;
      } catch {
        // Fallback to locally installed browser channels (Windows / macOS)
      }

      for (const channel of ['msedge', 'chrome']) {
        try {
          const browser = await chromium.launch({
            channel,
            headless: true,
            args: baseArgs,
          });
          console.log(`[WebOS Browser Stream] Launched headless ${channel}`);
          return browser;
        } catch {
          // Try next channel
        }
      }

      throw new Error('Could not launch Chromium, Microsoft Edge, or Google Chrome.');
    })();
  }
  return browserPromise;
}

const server = http.createServer((req, res) => {
  if (req.url === '/' || req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, service: 'webos-browser-stream' }));
    return;
  }
  res.writeHead(404);
  res.end('Not Found');
});

const wss = new WebSocketServer({ server });

wss.on('connection', async (ws) => {
  let context = null;
  let cdp = null;
  let closed = false;

  const sendJson = (payload) => {
    if (!closed && ws.readyState === 1) {
      ws.send(JSON.stringify(payload));
    }
  };

  try {
    const browser = await getBrowser();
    context = await browser.newContext({
      viewport: { width: 960, height: 540 },
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    });
    const page = await context.newPage();
    cdp = await context.newCDPSession(page);

    const pushMeta = async () => {
      try {
        const url = page.url();
        const title = await page.title();
        sendJson({ type: 'meta', url, title });
      } catch {
        // Ignore if page is navigating
      }
    };

    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) {
        pushMeta();
      }
    });
    page.on('load', pushMeta);

    cdp.on('Page.screencastFrame', async ({ data, sessionId }) => {
      sendJson({ type: 'frame', data });
      try {
        await cdp.send('Page.screencastFrameAck', { sessionId });
      } catch {
        // Ignore if session closed
      }
    });

    await cdp.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 75,
      everyNthFrame: 1,
    });

    sendJson({ type: 'ready' });

    ws.on('message', async (raw) => {
      if (closed) return;
      let msg;
      try {
        msg = JSON.parse(String(raw));
      } catch {
        return;
      }

      try {
        switch (msg.type) {
          case 'navigate':
            if (typeof msg.url === 'string' && /^https?:\/\//i.test(msg.url)) {
              await page.goto(msg.url, { waitUntil: 'domcontentloaded', timeout: 25000 });
              await pushMeta();
            }
            break;

          case 'back':
            await page.goBack({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
            await pushMeta();
            break;

          case 'forward':
            await page.goForward({ waitUntil: 'domcontentloaded', timeout: 10000 }).catch(() => {});
            await pushMeta();
            break;

          case 'reload':
            await page.reload({ waitUntil: 'domcontentloaded', timeout: 15000 }).catch(() => {});
            await pushMeta();
            break;

          case 'resize': {
            const w = Math.max(320, Math.min(1920, Math.round(Number(msg.width) || 960)));
            const h = Math.max(240, Math.min(1200, Math.round(Number(msg.height) || 540)));
            await page.setViewportSize({ width: w, height: h });
            break;
          }

          case 'mousemove':
            await page.mouse.move(Number(msg.x) || 0, Number(msg.y) || 0);
            break;

          case 'mousedown':
            await page.mouse.move(Number(msg.x) || 0, Number(msg.y) || 0);
            await page.mouse.down({ button: msg.button || 'left' });
            break;

          case 'mouseup':
            await page.mouse.move(Number(msg.x) || 0, Number(msg.y) || 0);
            await page.mouse.up({ button: msg.button || 'left' });
            break;

          case 'wheel':
            await page.mouse.wheel(Number(msg.deltaX) || 0, Number(msg.deltaY) || 0);
            break;

          case 'keydown':
            if (typeof msg.key === 'string') {
              await page.keyboard.down(msg.key).catch(() => {});
            }
            break;

          case 'keyup':
            if (typeof msg.key === 'string') {
              await page.keyboard.up(msg.key).catch(() => {});
            }
            break;

          case 'insertText':
            if (typeof msg.text === 'string') {
              await page.keyboard.insertText(msg.text).catch(() => {});
            }
            break;
        }
      } catch (err) {
        sendJson({
          type: 'error',
          error: err instanceof Error ? err.message : String(err),
        });
      }
    });
  } catch (err) {
    sendJson({
      type: 'error',
      error: err instanceof Error ? err.message : String(err),
    });
  }

  ws.on('close', async () => {
    closed = true;
    try {
      if (cdp) await cdp.detach().catch(() => {});
      if (context) await context.close().catch(() => {});
    } catch {
      // Ignore cleanup errors
    }
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[WebOS Browser Stream] Listening on 0.0.0.0:${PORT}`);
});
