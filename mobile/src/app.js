import { CreateWebWorkerMLCEngine } from '@mlc-ai/web-llm';
import { Capacitor, registerPlugin } from '@capacitor/core';
import { parseCommand, formatRemaining } from './core.js';

const $ = id => document.getElementById(id);
const native = Capacitor.getPlatform() === 'android';
const phoneSpeech = native ? registerPlugin('FridaySpeech') : null;
const prefix = 'friday-mobile-v1:';
function read(key, fallback) {
  try { return JSON.parse(localStorage.getItem(prefix + key)) ?? fallback; }
  catch { return fallback; }
}
function save(key, value) {
  try { localStorage.setItem(prefix + key, JSON.stringify(value)); }
  catch { $('statusText').textContent = 'Storage full'; }
}
const state = {
  chat: read('chat', []), tasks: read('tasks', []), notes: read('notes', []),
  timers: read('timers', []), model: read('model', 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC'),
  speak: read('speak', false)
};
let engine = null, worker = null, loading = false, busy = false, recognition = null;
let wakeEnabled = false, wakeActive = false, wakeTimer = null, speaking = false;
const persist = () => Object.entries(state).forEach(([k, v]) => save(k, v));
function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function status(text, ready = false) {
  $('statusText').textContent = text;
  $('modelStatus').classList.toggle('ready', ready);
}
function show(view) {
  for (const name of ['chat', 'tasks', 'notes', 'settings']) $(name + 'View').hidden = name !== view;
  for (const b of document.querySelectorAll('[data-view]')) {
    if (b.dataset.view === view) b.setAttribute('aria-current', 'page');
    else b.removeAttribute('aria-current');
  }
  $('composer').hidden = view !== 'chat';
}
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => show(b.dataset.view));
$('modelStatus').onclick = () => show('settings');
function bubble(role, text) {
  const b = element('div', null, 'bubble ' + role);
  b.append(element('small', role === 'user' ? 'YOU' : 'FRIDAY'), element('div', text));
  return b;
}
function drawChat() {
  $('welcome').hidden = state.chat.length > 0;
  $('messages').replaceChildren(...state.chat.map(m => bubble(m.role, m.content)));
}
function say(text) {
  if (!state.speak) return;
  if (phoneSpeech) { phoneSpeech.speak({ text }).catch(() => {}); return; }
  if (!('speechSynthesis' in window)) return;
  const voice = speechSynthesis.getVoices().find(v => v.localService && /^en/i.test(v.lang));
  if (!voice) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  speaking = true;
  if (recognition) recognition.stop();
  utterance.onend = utterance.onerror = () => { speaking = false; resumeWake(); };
  speechSynthesis.speak(utterance);
}
function reply(text) {
  state.chat.push({ role: 'assistant', content: text });
  state.chat = state.chat.slice(-60);
  persist(); drawChat(); say(text);
  $('messages').lastElementChild?.scrollIntoView({ block: 'nearest' });
}
function addTask(text) { state.tasks.push({ id: crypto.randomUUID(), text, done: false }); persist(); drawLists(); }
function addNote(text) { state.notes.unshift({ id: crypto.randomUUID(), text, at: Date.now() }); persist(); drawLists(); }
function drawLists() {
  $('taskList').replaceChildren(...state.tasks.map(t => {
    const li = element('li', null, t.done ? 'done' : '');
    const label = element('span', t.text), button = element('button', t.done ? 'Undo' : 'Done');
    button.onclick = () => { t.done = !t.done; persist(); drawLists(); };
    li.append(label, button); return li;
  }));
  $('noteList').replaceChildren(...state.notes.map(n => {
    const li = element('li'), label = element('span', n.text), button = element('button', 'Delete');
    button.onclick = () => { if (confirm('Delete this note?')) { state.notes = state.notes.filter(x => x.id !== n.id); persist(); drawLists(); } };
    li.append(label, button); return li;
  }));
  drawTimers();
}
function drawTimers() {
  $('timerList').replaceChildren(...state.timers.map(t => {
    const row = element('div', null, 'timer'), stop = element('button', 'Cancel');
    row.append(element('span', formatRemaining(t.end)), stop);
    stop.onclick = () => { state.timers = state.timers.filter(x => x.id !== t.id); persist(); drawTimers(); };
    return row;
  }));
  if (!state.timers.length) $('timerList').append(element('p', 'No active timers.', 'muted'));
}
function tick() {
  const expired = state.timers.filter(t => t.end <= Date.now());
  if (expired.length) {
    state.timers = state.timers.filter(t => t.end > Date.now()); persist();
    reply('Your timer is finished.');
    if (navigator.vibrate) navigator.vibrate([180, 100, 180]);
  }
  if (!$('tasksView').hidden) drawTimers();
}
function execute(command) {
  switch (command.kind) {
    case 'task': addTask(command.text); return 'Task added.';
    case 'note': addNote(command.text); return 'Note saved.';
    case 'timer':
      state.timers.push({ id: crypto.randomUUID(), end: Date.now() + command.seconds * 1000 });
      persist(); drawTimers(); return 'Timer started. Keep FRIDAY open for the alert.';
    case 'time': return 'It is ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) + '.';
    case 'date': return 'Today is ' + new Date().toLocaleDateString([], { dateStyle: 'full' }) + '.';
    default: return null;
  }
}
async function send(text) {
  text = text.trim();
  if (!text || busy || loading) return;
  state.chat.push({ role: 'user', content: text }); state.chat = state.chat.slice(-60);
  persist(); drawChat(); $('prompt').value = '';
  const cmd = parseCommand(text);
  if (cmd) { reply(execute(cmd)); return; }
  if (!engine) { reply('Open Settings and load a local Qwen model to answer general questions. Time, tasks, notes and timers work without a model.'); return; }
  busy = true; $('send').disabled = true; status('Thinking', true);
  const pending = bubble('assistant', ''); $('messages').append(pending);
  try {
    const messages = [{ role: 'system', content: 'You are FRIDAY, a concise, helpful personal assistant. Answer in the language the user uses.' },
      ...state.chat.slice(-12).map(({ role, content }) => ({ role, content }))];
    const stream = await engine.chat.completions.create({ messages, stream: true, max_tokens: 256, temperature: .7 });
    let result = '';
    for await (const chunk of stream) {
      result += chunk.choices[0]?.delta?.content ?? '';
      pending.lastElementChild.textContent = result;
    }
    pending.remove(); reply(result.trim() || 'The model returned an empty answer.');
  } catch (e) { pending.remove(); reply('Local model could not answer. Check available memory and reload it in Settings. ' + String(e.message ?? e)); }
  finally { busy = false; $('send').disabled = false; status('Qwen ready', true); resumeWake(); }
}
$('composer').onsubmit = e => { e.preventDefault(); send($('prompt').value); };
document.querySelectorAll('[data-prompt]').forEach(b => b.onclick = () => {
  const p = b.dataset.prompt;
  if (p.endsWith(': ')) { $('prompt').value = p; $('prompt').focus(); }
  else send(p);
});
$('taskForm').onsubmit = e => { e.preventDefault(); const t = $('taskInput').value.trim(); if (t) addTask(t); $('taskInput').value = ''; };
$('noteForm').onsubmit = e => { e.preventDefault(); const t = $('noteInput').value.trim(); if (t) addNote(t); $('noteInput').value = ''; };
$('modelSelect').value = state.model;
if (!$('modelSelect').value) { state.model = $('modelSelect').options[0].value; $('modelSelect').value = state.model; }
$('modelSelect').onchange = async () => {
  if (busy || loading) { $('modelSelect').value = state.model; return; }
  await unload(); state.model = $('modelSelect').value; persist();
};
async function unload() {
  if (engine) { try { await engine.unload(); } catch {} }
  engine = null; worker?.terminate(); worker = null; status('Local AI');
}
$('loadModel').onclick = async () => {
  if (loading || busy) return;
  if (!navigator.gpu) { $('modelDetail').textContent = 'WebGPU is unavailable in this browser. Use a compatible browser over HTTPS.'; return; }
  loading = true; $('loadModel').disabled = true; $('unloadModel').disabled = true;
  await unload(); $('progress').hidden = false; status('Loading');
  try {
    worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    engine = await CreateWebWorkerMLCEngine(worker, state.model, { initProgressCallback: p => {
      $('progress').value = Math.max(0, Math.min(1, p.progress ?? 0));
      $('modelDetail').textContent = p.text ?? 'Loading model…';
    } });
    status('Qwen ready', true); $('modelDetail').textContent = 'Model loaded on this device.';
  } catch (e) {
    await unload(); $('modelDetail').textContent = 'Model loading failed. ' + String(e.message ?? e);
  } finally { loading = false; $('loadModel').disabled = false; $('unloadModel').disabled = false; $('progress').hidden = true; }
};
$('unloadModel').onclick = async () => { if (!busy && !loading) { await unload(); $('modelDetail').textContent = 'Model unloaded.'; } };
$('speakToggle').checked = state.speak;
$('speakToggle').onchange = () => { state.speak = $('speakToggle').checked; persist(); if (!state.speak) window.speechSynthesis?.cancel(); };
$('clearChat').onclick = () => {
  if (!busy && confirm('Clear this device’s chat history?')) { state.chat = []; persist(); drawChat(); }
};

