import { clockLabel, dateLabel, greetingFor } from '../src/home/greeting';

const at = (hour, minute = 0) => new Date(2026, 11, 25, hour, minute);

test('greets by the time of day', () => {
  expect(greetingFor(at(5))).toBe('Good morning');
  expect(greetingFor(at(11, 59))).toBe('Good morning');
  expect(greetingFor(at(12))).toBe('Good afternoon');
  expect(greetingFor(at(17))).toBe('Good evening');
  expect(greetingFor(at(2))).toBe('Good evening');
});

test('writes the time on a 12 hour clock', () => {
  expect(clockLabel(at(0, 5))).toBe('12:05 AM');
  expect(clockLabel(at(12, 0))).toBe('12:00 PM');
  expect(clockLabel(at(14, 45))).toBe('2:45 PM');
});

test('writes a short date', () => {
  expect(dateLabel(at(9))).toBe('Fri 25 Dec');
});
