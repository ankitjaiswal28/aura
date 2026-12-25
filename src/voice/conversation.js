/**
 * Chat state built from the backend's /voice messages. Not saved anywhere.
 */
export const ERROR_TEXT = {
  bad_audio: 'I could not hear that clearly. Please say it again.',
  no_speech: 'I did not hear anything. Please say it again.',
  llm_failed: 'I could not make a reply. Please try again in a moment.',
  tts_failed: 'I could not speak the reply. It is written above.',
  reply_cut_off: 'The reply was cut off.',
  reply_refused: 'AURA cannot answer this.',
  connection: 'No answer from the backend. Please try again in a moment.',
  mic_denied: 'Microphone permission is needed. Turn it on for AURA in Settings.',
  mic_failed: 'The microphone could not start. Please try again.',
};

export const initialChat = { messages: [], waiting: false, replyId: null, nextId: 1 };

function add(state, role, text) {
  return {
    ...state,
    messages: [...state.messages, { id: state.nextId, role, text }],
    nextId: state.nextId + 1,
  };
}

const endTurn = state => ({ ...state, waiting: false, replyId: null });

export function chatReducer(state, action) {
  switch (action.type) {
    case 'sent':
      return { ...state, waiting: true, replyId: null };
    case 'transcript':
      return add(state, 'user', action.text);
    case 'reply_delta': {
      if (state.replyId === null) {
        return { ...add(state, 'aura', action.text), replyId: state.nextId };
      }
      return {
        ...state,
        messages: state.messages.map(message =>
          message.id === state.replyId
            ? { ...message, text: message.text + action.text }
            : message,
        ),
      };
    }
    case 'done':
      return endTurn(state);
    case 'error': {
      const next = add(state, 'error', ERROR_TEXT[action.code] ?? ERROR_TEXT.connection);
      // Only the spoken voice failed: the reply text is still on its way.
      return action.code === 'tts_failed' ? next : endTurn(next);
    }
    default:
      return state;
  }
}
