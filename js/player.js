// Story player: plays the screens on the preview canvas, and exports
// the current screen as PNG or the whole story as a short video.
window.Hasad = window.Hasad || {};

Hasad.player = (() => {
  const DUR = 5000; // ms per screen
  const ANIM = 3500; // ms the screen's animation takes; the rest is a still hold for reading
  const TAIL = 600; // hold on the last frame of the video
  const S = Hasad.screens;

  let cv,
    ctx,
    barsEl,
    getData,
    onState = () => {};
  let idx = 0,
    elapsed = 0,
    playing = true,
    last = 0,
    rec = null;
  let N = 1; // screen count; follows the data, so it is rebuilt every frame

  function init(canvas, bars, dataFn, stateFn) {
    cv = canvas;
    ctx = cv.getContext('2d');
    barsEl = bars;
    getData = dataFn;
    onState = stateFn || onState;
    last = performance.now();
    requestAnimationFrame(tick);
  }

  function tick(now) {
    const dt = Math.min(now - last, 100);
    last = now;
    const d = getData();
    const seq = S.plan(ctx, d);
    N = seq.length;
    if (barsEl.children.length !== N) barsEl.innerHTML = '<i><b></b></i>'.repeat(N);
    if (idx >= N) {
      idx = N - 1;
      elapsed = 0;
    } // e.g. a photo was removed while its screen showed
    if (playing) elapsed += dt;
    if (elapsed >= DUR) {
      if (idx < N - 1) {
        idx++;
        elapsed = 0;
      } else if (rec) {
        if (elapsed >= DUR + TAIL) finishRec();
        elapsed = Math.min(elapsed, DUR + TAIL);
      } else {
        idx = 0;
        elapsed = 0;
      }
    }
    S.draw(ctx, seq, idx, elapsed / ANIM, d); // draw() clamps p at 1, so the screen holds after the animation
    const fills = barsEl.querySelectorAll('b');
    fills.forEach((b, i) => {
      b.style.width = (i < idx ? 100 : i > idx ? 0 : Math.min(100, (elapsed / DUR) * 100)) + '%';
    });
    if (rec) rec.onProgress((idx * DUR + Math.min(elapsed, DUR)) / (N * DUR));
    requestAnimationFrame(tick);
  }

  function go(i) {
    if (rec) return;
    idx = (i + N) % N;
    elapsed = playing ? 0 : DUR - 1; // paused: show the finished frame
  }
  const next = () => go(idx + 1);
  const prev = () => (playing && elapsed > 600 ? go(idx) : go(idx - 1));
  function toggle() {
    if (rec) return;
    playing = !playing;
    onState({ playing });
  }
  // from the first screen, playing (the phone's full-screen "شغّل الستوري")
  function restart() {
    if (!playing) toggle();
    go(0);
  }

  // ---------- export: image ----------
  function exportImage() {
    const off = document.createElement('canvas');
    off.width = S.W;
    off.height = S.H;
    const g = off.getContext('2d'),
      d = getData(),
      seq = S.plan(g, d),
      i = Math.min(idx, seq.length - 1);
    S.draw(g, seq, i, 1, d);
    return new Promise((res, rej) =>
      off.toBlob((b) => (b ? res({ blob: b, screen: i + 1 }) : rej(new Error('toBlob'))), 'image/png'),
    );
  }

  // ---------- export: video ----------
  function pickType() {
    if (!('MediaRecorder' in window)) return null;
    const types = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    return types.find((t) => MediaRecorder.isTypeSupported(t)) || null;
  }
  const canRecord = () => !!pickType() && typeof HTMLCanvasElement.prototype.captureStream === 'function';

  function exportVideo(onProgress) {
    return new Promise((resolve, reject) => {
      const type = pickType();
      if (!type || !cv.captureStream) return reject(new Error('unsupported'));
      const stream = cv.captureStream(30);
      const mr = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 8_000_000 });
      const chunks = [];
      mr.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const aborted = rec && rec.aborted;
        rec = null;
        idx = 0;
        elapsed = 0;
        playing = true;
        onState({ playing, recording: false });
        if (aborted) return reject(new Error('hidden'));
        const blob = new Blob(chunks, { type: type.split(';')[0] });
        resolve({ blob, ext: type.includes('mp4') ? 'mp4' : 'webm' });
      };
      mr.onerror = (e) => {
        rec = null;
        onState({ playing, recording: false });
        reject(e.error || e);
      };
      idx = 0;
      elapsed = 0;
      playing = true;
      rec = { mr, onProgress: onProgress || (() => {}) };
      onState({ playing, recording: true });
      mr.start(250);
    });
  }

  function finishRec() {
    if (rec && rec.mr.state === 'recording') rec.mr.stop();
  }

  // Hidden tabs pause animation frames but not the recorder, so the video would freeze.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rec) {
      rec.aborted = true;
      finishRec();
    }
  });

  return { init, next, prev, toggle, restart, exportImage, exportVideo, canRecord };
})();
