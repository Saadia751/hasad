// Story screens, drawn on a 1080x1920 canvas so the same pixels go to the
// preview, the PNG export and the video export.
// Each screen is a function (ctx, p, d): p runs 0 -> 1 over the screen's time,
// d is the data: { name, year, theme, note, items: [{ title, month, bmp }], logos: { icon, lockup } }.
// note is the user's goal for next year (optional).
// plan() builds the story from the data: which screens, in which order. Edit it to add or change screens.
window.Hasad = window.Hasad || {};

Hasad.screens = (() => {
  const W = 1080,
    H = 1920,
    M = 96;
  // ACROSS palette (identity guide): only these colors, plus transparency of them.
  const C = { black: '#000000', white: '#FFFFFF', blue: '#2468FF', cyan: '#1EFAFF', navy: '#03153A' };
  // logo: color of the logo on that background, as the guide's "logo on backgrounds" page sets it.
  // on: text color on an accent-colored chip. pix: pattern colors [rare, mid, common].
  const THEMES = {
    navy: {
      bg: C.navy,
      fg: C.white,
      accent: C.cyan,
      on: C.navy,
      sub: 'rgba(255,255,255,.72)',
      pix: [C.cyan, C.blue, C.blue],
      logo: C.cyan,
    },
    blue: {
      bg: C.blue,
      fg: C.white,
      accent: C.navy,
      on: C.white,
      sub: 'rgba(255,255,255,.8)',
      pix: [C.cyan, C.navy, C.navy],
      logo: C.white,
    },
    black: {
      bg: C.black,
      fg: C.white,
      accent: C.cyan,
      on: C.black,
      sub: 'rgba(255,255,255,.72)',
      pix: [C.cyan, C.blue, C.blue],
      logo: C.white,
    },
    light: {
      bg: C.white,
      fg: C.navy,
      accent: C.blue,
      on: C.white,
      sub: 'rgba(3,21,58,.65)',
      pix: [C.cyan, C.blue, C.blue],
      logo: C.black,
    },
  };
  const themeOf = (d) => THEMES[d.theme] || THEMES.navy;
  const F = (w, s) => `${w} ${s}px "Readex Pro", system-ui, sans-serif`;
  const t = Hasad.t; // all texts live in strings.js

  // ---------- helpers ----------
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = (x) => 1 - Math.pow(1 - x, 3);
  // reveal progress for the window a..b of the screen. Kept smooth on purpose: the pixel look comes from
  // the cells in reveal(); quantizing time on top of that read as dropped frames.
  const pk = (p, a, b) => ease(seg(p, a, b));
  const ar = (n) => String(n); // Western digits: Readex Pro's Arabic-Indic digits read poorly at display sizes

  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function text(ctx, str, x, y, font, color, align = 'center', alpha = 1, dir = 'rtl') {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.direction = dir;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(str, x, y);
    ctx.restore();
  }

  function wrap(ctx, str, font, maxW, maxLines = 2) {
    ctx.font = font;
    const width = (s) => ctx.measureText(s).width;
    // drop letters until s + "…" fits (for a word wider than a whole line)
    const cut = (s) => {
      const ch = [...s];
      while (ch.length > 1 && width(ch.join('') + '…') > maxW) ch.pop();
      return ch.join('') + '…';
    };
    const words = String(str)
      .trim()
      .split(/\s+/)
      .map((w) => (width(w) <= maxW ? w : cut(w)));
    const lines = [];
    let line = '';
    for (const w of words) {
      const test = line ? line + ' ' + w : w;
      if (width(test) <= maxW || !line) line = test;
      else {
        lines.push(line);
        line = w;
      }
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      let last = kept[maxLines - 1].replace(/…$/, '');
      while (last.includes(' ') && width(last + '…') > maxW) last = last.replace(/\s+\S*$/, '');
      kept[maxLines - 1] = width(last + '…') <= maxW ? last + '…' : cut(last);
      return kept;
    }
    return lines;
  }

  // Pixel field: squares that spread out from one point (the identity's "crossing" idea).
  function pixels(ctx, T, seed, p, ox, oy, opts = {}) {
    const cell = opts.cell || 60,
      reach = opts.reach || 1300,
      dens = opts.dens || 0.85;
    const r = rng(seed);
    const grow = ease(seg(p, 0, opts.dur || 0.55));
    for (let y = 0; y < H; y += cell) {
      for (let x = 0; x < W; x += cell) {
        const d = Math.hypot(x - ox, y - oy) / reach;
        const a = r(),
          b = r(),
          c = r();
        if (d > 1 || a > Math.pow(1 - d, 2) * dens) continue;
        if (grow * 1.15 < d + b * 0.15) continue;
        ctx.fillStyle = c > 0.93 ? T.pix[0] : c > 0.6 ? T.pix[1] : T.pix[2];
        ctx.globalAlpha = (c > 0.93 ? 0.55 : c > 0.6 ? 0.35 : 0.18) * (1 - d * 0.6);
        ctx.fillRect(x, y, cell - 2, cell - 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  function base(ctx, T, seed, p, ox, oy, opts) {
    ctx.fillStyle = T.bg;
    ctx.fillRect(0, 0, W, H);
    pixels(ctx, T, seed, p, ox, oy, opts);
  }

  // The logo files are white; recolor once per color (the logo's own shape, in a guide color).
  const tints = new WeakMap();
  function tint(img, color) {
    let m = tints.get(img);
    if (!m) tints.set(img, (m = new Map()));
    if (!m.has(color)) {
      const c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      const g = c.getContext('2d');
      g.drawImage(img, 0, 0);
      g.globalCompositeOperation = 'source-in';
      g.fillStyle = color;
      g.fillRect(0, 0, c.width, c.height);
      m.set(color, c);
    }
    return m.get(color);
  }

  // Draws a logo centered on cx, in the theme's logo color, always fully opaque (it cuts in, never fades).
  // Skips if the image failed to load.
  // Clears a safe area around it first: the guide wants no pattern or other element touching the logo.
  function logo(ctx, img, T, cx, y, w) {
    if (!img) return;
    const h = (w * img.height) / img.width,
      pad = Math.max(32, w * 0.1);
    ctx.fillStyle = T.bg;
    // whole pattern cells (60px), so no sliver of a cut square stays next to the logo
    const down = (v) => Math.floor(v / 60) * 60,
      up = (v) => Math.ceil(v / 60) * 60;
    const x0 = down(cx - w / 2 - pad),
      y0 = down(y - pad);
    ctx.fillRect(x0, y0, up(cx + w / 2 + pad) - x0, up(y + h + pad) - y0);
    ctx.drawImage(tint(img, T.logo), cx - w / 2, y, w, h);
  }

  // lockup at the bottom, right-aligned with the text; cuts in a quarter into the screen
  function footer(ctx, p, d) {
    if (p >= 0.25) logo(ctx, d.logos.lockup, themeOf(d), W - M - 150, H - 230, 300);
  }

  // Stepped pixel reveal: whatever draw() paints shows through grid cells that switch on
  // in a fixed random order as k goes 0 -> 1. Same seed every frame, so a cell never switches back off.
  function reveal(ctx, k, x, y, w, h, cell, seed, draw) {
    if (k <= 0) return;
    if (k >= 1) return draw();
    const r = rng(seed);
    ctx.save();
    ctx.beginPath();
    for (let yy = Math.floor(y / cell) * cell; yy < y + h; yy += cell) {
      for (let xx = Math.floor(x / cell) * cell; xx < x + w; xx += cell) {
        if (r() < k) ctx.rect(xx, yy, cell, cell);
      }
    }
    ctx.clip();
    draw();
    ctx.restore();
  }

  // One line of text with a stepped pixel reveal.
  function ptext(ctx, str, x, y, weight, size, color, align, k, seed, dir = 'rtl') {
    const font = F(weight, size);
    ctx.font = font;
    const w = ctx.measureText(str).width;
    const x0 = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
    reveal(ctx, k, x0 - 4, y - size * 1.1, w + 8, size * 1.5, size >= 200 ? 40 : 20, seed, () =>
      text(ctx, str, x, y, font, color, align, 1, dir),
    );
  }

  // Pixel dissolve: background-colored squares that clear away as k goes 0 -> 1.
  function dissolve(ctx, T, x, y, w, h, k, seed) {
    if (k >= 1) return;
    const r = rng(seed),
      cell = 48;
    ctx.fillStyle = T.bg;
    for (let yy = y; yy < y + h; yy += cell) {
      for (let xx = x; xx < x + w; xx += cell) {
        if (r() > k) ctx.fillRect(xx, yy, Math.min(cell, x + w - xx), Math.min(cell, y + h - yy));
      }
    }
  }

  function title(ctx, p, T, big, small) {
    ptext(ctx, small, W - M, 250, 500, 44, T.accent, 'right', pk(p, 0, 0.15), 201);
    ptext(ctx, big, W - M, 350, 700, 88, T.fg, 'right', pk(p, 0.05, 0.25), 202);
  }

  const sortedItems = (items) =>
    items.map((it, i) => ({ ...it, i })).sort((a, b) => (a.month ?? 99) - (b.month ?? 99) || a.i - b.i);

  const untitled = (it) => it.title || t.storyUntitled;

  // ---------- list layout: splits the achievements into pages that fit ----------
  const LIST_TOP = 480,
    LIST_END = H - 340,
    ROW_FONT = F(500, 50),
    ROW_W = W - 2 * M - 120;

  function pages(ctx, items) {
    const out = [];
    let page = [],
      y = LIST_TOP;
    for (const it of items) {
      const lines = wrap(ctx, untitled(it), ROW_FONT, ROW_W, 2);
      const h = lines.length * 66 + (it.month != null ? 52 : 0) + 8;
      if (page.length && y + h > LIST_END) {
        out.push(page);
        page = [];
        y = LIST_TOP;
      }
      page.push({ ...it, lines, y });
      y += Math.max(h, 80) + 34;
    }
    if (page.length) out.push(page);
    return out;
  }

  // ---------- screens ----------
  // 12 squares, January on the right (RTL): months with an achievement light up, one square per beat
  function monthGrid(ctx, p, T, items) {
    const lit = new Set(items.map((it) => it.month).filter((m) => m != null));
    if (!lit.size) return;
    const sq = 60,
      gap = 14,
      y = 1300;
    for (let m = 0; m < 12 && p >= 0.3 + m * 0.02; m++) {
      const x = W - M - sq - m * (sq + gap);
      if (lit.has(m)) {
        ctx.fillStyle = T.accent;
        ctx.fillRect(x, y, sq, sq);
      } else {
        ctx.strokeStyle = T.sub;
        ctx.lineWidth = 4;
        ctx.strokeRect(x + 2, y + 2, sq - 4, sq - 4);
      }
    }
    ptext(ctx, t.storyMonths, W - M, 1430, 300, 36, T.sub, 'right', pk(p, 0.55, 0.65), 4);
  }

  function intro(ctx, p, d) {
    const T = themeOf(d);
    base(ctx, T, 11, p, 0, H, { reach: 1050 });
    if (p >= 0.05) logo(ctx, d.logos.icon, T, W - M - 80, 200, 160);
    ptext(ctx, t.storyYearOf, W - M, 640, 500, 60, T.accent, 'right', pk(p, 0.05, 0.2), 1);
    // the year as big as it gets: it runs 70px off the left edge
    ctx.font = F(700, 100);
    const ys = Math.min(560, ((W - M + 70) / ctx.measureText(ar(d.year)).width) * 100);
    ptext(ctx, ar(d.year), W - M, 1080, 700, ys, T.fg, 'right', pk(p, 0.12, 0.35), 2, 'ltr');
    ptext(ctx, t.storyName(d.name), W - M, 1210, 500, 68, T.fg, 'right', pk(p, 0.25, 0.42), 3);
    monthGrid(ctx, p, T, d.items);
    footer(ctx, p, d);
  }

  function count(ctx, p, d) {
    const T = themeOf(d);
    base(ctx, T, 22, p, W, 0, { reach: 1000 });
    const n = d.items.length,
      shown = Math.round(n * ease(seg(p, 0.1, 0.45)));
    ptext(ctx, t.storyDone, W - M, 420, 500, 64, T.fg, 'right', pk(p, 0.02, 0.2), 21);
    // the number runs off the left edge
    const size = n >= 10 ? 760 : 1040;
    ptext(ctx, ar(shown), -size * 0.1, 1260, 700, size, T.accent, 'left', pk(p, 0.1, 0.3), 22, 'ltr');
    ptext(ctx, t.storyCount(n), W - M, 1420, 700, 96, T.fg, 'right', pk(p, 0.35, 0.5), 23);
    ptext(ctx, t.storyStep, W - M, 1500, 300, 44, T.sub, 'right', pk(p, 0.4, 0.55), 24);
    // one square per achievement, counting up with the number
    ctx.fillStyle = T.accent;
    for (let j = 0; j < shown; j++) ctx.fillRect(W - M - 72 - j * 88, 1540, 72, 72);
    footer(ctx, p, d);
  }

  function highlights(ctx, p, d, page) {
    const T = themeOf(d);
    base(ctx, T, 33, p, 0, 0, { reach: 1100, dens: 0.6 });
    title(ctx, p, T, t.storyHighlights, ar(d.year));
    page.forEach((it, j) => {
      const h = Math.max(80, it.lines.length * 66 + (it.month != null ? 52 : 0) + 8);
      reveal(ctx, pk(p, 0.12 + j * 0.06, 0.32 + j * 0.06), M, it.y - 10, W - 2 * M, h + 20, 24, 300 + j, () => {
        ctx.fillStyle = T.accent;
        ctx.fillRect(W - M - 72, it.y, 72, 72);
        text(ctx, ar(it.n), W - M - 36, it.y + 54, F(700, 44), T.on, 'center');
        it.lines.forEach((ln, i) => text(ctx, ln, W - M - 110, it.y + 52 + i * 66, ROW_FONT, T.fg, 'right'));
        if (it.month != null)
          text(
            ctx,
            t.months[it.month],
            W - M - 110,
            it.y + 52 + it.lines.length * 66 - 6,
            F(300, 36),
            T.accent,
            'right',
            0.85,
          );
      });
    });
    footer(ctx, p, d);
  }

  // One screen per achievement that has a photo. The logo stays off the photo (guide: no logo on busy visuals).
  function photo(ctx, p, d, it) {
    const T = themeOf(d);
    base(ctx, T, 60 + it.n, p, it.n % 2 ? W : 0, 0, { reach: 900, dens: 0.5 });
    // the whole photo, never cropped: as big as fits, centered in height between y 290 and 1330
    const maxH = 1040,
      s = Math.min((W - M) / it.bmp.width, maxH / it.bmp.height);
    const w = Math.round(it.bmp.width * s),
      h = Math.round(it.bmp.height * s);
    // it sticks to one edge, switching sides from one achievement to the next
    const x = it.n % 2 ? 0 : W - w,
      y = 290 + Math.round((maxH - h) / 2);
    ptext(
      ctx,
      it.month != null ? t.months[it.month] : ar(d.year),
      W - M,
      y - 60,
      500,
      44,
      T.accent,
      'right',
      pk(p, 0, 0.15),
      400 + it.n,
    );
    ctx.drawImage(it.bmp, x, y, w, h);
    dissolve(ctx, T, x, y, w, h, ease(seg(p, 0.08, 0.45)), 100 + it.n);
    wrap(ctx, untitled(it), F(700, 60), W - 2 * M, 2).forEach((ln, j) =>
      ptext(
        ctx,
        ln,
        W - M,
        y + h + 100 + j * 80,
        700,
        60,
        T.fg,
        'right',
        pk(p, 0.35 + j * 0.05, 0.55 + j * 0.05),
        500 + it.n * 3 + j,
      ),
    );
    footer(ctx, p, d);
  }

  // The user's goal for next year, big and bold on its own screen.
  function goal(ctx, p, d) {
    const T = themeOf(d);
    base(ctx, T, 77, p, 0, H * 0.6, { reach: 1200, dens: 0.95, dur: 0.4 });
    // biggest size that fits in 3 lines without cutting
    const size = [112, 96, 80, 68].find((s) => wrap(ctx, d.note, F(700, s), W - 2 * M, 99).length <= 3) || 68;
    const lines = wrap(ctx, d.note, F(700, size), W - 2 * M, 3);
    const lh = size * 1.3,
      top = 960 - (lines.length * lh) / 2;
    ptext(ctx, t.storyGoal(ar(d.year + 1)), W - M, top - 90, 500, 60, T.accent, 'right', pk(p, 0.05, 0.25), 70);
    lines.forEach((ln, j) =>
      ptext(
        ctx,
        ln,
        W - M,
        top + (j + 0.8) * lh,
        700,
        size,
        T.fg,
        'right',
        pk(p, 0.15 + j * 0.08, 0.35 + j * 0.08),
        71 + j,
      ),
    );
    footer(ctx, p, d);
  }

  function outro(ctx, p, d) {
    const T = themeOf(d);
    base(ctx, T, 55, p, W / 2, H, { reach: 1700, dens: 0.9, dur: 0.7 });
    // the one centered screen: the community's sign-off around the lockup
    ptext(ctx, t.storyFrom, W / 2, 560, 700, 92, T.fg, 'center', pk(p, 0.05, 0.3), 90);
    ptext(ctx, t.storyTo, W / 2, 680, 700, 92, T.accent, 'center', pk(p, 0.18, 0.42), 91);
    if (p >= 0.32) logo(ctx, d.logos.lockup, T, W / 2, 820, 640);
    const e = pk(p, 0.45, 0.65);
    ptext(ctx, t.storyMake, W / 2, 1290, 500, 52, T.fg, 'center', e, 92);
    ptext(ctx, 'joinacross.org', W / 2, 1370, 400, 46, T.accent, 'center', e, 93, 'ltr');
    ptext(ctx, t.hashtag, W / 2, 1460, 300, 36, T.sub, 'center', e, 94);
  }

  // The story, built from the data: screens with nothing to show are left out.
  function plan(ctx, d) {
    const items = sortedItems(d.items).map((it, i) => ({ ...it, n: i + 1 }));
    const seq = [intro];
    if (items.length) seq.push(count);
    pages(ctx, items).forEach((page) => seq.push((c, p, dd) => highlights(c, p, dd, page)));
    items.filter((it) => it.bmp).forEach((it) => seq.push((c, p, dd) => photo(c, p, dd, it)));
    if (d.note) seq.push(goal);
    seq.push(outro);
    return seq;
  }

  return { W, H, ar, plan, draw: (ctx, seq, i, p, d) => seq[i](ctx, clamp(p), d) };
})();
