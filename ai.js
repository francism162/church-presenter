// The free AI services (all speak the same "OpenAI style" language) and what to do when they are busy:
// try the next free model with the same key, then the next service that has a key, then wait a little and go round again.
const PROVIDERS = {
  gemini: {
    name: 'Google Gemini', url: 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', models: 'https://generativelanguage.googleapis.com/v1beta/openai/models',
    model: 'gemini-flash-latest', keyPage: 'https://aistudio.google.com/apikey',
    // free on Google's price page in December 2026; each has its own daily limit and its own queue
    more: ['gemini-3.6-flash', 'gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-3-flash-preview', 'gemini-3.1-flash-lite', 'gemini-2.5-flash-lite'],
  },
  groq: {
    name: 'Groq', url: 'https://api.groq.com/openai/v1/chat/completions', models: 'https://api.groq.com/openai/v1/models',
    model: 'openai/gpt-oss-120b', keyPage: 'https://console.groq.com/keys', more: ['openai/gpt-oss-20b'],
    minute: 8000,      // its free plan takes 8,000 tokens a minute, question and answer together
  },
  openrouter: { name: 'OpenRouter', url: 'https://openrouter.ai/api/v1/chat/completions', models: '', model: 'openrouter/free', keyPage: 'https://openrouter.ai/settings/keys', more: [] },
};
const NOT_CHAT = /(image|tts|audio|live|embed|vision|guard|whisper|orpheus|native|robotics|computer|nano|veo|imagen|lyria|transcri|safeguard)/i;

function pause(ms, signal) {
  return new Promise(done => {
    const t = setTimeout(done, ms);
    if (signal) signal.addEventListener('abort', () => { clearTimeout(t); done(); }, { once: true });
  });
}

