// The big files (stored pictures and Christmas backgrounds) are not inside the .exe, so that the download stays
// under GitHub's 100 MB limit. Praisenter gets them once, on the first start, and keeps them in its data folder.
// Without internet: put the zip next to Praisenter.exe or in the Downloads folder and it is used from there.
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const PACK = {
  id: '1',
  file: 'Praisenter-Pictures-1.zip',
  url: 'https://raw.githubusercontent.com/francism162/church-presenter/downloads/Praisenter-Pictures-1.zip',
  size: 96603387,
  sha256: 'e745c08e5e4137e4d67e16c8b379c4380d878ebd805ecce463a524bbdaa5963f',
};

function setup({ app, onChange }) {
  const url = process.env.PRAISENTER_PACK_URL || PACK.url;
  const bundled = path.join(__dirname, 'data');                        // running from the source folder
  const own = path.join(app.getPath('userData'), 'extras', PACK.id);
  const isBundled = fs.existsSync(path.join(bundled, 'pictures', 'cross'));
  const isDone = () => isBundled || fs.existsSync(path.join(own, 'done.json'));
  const st = { state: isDone() ? 'ready' : 'idle', got: 0, total: PACK.size, error: '' };
  const say = (patch) => { Object.assign(st, patch); onChange({ ...st }); };
  const good = (buf) => buf.length === PACK.size && crypto.createHash('sha256').update(buf).digest('hex') === PACK.sha256;

  // a copy that is already on this computer (for example from a USB stick)
  function localCopy() {
    const dirs = [process.env.PORTABLE_EXECUTABLE_DIR, path.dirname(app.getPath('exe'))];
    try { dirs.push(app.getPath('downloads')); } catch {}
    for (const d of dirs.filter(Boolean)) {
      const f = path.join(d, PACK.file);
      try { if (fs.statSync(f).size === PACK.size) { const b = fs.readFileSync(f); if (good(b)) return b; } } catch {}
    }
    return null;
  }
  async function download() {
    const { net } = require('electron');
    const part = own + '.part';
    fs.mkdirSync(path.dirname(part), { recursive: true });
    let last = null;
    for (let tries = 0; tries < 6; tries++) {
      let have = 0; try { have = fs.statSync(part).size; } catch {}
      if (have > PACK.size) { fs.unlinkSync(part); have = 0; }
      if (have < PACK.size) {
        const stop = new AbortController(); let timer = null;
        const alive = () => { clearTimeout(timer); timer = setTimeout(() => stop.abort(), 30000); };   // nothing for 30 seconds: try again
        try {
          alive();
          const r = await net.fetch(url, { headers: have ? { Range: `bytes=${have}-` } : {}, signal: stop.signal, cache: 'no-store' });
          if (!r.ok) throw new Error('the download site answered ' + r.status);
          if (have && r.status !== 206) have = 0;                       // it started again from the beginning
          const out = fs.openSync(part, have ? 'a' : 'w');
          try {
            let shown = 0;
            for await (const chunk of r.body) {
              alive();
              fs.writeSync(out, chunk); have += chunk.length;
              if (Date.now() - shown > 300) { shown = Date.now(); say({ state: 'loading', got: have }); }
            }
          } finally { fs.closeSync(out); }
        } catch (e) { last = e; } finally { clearTimeout(timer); }
      }
      if (have >= PACK.size) {
        const b = fs.readFileSync(part);
        if (good(b)) return b;
        fs.unlinkSync(part); last = new Error('the file arrived damaged');
      } else await new Promise(r => setTimeout(r, 1500 * (tries + 1)));
    }
    throw last || new Error('no internet');
  }
  async function unpack(buf) {
    say({ state: 'unpacking', got: PACK.size });
    const zip = await require('jszip').loadAsync(buf);
    for (const f of Object.values(zip.files)) {
      if (f.dir || !/^(pictures|backgrounds)\/([\w-]+\/)*[\w-]+\.\w+$/.test(f.name)) continue;
      const to = path.join(own, f.name);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.writeFileSync(to, await f.async('nodebuffer'));
    }
    fs.writeFileSync(path.join(own, 'done.json'), JSON.stringify({ pack: PACK.id }));
    fs.rmSync(own + '.part', { force: true });
  }
  let busy = null;
  function start() {
    if (isDone()) { if (st.state !== 'ready') say({ state: 'ready' }); return Promise.resolve(); }
    if (!busy) {
      say({ state: 'loading', error: '' });
      busy = (async () => {
        try { await unpack(localCopy() || await download()); say({ state: 'ready' }); }
        catch (e) { console.error('extras', e); say({ state: 'failed', error: String(e.message || e) }); }
        finally { busy = null; }
      })();
    }
    return busy;
  }
  return { start, status: () => ({ ...st }), base: isBundled ? bundled : own };
}
module.exports = { setup, PACK };
