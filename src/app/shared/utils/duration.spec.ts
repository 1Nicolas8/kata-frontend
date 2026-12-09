import { formatDuration } from './duration';

describe('formatDuration', () => {
  it.each([
    [0, '0 s'],
    [45, '45 s'],
    [60, '1 min'],
    [1230, '20 min 30 s'],
    [3600, '1 h'],
    [3725, '1 h 2 min 5 s'],
  ])('%i segundos se muestra como «%s»', (segundos, esperado) => {
    expect(formatDuration(segundos)).toBe(esperado);
  });
});