function setup({ fetch: xfetch, sleep = pause }) {
  const good = {};        // the model that answered last, per service
  async function post(url, key, body, id, waitMs, signal) {
    const headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key };
    if (id === 'openrouter') headers['X-Title'] = 'Praisenter';
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), waitMs || 90000);
    const stop = () => ctrl.abort();
    if (signal) { if (signal.aborted) stop(); signal.addEventListener('abort', stop, { once: true }); }
    try {
      const r = await xfetch(url, { method: body ? 'POST' : 'GET', headers, body: body ? JSON.stringify(body) : undefined, signal: ctrl.signal });
      const txt = await r.text(); let j = null; try { j = JSON.parse(txt); } catch {}
      if (Array.isArray(j)) j = j[0];
      // some services answer "200 OK" with an error inside
      const inner = j && j.error;
      if (!r.ok || (inner && !j.choices)) {
        const err = new Error((inner && (inner.message || (typeof inner === 'string' ? inner : ''))) || txt.slice(0, 200) || ('HTTP ' + r.status));
        err.status = r.ok ? Number(inner.code) || 500 : r.status; err.raw = txt.slice(0, 4000); throw err;
      }
      return j;
    } finally { clearTimeout(t); if (signal) signal.removeEventListener('abort', stop); }
  }
  // What an error means: 'key' = this service will not work, 'model' = this model will not work today, 'busy' = worth another try, 'net' = no internet
  function kind(err) {
    const m = `${err.message || ''} ${err.raw || ''}`;
    if (err.kind) return err.kind;
    if (err.name === 'AbortError' || err.name === 'TimeoutError') return 'busy';
    if (err.status === 401 || err.status === 403 || (err.status === 400 && /api.?key/i.test(err.message || ''))) return 'key';
    if (err.status === 429) return /per.?day|\blimit: ?0\b|insufficient|\bTPD\b|\bRPD\b/i.test(m) ? 'model' : 'busy';
    if (err.status === 408 || err.status >= 500) return 'busy';
    if (!err.status) return 'net';
    return 'model';       // 400, 404, 413…
  }
  function friendly(err) {
    if (err.kind) return err.message;
    if (err.name === 'AbortError') return 'no answer in time. Check the internet connection.';
    if (kind(err) === 'key') return 'the key was not accepted. Copy it again from the website and paste it in Settings → Chatbot.';
    if (err.status === 429) return kind(err) === 'model' ? 'today’s free limit is used up. It works again tomorrow.' : 'too many questions in one minute. Wait a minute and try again.';
    if (err.status >= 500 || err.status === 408) return 'too many people are using this free AI right now.';
    if (err.status === 404) return 'the AI model name was not found. Clear the “Model” box in Settings → Chatbot to use the default.';
    if (err.status === 413) return 'this is too long for its free plan.';
    if (!err.status) return 'could not reach the internet (' + (err.message || err) + ').';
    return String(err.message || err).slice(0, 300);
  }
  const fail = (k, msg) => Object.assign(new Error(msg), { kind: k });
  // one question to one model
  async function ask(id, key, model, messages, opts = {}, signal) {
    const pr = PROVIDERS[id];
    let extra = {};
    if (opts.maxTokens) extra.max_tokens = opts.maxTokens;
    if (opts.json) extra.response_format = { type: 'json_object' };
    if (opts.json && id !== 'openrouter') extra.reasoning_effort = 'low';   // faster, and leaves room for the slides
    if (pr.minute && opts.maxTokens) {
      const room = pr.minute - 300 - Math.ceil(messages.reduce((a, m) => a + String(m.content).length, 0) / 3.6);
      if (room < 2500) throw fail('model', 'this sermon is too long for its free plan.');
      extra.max_tokens = Math.min(opts.maxTokens, room);
    }
    const body = () => ({ model, messages, temperature: 0.4, ...extra });
    let j;
    try { j = await post(pr.url, key, body(), id, opts.waitMs, signal); } catch (err) {
      // some models refuse "JSON mode" or a big answer size: ask again plainly
      if (err.status !== 400 || !Object.keys(extra).length || kind(err) === 'key') throw err;
      extra = pr.minute && extra.max_tokens ? { max_tokens: extra.max_tokens } : {};
      j = await post(pr.url, key, body(), id, opts.waitMs, signal);
    }
    const ch = (j && j.choices && j.choices[0]) || {};
    const c = String((ch.message && ch.message.content) || '').replace(/<think>[\s\S]*?<\/think>/g, '').trim();
    if (!c) throw ch.finish_reason === 'length' ? fail('model', 'the AI ran out of room before writing its answer.') : fail('busy', 'the AI sent an empty answer.');
    if (ch.finish_reason === 'length' && opts.json) { const e = fail('model', 'the answer was cut off because it was too long.'); e.partial = c; throw e; }
    return c;
  }
  // models of a service in the order to try them: the user's own choice, the one that worked last, the default, then the other free ones
  function modelsOf(id, own) { const pr = PROVIDERS[id]; return [...new Set([own, good[id], pr.model, ...pr.more].filter(Boolean))]; }
  // names change over time: what the service offers today
  async function listed(id, key, signal) {
    const pr = PROVIDERS[id]; if (!pr.models) return [];
    const j = await post(pr.models, key, null, id, 15000, signal);
    const ids = ((j && j.data) || []).map(m => String(m.id || '').replace(/^models\//, '')).filter(x => !NOT_CHAT.test(x));
    return ids.filter(x => (id === 'gemini' ? /flash/ : /gpt-oss|llama.*70b|qwen/).test(x)).sort().reverse();
  }

  // services: [{ id, key, model }]. Returns { text, provider, model } or { error, busy, tried }.
  // onStatus({ provider, wait, tried }) tells the person what is happening.
  async function chat(services, messages, opts = {}, onStatus = () => {}, signal) {
    const t0 = Date.now(), long = !!opts.json;
    const waits = long ? [8000, 15000, 30000, 45000] : [2000, 5000];
    const limit = long ? 4 * 60000 : 60000;
    const dead = new Set(), last = {}, list = {};
    let partial = null, tried = 0, looked = false;
    services.forEach(s => { list[s.id] = modelsOf(s.id, s.model); });
    const late = () => Date.now() - t0 > limit;
    for (let round = 0; ; round++) {
      for (const s of services) {
        const name = PROVIDERS[s.id].name;
        for (const model of [...list[s.id]]) {
          const tag = s.id + '/' + model;
          if (dead.has(s.id) || dead.has(tag)) continue;
          if (signal && signal.aborted) return { error: 'stopped', stopped: true };
          if (late()) break;
          onStatus({ provider: name, tried, wait: 0 });
          try {
            const left = Math.max(20000, limit + 30000 - (Date.now() - t0));
            const text = await ask(s.id, s.key, model, messages, { ...opts, waitMs: Math.min(opts.waitMs || 90000, left) }, signal);
            good[s.id] = model;
            return { text, provider: name, model };
          } catch (err) {
            if (signal && signal.aborted) return { error: 'stopped', stopped: true };
            tried++;
            if (err.partial && (!partial || err.partial.length > partial.text.length)) partial = { text: err.partial, provider: name, model };
            const k = kind(err);
            // the first real reason is worth telling: "busy" says more than "that model name is gone"
            if (!last[s.id] || k !== 'model' || kind(last[s.id]) === 'model') last[s.id] = err;
            if (k === 'key') dead.add(s.id);
            else if (k === 'model') dead.add(tag);
            else if (k === 'net') break;
          }
        }
      }
      const offline = services.every(s => dead.has(s.id) || (last[s.id] && kind(last[s.id]) === 'net'));
      if (partial || late()) break;
      if (!looked && !offline) {        // once: ask the services which models they have today
        looked = true; let more = false;
        for (const s of services) {
          if (dead.has(s.id)) continue;
          try { for (const m of await listed(s.id, s.key, signal)) if (!list[s.id].includes(m)) { list[s.id].push(m); more = true; } } catch {}
        }
        if (more) { round--; continue; }
      }
      const alive = services.some(s => !dead.has(s.id) && list[s.id].some(m => !dead.has(s.id + '/' + m)));
      if (!alive || (offline && round > 0) || round >= waits.length) break;
      onStatus({ provider: '', tried, wait: Math.round(waits[round] / 1000) });
      await sleep(waits[round], signal);
    }
    if (partial) return partial;      // an answer that was cut off still has good slides at the start
    const busy = services.some(s => last[s.id] && kind(last[s.id]) === 'busy');
    return { error: services.filter(s => last[s.id]).map(s => `${PROVIDERS[s.id].name}: ${friendly(last[s.id])}`).join('\n') || 'no answer', busy, tried };
  }
  return { chat, kind, friendly, modelsOf };
}
module.exports = { PROVIDERS, setup };
