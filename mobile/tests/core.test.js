import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCommand, formatRemaining } from '../src/core.js';

test('recognizes local task and note commands', () => {
  assert.deepEqual(parseCommand('Add task: buy milk'), { kind: 'task', text: 'buy milk' });
  assert.deepEqual(parseCommand('Remember the meeting'), { kind: 'note', text: 'the meeting' });
  assert.equal(parseCommand('Explain photosynthesis'), null);
});
test('validates timer units and bounds', () => {
  assert.deepEqual(parseCommand('Set a timer for 5 minutes'), { kind: 'timer', seconds: 300 });
  assert.deepEqual(parseCommand('timer 2 hours'), { kind: 'timer', seconds: 7200 });
  assert.equal(parseCommand('timer 0 seconds'), null);
  assert.equal(parseCommand('timer 25 hours'), null);
});
test('time and date work without a model', () => {
  assert.deepEqual(parseCommand('What time is it?'), { kind: 'time' });
  assert.deepEqual(parseCommand('What day is it?'), { kind: 'date' });
  assert.equal(formatRemaining(61000, 1000), '00:01:00');
  assert.equal(formatRemaining(0, 1000), '00:00:00');
});
