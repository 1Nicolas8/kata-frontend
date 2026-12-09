import { formatDate } from './date';

describe('formatDate', () => {
  it('muestra día, mes, año, hora y minutos', () => {
    expect(formatDate('2030-01-01T10:20:30.000Z')).toMatch(/^\d{2}\/\d{2}\/\d{4},? \d{2}:\d{2}$/);
  });

  it('una fecha ausente se muestra vacía', () => {
    expect(formatDate(null)).toBe('');
  });
});