// Only enable recognition when the browser explicitly supports on-device processing.
const SpeechRecognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
async function voiceAvailable() {
  if (!SpeechRecognition || !('processLocally' in SpeechRecognition.prototype) || !SpeechRecognition.available) return false;
  try { return await SpeechRecognition.available({ langs: ['en-US'], processLocally: true }) === 'available'; }
  catch { return false; }
}
$('voiceSetup').onclick = async () => {
  if (phoneSpeech) {
    try {
      const result = await phoneSpeech.available();
      $('voiceDetail').textContent = result.available ? 'Android on-device speech is available.' : 'Android on-device speech is unavailable.';
    } catch { $('voiceDetail').textContent = 'Android speech is unavailable.'; }
    return;
  }
  $('voiceDetail').textContent = await voiceAvailable()
    ? 'On-device English recognition is ready.'
    : 'On-device English recognition is unavailable. Try a browser with local speech support and its English language pack.';
};
function resumeWake() {
  if (wakeEnabled && !document.hidden && !recognition && !busy && !loading && !speaking)
    setTimeout(() => { if (wakeEnabled && !document.hidden && !recognition && !busy && !speaking) startSpeech(true); }, 500);
}
function stopWake() {
  wakeEnabled = false; wakeActive = false; clearTimeout(wakeTimer);
  $('wakeToggle').checked = false;
}
function startSpeech(wake) {
  if (recognition) return;
  const r = recognition = new SpeechRecognition();
  r.processLocally = true; r.lang = 'en-US'; r.continuous = wake; r.interimResults = false;
  r.onresult = e => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      if (!e.results[i].isFinal) continue;
      let text = e.results[i][0].transcript.trim();
      if (wake && !wakeActive) {
        const match = /\bhey[\s,]+friday\b/i.exec(text);
        if (!match) continue;
        text = text.slice(match.index + match[0].length).replace(/^[\s,.!?]+/, '');
        wakeActive = true; status('Listening');
        clearTimeout(wakeTimer);
        wakeTimer = setTimeout(() => { wakeActive = false; status('Wake listening', true); }, 15000);
      }
      if (text && (!wake || wakeActive)) {
        wakeActive = false; clearTimeout(wakeTimer); r.stop(); send(text); break;
      }
    }
  };
  r.onerror = e => {
    if (e.error !== 'no-speech' && e.error !== 'aborted') stopWake();
    status('Speech: ' + e.error);
  };
  r.onend = () => {
    if (recognition === r) recognition = null;
    $('mic').classList.remove('listening');
    status(wakeEnabled ? 'Wake listening' : engine ? 'Qwen ready' : 'Local AI', !!engine);
    resumeWake();
  };
  try { r.start(); $('mic').classList.add('listening'); status(wake ? 'Wake listening' : 'Listening', wake); }
  catch { recognition = null; stopWake(); status('Microphone unavailable'); }
}
$('mic').onclick = async () => {
  if (phoneSpeech) {
    if ($('mic').classList.contains('listening')) return;
    $('mic').classList.add('listening'); status('Listening');
    try { const result = await phoneSpeech.listen(); if (result.text) await send(result.text); }
    catch (e) { $('voiceDetail').textContent = String(e.message ?? e); show('settings'); }
    finally { $('mic').classList.remove('listening'); status(engine ? 'Qwen ready' : 'Local AI', !!engine); }
    return;
  }
  if (recognition) { stopWake(); recognition.stop(); return; }
  if (!await voiceAvailable()) { show('settings'); $('voiceDetail').textContent = 'Local speech recognition is unavailable in this browser.'; return; }
  startSpeech(false);
};
$('wakeToggle').onchange = async () => {
  if (!$('wakeToggle').checked) { stopWake(); recognition?.stop(); return; }
  if (!await voiceAvailable()) {
    stopWake(); $('voiceDetail').textContent = 'On-device speech recognition is unavailable.'; return;
  }
  wakeEnabled = true; $('voiceDetail').textContent = 'Foreground wake listening enabled.';
  startSpeech(true);
};
if (native) {
  $('wakeToggle').closest('label').hidden = true;
  $('wakeToggle').closest('label').nextElementSibling.hidden = true;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) recognition?.stop();
  else resumeWake();
});
drawChat(); drawLists(); show('chat'); tick(); setInterval(tick, 1000);
if (!native && 'serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
