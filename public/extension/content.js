// Vayun Skydive Extension — In-Page HUD Overlay & Deep DOM Automation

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

  function findElementByQuery(query, preferInput = false) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return null;

    if (/^[#.\[]/.test(q)) {
      try {
        const direct = document.querySelector(query);
        if (direct) return direct;
      } catch {
        // ignore invalid selector
      }
    }

    const selector = preferInput
      ? 'input:not([type="hidden"]), textarea, [contenteditable="true"], select'
      : 'button, a, input, textarea, select, [role="button"], [role="link"], [role="tab"]';

    const candidates = Array.from(document.querySelectorAll(selector)).filter((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    });

    const getLabel = (el) =>
      (
        el.innerText ||
        el.getAttribute('aria-label') ||
        el.getAttribute('placeholder') ||
        el.getAttribute('title') ||
        el.getAttribute('name') ||
        el.value ||
        ''
      )
        .trim()
        .toLowerCase();

    return (
      candidates.find((el) => getLabel(el) === q) ||
      candidates.find((el) => getLabel(el).includes(q)) ||
      null
    );
  }

  function inspectDom() {
    const elements = Array.from(
      document.querySelectorAll('button, a, input:not([type="hidden"]), textarea, select, [role="button"], [role="tab"]')
    )
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && r.top >= 0 && r.top <= window.innerHeight + 350;
      })
      .slice(0, 32)
      .map((el, idx) => {
        const r = el.getBoundingClientRect();
        const label = (
          el.innerText ||
          el.getAttribute('aria-label') ||
          el.getAttribute('placeholder') ||
          el.getAttribute('title') ||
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

    const rawText = (document.body?.innerText || '').replace(/\s+/g, ' ').trim();
    const textSnippet = rawText.slice(0, 2600);
    const wordCount = rawText ? rawText.split(' ').length : 0;
    const headingCount = document.querySelectorAll('h1, h2, h3').length;
    return { elements, textSnippet, wordCount, headingCount };
  }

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
        const el = findElementByQuery(msg.selector || msg.text, false);
        if (!el) {
          sendResponse({ ok: false, error: `Element "${msg.selector || msg.text}" not found on page` });
          return;
        }
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        showHudHighlight(el, msg.action === 'click' ? `CLICK // ${msg.selector || msg.text}` : msg.label || 'SKYDIVE');
        if (msg.action === 'click') {
          setTimeout(() => el.click(), 160);
          sendResponse({ ok: true, output: `Clicked "${msg.selector || msg.text}" on page` });
        } else {
          sendResponse({ ok: true, output: `Highlighted "${msg.selector || msg.text}"` });
        }
        return;
      }

      if (msg.action === 'fill') {
        const el =
          (msg.selector ? findElementByQuery(msg.selector, true) : null) ||
          document.querySelector('input[type="search"], input[name="q"], input[name="search_query"], input:not([type="hidden"]), textarea');
        if (!el) {
          sendResponse({ ok: false, error: 'No visible text input found on page' });
          return;
        }
        el.focus();
        showHudHighlight(el, `TYPE // ${String(msg.text || '').slice(0, 20)}`);
        if (el.isContentEditable) {
          el.textContent = msg.text || '';
        } else {
          const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
          if (el.tagName === 'INPUT' && nativeSetter) {
            nativeSetter.call(el, msg.text || '');
          } else {
            el.value = msg.text || '';
          }
        }
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
        if (msg.pressEnter) {
          el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
          el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, bubbles: true }));
          if (el.form && typeof el.form.requestSubmit === 'function') {
            el.form.requestSubmit();
          }
        }
        sendResponse({ ok: true, output: `Typed "${String(msg.text || '').slice(0, 32)}" into page` });
        return;
      }
    }
  });
}
