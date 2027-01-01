export function parseCommand(input) {
  const text = input.trim();
  let match = text.match(/^(?:add (?:a )?task|remind me to|task)\s*[:,-]?\s+(.+)$/i);
  if (match) return { kind: 'task', text: match[1].trim() };
  match = text.match(/^(?:save (?:a )?note|note|remember)\s*[:,-]?\s+(.+)$/i);
  if (match) return { kind: 'note', text: match[1].trim() };
  match = text.match(/^(?:set (?:a )?timer (?:for )?|timer (?:for )?)(\d+)\s*(seconds?|secs?|minutes?|mins?|hours?|hrs?)\s*[.!]?$/i);
  if (match) {
    const unit = /^h/i.test(match[2]) ? 3600 : /^m/i.test(match[2]) ? 60 : 1;
    const seconds = Number(match[1]) * unit;
    return seconds > 0 && seconds <= 86400 ? { kind: 'timer', seconds } : null;
  }
  if (/^(?:what time is it|what is the time|time)[?.!]*$/i.test(text)) return { kind: 'time' };
  if (/^(?:what is (?:today's )?date|what day is it|date)[?.!]*$/i.test(text)) return { kind: 'date' };
  return null;
}

export function formatRemaining(end, now = Date.now()) {
  const s = Math.max(0, Math.ceil((end - now) / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map(n => String(n).padStart(2, '0')).join(':');
}
