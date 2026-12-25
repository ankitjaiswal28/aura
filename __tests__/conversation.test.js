import { initialChat, chatReducer } from '../src/voice/conversation';

const run = (...actions) => actions.reduce(chatReducer, initialChat);
const texts = state => state.messages.map(m => `${m.role}:${m.text}`);

test('a full turn adds the question and grows one reply', () => {
  const state = run(
    { type: 'sent' },
    { type: 'status', stage: 'transcribing' },
    { type: 'transcript', text: 'आज क्या है?' },
    { type: 'reply_delta', text: 'आज ' },
    { type: 'reply_delta', text: 'Friday है।' },
    { type: 'done' },
  );
  expect(texts(state)).toEqual(['user:आज क्या है?', 'aura:आज Friday है।']);
  expect(state.waiting).toBe(false);
});

test('a turn is waiting from sending until done', () => {
  expect(run({ type: 'sent' }).waiting).toBe(true);
});

test.each(['bad_audio', 'no_speech', 'llm_failed', 'reply_cut_off', 'reply_refused', 'connection'])(
  '%s ends the turn with an error message',
  code => {
    const state = run({ type: 'sent' }, { type: 'error', code });
    expect(state.waiting).toBe(false);
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0].role).toBe('error');
    expect(state.messages[0].text.length).toBeGreaterThan(5);
  },
);

test('a voice failure is shown but the reply keeps coming in one message', () => {
  const state = run(
    { type: 'sent' },
    { type: 'reply_delta', text: 'एक ' },
    { type: 'error', code: 'tts_failed' },
    { type: 'reply_delta', text: 'दो' },
  );
  expect(state.waiting).toBe(true);
  expect(state.messages.map(m => m.role)).toEqual(['aura', 'error']);
  expect(state.messages[0].text).toBe('एक दो');
});

test('the next reply starts a new message, and ids stay unique', () => {
  const state = run(
    { type: 'reply_delta', text: 'a' },
    { type: 'done' },
    { type: 'sent' },
    { type: 'reply_delta', text: 'b' },
  );
  expect(texts(state)).toEqual(['aura:a', 'aura:b']);
  expect(new Set(state.messages.map(m => m.id)).size).toBe(2);
});
