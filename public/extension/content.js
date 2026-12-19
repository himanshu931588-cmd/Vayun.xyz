// Vayun Skydive Extension — In-Page HUD Overlay & DOM Control Script

if (!window.__vayunSkydiveContentLoaded) {
  window.__vayunSkydiveContentLoaded = true;

  let hudBox = null;
  let lastEscTime = 0;

  function clearHud() {
    if (hudBox && hudBox.parentNode) {
      hudBox.parentNode.removeChild(hudBox);
    }
    hudBox = null;
  }

  function showHudHighlight(el, label = 'SKYDIVE TARGET') {
    clearHud();
    if (!el || !el.getBoundingClientRect) return;
    const r = el.getBoundingClientRect();

    const box = document.createElement('div');
    box.id = '__vayun_skydive_hud';
    Object.assign(box.style, {
      position: 'fixed',
      left: `${Math.max(2, r.left - 4)}px`,
      top: `${Math.max(2, r.top - 4)}px`,
      width: `${Math.max(24, r.width + 8)}px`,
      height: `${Math.max(24, r.height + 8)}px`,
      border: '2px solid #1CC8FF',
      background: 'rgba(28, 200, 255, 0.14)',
      borderRadius: '8px',
      boxShadow: '0 0 18px rgba(28, 200, 255, 0.45)',
      zIndex: '2147483647',
      pointerEvents: 'none',
      transition: 'all 0.2s ease'
    });

    const tag = document.createElement('div');
    tag.textContent = label;
    Object.assign(tag.style, {
      position: 'absolute',
      top: '-22px',
      left: '0',
      background: '#1CC8FF',
      color: '#0B0D12',
      fontFamily: 'monospace',
      fontSize: '10px',
      fontWeight: '700',
      padding: '2px 6px',
      borderRadius: '4px',
      whiteSpace: 'nowrap'
    });

    box.appendChild(tag);
    document.documentElement.appendChild(box);
    hudBox = box;
    setTimeout(clearHud, 2600);
  }

  function findElementByQuery(query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return null;

    // Try CSS selector if it looks like one
    if (/^[#.\[]/.test(q)) {
      try {
        const direct = document.querySelector(query);
        if (direct) return direct;
      } catch {
        // ignore invalid selector
      }
    }

    const candidates = Array.from(
      document.querySelectorAll('button, a, input, textarea, select, [role="button"], [role="link"]')
    ).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    return (
      candidates.find((el) => {
        const txt = (
          el.innerText ||
          el.getAttribute('aria-label') ||
          el.getAttribute('placeholder') ||
          el.getAttribute('name') ||
          el.value ||
          ''
        )
          .trim()
          .toLowerCase();
        return txt === q;
      }) ||
      candidates.find((el) => {
        const txt = (
          el.innerText ||
          el.getAttribute('aria-label') ||
          el.getAttribute('placeholder') ||
          el.getAttribute('name') ||
          el.value ||
          ''
        )
          .trim()
          .toLowerCase();
        return txt.includes(q);
      }) ||
      null
    );
  }

  function inspectDom() {
    const elements = Array.from(
      document.querySelectorAll('button, a, input, textarea, select, [role="button"]')
    )
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.top >= 0 && r.top <= window.innerHeight + 300;
      })
      .slice(0, 28)
      .map((el, idx) => {
        const r = el.getBoundingClientRect();
        const label = (
          el.innerText ||
          el.getAttribute('aria-label') ||
          el.getAttribute('placeholder') ||
          el.getAttribute('name') ||
          el.tagName
        )
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 48);
        return {
          index: idx,
          tag: el.tagName.toLowerCase(),
          label,
          x: Math.round(r.left),
          y: Math.round(r.top)
        };
      })
      .filter((item) => item.label);

    const textSnippet = (document.body?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 2200);
    return { elements, textSnippet };
  }

  // Double-Tap Esc Kill-Switch inside webpages
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const now = Date.now();
      if (now - lastEscTime < 480) {
        clearHud();
        chrome.runtime.sendMessage({ type: 'SKYDIVE_ESC_KILL' }).catch(() => {});
        lastEscTime = 0;
      } else {
        lastEscTime = now;
      }
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'SKYDIVE_PING') {
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === 'SKYDIVE_CLEAR_HUD') {
      clearHud();
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === 'SKYDIVE_INSPECT_DOM') {
      sendResponse(inspectDom());
      return;
    }

    if (msg.type === 'SKYDIVE_DOM_ACTION') {
      if (msg.action === 'scroll') {
        const dir = msg.direction || 'down';
        if (dir === 'top') window.scrollTo({ top: 0, behavior: 'smooth' });
        else if (dir === 'bottom') window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
        else if (dir === 'up') window.scrollBy({ top: -Math.round(window.innerHeight * 0.75), behavior: 'smooth' });
        else window.scrollBy({ top: Math.round(window.innerHeight * 0.75), behavior: 'smooth' });
        sendResponse({ ok: true, output: `Scrolled page ${dir}` });
        return;
      }

      if (msg.action === 'highlight' || msg.action === 'click') {
        const el = findElementByQuery(msg.selector || msg.text);
        if (!el) {
          sendResponse({ ok: false, error: `Element "${msg.selector || msg.text}" not found on page` });
          return;
        }
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showHudHighlight(el, msg.action === 'click' ? `CLICK // ${msg.selector || msg.text}` : msg.label || 'SKYDIVE');
        if (msg.action === 'click') {
          setTimeout(() => el.click(), 180);
          sendResponse({ ok: true, output: `Clicked "${msg.selector || msg.text}" on page` });
        } else {
          sendResponse({ ok: true, output: `Highlighted "${msg.selector || msg.text}"` });
        }
        return;
      }

      if (msg.action === 'fill') {
        const el =
          findElementByQuery(msg.selector) ||
          document.querySelector('input:not([type="hidden"]), textarea');
        if (!el) {
          sendResponse({ ok: false, error: 'No visible text input found on page' });
          return;
        }
        el.focus();
        showHudHighlight(el, `TYPE // ${String(msg.text || '').slice(0, 20)}`);
        el.value = msg.text || '';
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        sendResponse({ ok: true, output: `Filled "${String(msg.text || '').slice(0, 32)}" into page input` });
        return;
      }
    }
  });
}
