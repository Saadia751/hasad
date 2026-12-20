// App wiring: editor state <-> IndexedDB <-> story player.
(() => {
  const MAX = 10;
  const $ = (s) => document.querySelector(s);
  const { ar } = Hasad.screens;
  const T = Hasad.t; // all texts live in strings.js
  const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

  const state = { name: '', year: new Date().getFullYear(), theme: 'navy', note: '', items: [] };
  const bitmaps = new Map(); // item id -> ImageBitmap (for drawing)
  const thumbs = new Map(); // item id -> object URL (for the list)
  const logos = { icon: null, lockup: null };
  let storageOk = true;

  // ---------- persistence ----------
  let saveT = 0;
  const saveFailed = () => {
    storageOk = false;
    status(T.saveFailed);
  };
  function flush() {
    clearTimeout(saveT);
    saveT = 0;
    if (!storageOk) return;
    Hasad.db.save(state).catch(saveFailed);
  }
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(flush, 250);
  }
  // closing the tab or switching apps must not drop the last edit
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && saveT) flush();
  });

  async function restore() {
    try {
      const { profile, items } = await Hasad.db.load();
      if (profile) {
        state.name = profile.name || '';
        state.year = profile.year || state.year;
        state.theme = profile.theme || state.theme;
        state.note = profile.note || '';
      }
      state.items = items.map((it) => ({
        id: it.id,
        title: it.title || '',
        month: it.month ?? null,
        img: it.img || null,
      }));
      // one unreadable photo drops only that photo, not saving for the whole session
      await Promise.all(
        state.items
          .filter((it) => it.img)
          .map((it) =>
            setImage(it, it.img).catch(() => {
              it.img = null;
            }),
          ),
      );
    } catch {
      storageOk = false;
    }
  }

  // ---------- images ----------
  async function shrink(file) {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, 1440 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s);
    c.height = Math.round(bmp.height * s);
    const g = c.getContext('2d');
    g.fillStyle = '#FFFFFF'; // JPEG has no transparency: see-through PNGs would turn black
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bmp, 0, 0, c.width, c.height);
    bmp.close && bmp.close();
    return new Promise((res) => c.toBlob(res, 'image/jpeg', 0.88));
  }

  async function setImage(it, blob) {
    it.img = blob;
    const bmp = await createImageBitmap(blob);
    bitmaps.get(it.id)?.close(); // free the old decoded photo now, not at some later GC
    bitmaps.set(it.id, bmp);
    if (thumbs.has(it.id)) URL.revokeObjectURL(thumbs.get(it.id));
    thumbs.set(it.id, URL.createObjectURL(blob));
  }

  function dropImage(id) {
    bitmaps.get(id)?.close();
    bitmaps.delete(id);
    if (thumbs.has(id)) URL.revokeObjectURL(thumbs.get(id));
    thumbs.delete(id);
  }

  // ---------- editor ----------
  const monthOptions =
    `<option value="">${T.monthOptional}</option>` +
    T.months.map((m, i) => `<option value="${i}">${m}</option>`).join('');

  function render() {
    const list = $('#list');
    list.innerHTML = state.items
      .map(
        (it, i) => `
      <li class="item" data-id="${it.id}">
        <span class="num">${ar(i + 1)}</span>
        <div class="ifields">
          <input class="t" type="text" maxlength="90" placeholder="${T.itemExample}" aria-label="${T.itemLabel(i + 1)}">
          <div class="row2">
            <select class="m" aria-label="${T.month}">${monthOptions}</select>
            <label class="pic${thumbs.has(it.id) ? ' has' : ''}" title="${T.photoTitle}">
              <input class="f" type="file" accept="image/*">
              ${thumbs.has(it.id) ? `<img src="${thumbs.get(it.id)}" alt="">` : T.photoAdd}
            </label>
            <button class="del" type="button" aria-label="${T.itemDelete}">×</button>
          </div>
        </div>
      </li>`,
      )
      .join('');
    // values set via properties, never as markup
    list.querySelectorAll('.item').forEach((li, i) => {
      li.querySelector('.t').value = state.items[i].title;
      li.querySelector('.m').value = state.items[i].month ?? '';
    });
    const n = state.items.length;
    $('#count').textContent = T.countOf(ar(n), ar(MAX));
    $('#empty').hidden = n > 0;
    $('#add').disabled = n >= MAX;
  }

  // Update one item's photo box in place: a full render() would drop focus from the field being typed in.
  function showPic(it) {
    const pic = document.querySelector(`#list .item[data-id="${it.id}"] .pic`);
    if (!pic) return;
    const input = pic.querySelector('.f');
    input.value = ''; // lets the same file be picked again
    const url = thumbs.get(it.id);
    pic.classList.toggle('has', !!url);
    [...pic.childNodes].forEach((n) => n !== input && n.remove()); // keep the input itself so its focus survives
    pic.append(url ? Object.assign(new Image(), { src: url, alt: '' }) : T.photoAdd);
  }

  const itemOf = (el) => state.items.find((it) => it.id === el.closest('.item').dataset.id);

  function add(title = '', month = null) {
    if (state.items.length >= MAX) return null;
    const it = { id: uid(), title, month, img: null };
    state.items.push(it);
    return it;
  }

  function bindEditor() {
    $('#name').value = state.name;
    $('#year').value = state.year;
    $('#name').addEventListener('input', (e) => {
      state.name = e.target.value.trim();
      save();
    });
    $('#year').addEventListener('input', (e) => {
      const y = parseInt(e.target.value, 10);
      if (y >= 2000 && y <= 2100) {
        state.year = y;
        save();
      }
    });
    $('#note').value = state.note;
    $('#theme').value = state.theme;
    document.body.dataset.story = state.theme;
    $('#note').addEventListener('input', (e) => {
      state.note = e.target.value.trim();
      save();
    });
    $('#theme').addEventListener('change', (e) => {
      state.theme = e.target.value;
      document.body.dataset.story = state.theme;
      save();
    });

    const list = $('#list');
    list.addEventListener('input', (e) => {
      if (e.target.matches('.t')) {
        itemOf(e.target).title = e.target.value;
        save();
      }
    });
    list.addEventListener('change', async (e) => {
      const t = e.target;
      if (t.matches('.m')) {
        itemOf(t).month = t.value === '' ? null : Number(t.value);
        save();
      }
      if (t.matches('.f') && t.files[0]) {
        const it = itemOf(t);
        status(T.photoLoading);
        try {
          const blob = await shrink(t.files[0]);
          if (state.items.includes(it)) {
            // item may be deleted meanwhile
            await setImage(it, blob);
            if (storageOk) Hasad.db.putPhoto(it.id, blob).catch(saveFailed);
          }
          status('');
        } catch {
          status(T.photoFailed);
        }
        showPic(it);
      }
    });
    list.addEventListener('click', (e) => {
      if (!e.target.matches('.del')) return;
      const it = itemOf(e.target);
      state.items = state.items.filter((x) => x !== it);
      dropImage(it.id);
      render();
      save();
    });

    $('#add').addEventListener('click', () => {
      if (!add()) return;
      render();
      save();
      const inputs = document.querySelectorAll('#list .t');
      inputs[inputs.length - 1]?.focus();
    });

    $('#sample').addEventListener('click', () => {
      if (!state.name) {
        state.name = T.sampleName;
        $('#name').value = state.name;
      }
      T.sampleItems.forEach(([t, m]) => add(t, m));
      render();
      save();
      status(T.sampleAdded);
    });

    $('#clear').addEventListener('click', (e) => {
      const b = e.currentTarget;
      if (b.dataset.armed !== '1') {
        b.dataset.armed = '1';
        b.textContent = T.clearSure;
        setTimeout(() => {
          b.dataset.armed = '';
          b.textContent = T.clear;
        }, 3000);
        return;
      }
      b.dataset.armed = '';
      b.textContent = T.clear;
      clearTimeout(saveT);
      saveT = 0; // a pending save would bring the data back after the wipe
      state.items.forEach((it) => dropImage(it.id));
      state.items = [];
      state.name = '';
      state.note = '';
      $('#name').value = '';
      $('#note').value = '';
      render();
      Hasad.db.wipe().catch(saveFailed);
    });
  }

  // ---------- player + export ----------
  const data = () => ({
    name: state.name,
    year: state.year,
    theme: state.theme,
    note: state.note,
    items: state.items.map((it) => ({ title: it.title.trim(), month: it.month, bmp: bitmaps.get(it.id) || null })),
    logos,
  });

  function status(msg) {
    $('#status').textContent = msg;
  }

  let lastFile = null;
  function offer(file, label) {
    lastFile = file;
    $('#resultText').textContent = label;
    $('#result').hidden = false;
    const canShare = !!(navigator.canShare && navigator.canShare({ files: [file] }));
    $('#share').hidden = !canShare;
  }

  function download(file) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function bindPlayer() {
    const P = Hasad.player;
    P.init($('#cv'), $('#bars'), data, (s) => {
      $('#play').dataset.playing = s.playing; // CSS shows the pause or play icon
      $('#play').setAttribute('aria-label', s.playing ? T.pause : T.play);
      if ('recording' in s) {
        $('#recmask').hidden = !s.recording;
        // the video records the live preview, so any edit mid-recording would end up in it
        document
          .querySelectorAll('.card input, .card select, .card button, .controls button, .export button')
          .forEach((b) => {
            b.disabled = s.recording;
          });
        if (!s.recording) render();
      }
    });

    $('#next').addEventListener('click', P.next);
    $('#prev').addEventListener('click', P.prev);
    // phone: a tap on the small preview opens it full-screen; inside, left/right taps move like Instagram
    const small = matchMedia('(max-width: 960px)'),
      phone = $('#phone');
    let opener = null,
      pageTint = '';
    const tint = $('meta[name="theme-color"]'); // Safari paints its bars with this
    const openFull = (from) => {
      opener = from;
      phone.classList.add('full');
      document.body.classList.add('has-full');
      pageTint = tint.content;
      tint.content = getComputedStyle(document.body).getPropertyValue('--story-bg').trim();
      P.restart();
      $('#close').focus();
    };
    const closeFull = () => {
      if (!phone.classList.contains('full')) return;
      phone.classList.remove('full');
      document.body.classList.remove('has-full');
      tint.content = pageTint;
      if (opener) opener.focus();
    };
    const tap = (move) => (e) =>
      small.matches && !phone.classList.contains('full') ? openFull(e.currentTarget) : move();
    $('#tapNext').addEventListener('click', tap(P.next));
    $('#tapPrev').addEventListener('click', tap(P.prev));
    $('#playFull').addEventListener('click', (e) => openFull(e.currentTarget));
    $('#close').addEventListener('click', closeFull);
    small.addEventListener('change', () => {
      if (!small.matches) closeFull();
    });

    $('#play').addEventListener('click', () => P.toggle());
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') return closeFull();
      if (e.target.closest('input, select, textarea, button')) return;
      if (e.key === 'ArrowLeft') P.next();
      else if (e.key === 'ArrowRight') P.prev();
      else if (e.key === ' ') {
        e.preventDefault();
        P.toggle();
      }
    });

    $('#expImage').addEventListener('click', async () => {
      try {
        const { blob, screen } = await P.exportImage();
        const file = new File([blob], `hasad-${state.year}-${screen}.png`, { type: 'image/png' });
        offer(file, T.imageReady(ar(screen)));
        download(file);
      } catch {
        status(T.imageFailed);
      }
    });

    if (!P.canRecord()) {
      $('#expVideo').disabled = true;
      $('#expVideo').title = T.videoUnsupported;
    }
    $('#expVideo').addEventListener('click', async () => {
      $('#result').hidden = true;
      status('');
      try {
        const { blob, ext } = await P.exportVideo((k) => {
          $('#rectext').textContent = `${T.recording} ${Math.round(k * 100)}%`;
        });
        const file = new File([blob], `hasad-${state.year}.${ext}`, { type: blob.type });
        offer(file, T.videoReady(ext.toUpperCase()));
        status(ext === 'webm' ? T.videoWebm : '');
      } catch (err) {
        status(err && err.message === 'hidden' ? T.videoHidden : T.videoFailed);
      }
    });

    $('#save').addEventListener('click', () => lastFile && download(lastFile));
    $('#share').addEventListener('click', async () => {
      if (!lastFile) return;
      try {
        await navigator.share({ files: [lastFile], title: T.shareTitle, text: T.hashtag });
      } catch {
        /* cancelled */
      }
    });
  }

  // ---------- light / dark page (light is the default) ----------
  function bindMode() {
    const root = document.documentElement,
      b = $('#mode');
    const show = () => {
      const dark = root.dataset.theme === 'dark';
      b.title = dark ? T.lightMode : T.darkMode;
      b.setAttribute('aria-label', b.title);
      $('meta[name="theme-color"]').content = dark ? '#03153A' : '#FFFFFF';
    };
    b.addEventListener('click', () => {
      const dark = root.dataset.theme !== 'dark';
      if (dark) root.dataset.theme = 'dark';
      else delete root.dataset.theme;
      try {
        localStorage.setItem('hasad-mode', dark ? 'dark' : 'light');
      } catch {
        /* private mode: just not remembered */
      }
      show();
      drawBand(); // its navy/white pixels follow the mode
    });
    show();
  }

  // ---------- pixel band ----------
  // a short band of solid palette pixels across the page, dense at the start (right, RTL) and thinning out
  function drawBand() {
    const c = $('#band'),
      dpr = Math.min(2, window.devicePixelRatio || 1);
    const s = innerWidth <= 480 ? 12 : 24,
      w = c.clientWidth,
      h = s * 4;
    c.width = w * dpr;
    c.height = h * dpr;
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const dark = document.documentElement.dataset.theme === 'dark';
    let a = 11;
    const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let x = w - s; x > -s; x -= s) {
      const t = (w - x) / w; // 0 at the right edge, 1 at the left
      for (let y = 0; y < h; y += s) {
        const k = r(),
          col = r();
        if (k < t * 1.15) continue;
        g.fillStyle = col < 0.6 ? '#2468FF' : col < 0.85 ? (dark ? '#FFFFFF' : '#03153A') : '#1EFAFF';
        g.fillRect(x, y, s, s);
      }
    }
  }

  // ---------- boot ----------
  function loadImg(src) {
    return new Promise((res) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => res(null);
      i.src = src;
    });
  }

  async function boot() {
    bindMode();
    drawBand();
    let rt = 0;
    addEventListener('resize', () => {
      clearTimeout(rt);
      rt = setTimeout(drawBand, 150);
    });
    const L = window.ACROSS_LOGOS || {};
    const fonts = ['300', '400', '500', '700'].map((w) =>
      document.fonts ? document.fonts.load(`${w} 40px "Readex Pro"`, 'حصاد ACROSS ٠١٢') : null,
    );
    [logos.icon, logos.lockup] = await Promise.all([loadImg(L.icon), loadImg(L.lockup)]);
    await Promise.race([Promise.all(fonts), new Promise((r) => setTimeout(r, 2500))]).catch(() => {});
    await restore();
    render();
    bindEditor();
    bindPlayer();
    if (!storageOk) status(T.noStorage);
  }

  boot();
})();
