/**
 * Push-to-talk: record while the button is held, send, show and speak the answer.
 */
import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { AppState, PermissionsAndroid } from 'react-native';

import AuraAudio from '../native/NativeAuraAudio';
import { openVoice } from '../services/api';
import { chatReducer, initialChat } from './conversation';

const SHORTEST_MS = 500;
const LONGEST_MS = 55000; // The backend takes at most 60 seconds.
const SILENCE_MS = 60000;
const LEVEL_COUNT = 12;
const HOLD_HINT = 'Hold the button and speak.';

export default function useVoiceChat() {
  const [chat, dispatch] = useReducer(chatReducer, initialChat);
  const [recording, setRecording] = useState(false);
  const [levels, setLevels] = useState([]);
  const [speaking, setSpeaking] = useState(false);
  const [hint, setHint] = useState('');
  const voice = useRef(null);
  const press = useRef(null);
  const waiting = useRef(false);
  const silence = useRef(null);
  const playing = useRef(0);
  const background = useRef(false);

  const endTurn = useCallback(() => {
    waiting.current = false;
    clearTimeout(silence.current);
  }, []);

  const fail = useCallback(
    code => {
      endTurn();
      dispatch({ type: 'error', code });
    },
    [endTurn],
  );

  const awaitBackend = useCallback(() => {
    clearTimeout(silence.current);
    silence.current = setTimeout(() => {
      voice.current?.close();
      voice.current = null;
      fail('connection');
    }, SILENCE_MS);
  }, [fail]);

  const connect = useCallback(() => {
    if (voice.current?.isOpen()) return voice.current;
    let mine = null;
    const current = () => voice.current === mine;
    mine = openVoice({
      onEvent: event => {
        if (!current()) return;
        if (waiting.current) awaitBackend();
        dispatch(event);
        if (event.type === 'done' || (event.type === 'error' && event.code !== 'tts_failed')) {
          endTurn();
        }
      },
      onAudio: sound => {
        if (!current()) return;
        if (waiting.current) awaitBackend();
        // The answer stays in the chat; AURA does not talk from the background.
        if (background.current) return;
        playing.current += 1;
        setSpeaking(true);
        AuraAudio.play(sound)
          .catch(() => {})
          .finally(() => {
            playing.current -= 1;
            if (playing.current === 0) setSpeaking(false);
          });
      },
      onClose: () => {
        if (!current()) return;
        voice.current = null;
        if (waiting.current) fail('connection');
      },
    });
    voice.current = mine;
    return mine;
  }, [awaitBackend, endTurn, fail]);

  const pressIn = useCallback(() => {
    if (press.current || waiting.current) return;
    const current = { since: 0, released: false };
    press.current = current;
    setHint('');
    current.ready = (async () => {
      const permission = PermissionsAndroid.PERMISSIONS.RECORD_AUDIO;
      if (!(await PermissionsAndroid.check(permission))) {
        const answer = await PermissionsAndroid.request(permission);
        if (answer === PermissionsAndroid.RESULTS.GRANTED) {
          setHint(`Microphone is on. ${HOLD_HINT}`);
        } else {
          dispatch({ type: 'error', code: 'mic_denied' });
        }
        return false;
      }
      if (current.released) {
        setHint(HOLD_HINT);
        return false;
      }
      AuraAudio.stopPlayback();
      await AuraAudio.start();
      // The app may have left while the microphone was starting.
      if (current.dropped) {
        AuraAudio.cancel();
        return false;
      }
      current.since = Date.now();
      setLevels([]);
      setRecording(true);
      return true;
    })().catch(() => {
      dispatch({ type: 'error', code: 'mic_failed' });
      return false;
    });
  }, []);

  const pressOut = useCallback(async () => {
    const current = press.current;
    if (!current || current.released) return;
    current.released = true;
    try {
      if (!(await current.ready) || current.dropped) return;
      setRecording(false);
      if (Date.now() - current.since < SHORTEST_MS) {
        AuraAudio.cancel();
        setHint(HOLD_HINT);
        return;
      }
      const sound = await AuraAudio.stop();
      waiting.current = true;
      dispatch({ type: 'sent' });
      awaitBackend();
      connect().send(sound);
    } catch {
      fail('mic_failed');
    } finally {
      if (press.current === current) press.current = null;
    }
  }, [awaitBackend, connect, fail]);

  useEffect(() => {
    if (!recording) return undefined;
    const meter = setInterval(() => {
      AuraAudio.getLevel()
        .then(level => setLevels(old => [...old, level].slice(-LEVEL_COUNT)))
        .catch(() => {});
    }, 100);
    const limit = setTimeout(pressOut, LONGEST_MS);
    return () => {
      clearInterval(meter);
      clearTimeout(limit);
    };
  }, [recording, pressOut]);

  useEffect(() => {
    const drop = () => {
      if (press.current) {
        press.current.released = true;
        press.current.dropped = true;
        press.current = null;
        AuraAudio.cancel();
        setRecording(false);
      }
      AuraAudio.stopPlayback();
    };
    const appState = AppState.addEventListener('change', state => {
      background.current = state === 'background';
      if (background.current) drop();
    });
    return () => {
      appState.remove();
      drop();
      clearTimeout(silence.current);
      voice.current?.close();
      voice.current = null;
    };
  }, []);

  return {
    messages: chat.messages,
    waiting: chat.waiting,
    pending: chat.waiting && chat.replyId === null,
    recording,
    levels,
    speaking,
    hint,
    pressIn,
    pressOut,
  };
}
