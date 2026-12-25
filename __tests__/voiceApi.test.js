/* global btoa */
import { openVoice } from '../src/services/api';

let sockets;
class FakeSocket {
  constructor(url) {
    this.url = url;
    this.readyState = 0;
    this.sent = [];
    sockets.push(this);
  }
  send(data) {
    this.sent.push(data);
  }
  close() {
    this.readyState = 3;
    this.onclose?.({});
  }
  open() {
    this.readyState = 1;
    this.onopen?.();
  }
}

let events, clips, closed;
const open = () =>
  openVoice({
    onEvent: e => events.push(e),
    onAudio: a => clips.push(a),
    onClose: () => closed++,
  });

beforeEach(() => {
  sockets = [];
  events = [];
  clips = [];
  closed = 0;
  global.WebSocket = FakeSocket;
});

test('connects to /voice and sends the recording once the socket opens', () => {
  const voice = open();
  voice.send(btoa('abc'));
  const socket = sockets[0];
  expect(socket.url).toBe('ws://10.0.2.2:11023/voice');
  expect(socket.sent).toHaveLength(0);
  socket.open();
  expect(Array.from(new Uint8Array(socket.sent[0]))).toEqual([97, 98, 99]);
});

test('passes on messages, and sound as base64', () => {
  open();
  sockets[0].onmessage({ data: '{"type":"done"}' });
  sockets[0].onmessage({ data: new Uint8Array([82, 73, 70, 70]).buffer });
  expect(events).toEqual([{ type: 'done' }]);
  expect(clips).toEqual([btoa('RIFF')]);
});

test('reports a dropped connection, but not one the app closed', () => {
  open();
  sockets[0].close();
  expect(closed).toBe(1);
  const voice = open();
  voice.close();
  expect(closed).toBe(1);
  expect(voice.isOpen()).toBe(false);
});
