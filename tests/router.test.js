import { test, expect } from 'vitest';
import { parseRoute } from '../src/area/router.js';
test('rotte', () => {
  expect(parseRoute('')).toEqual({ name: 'board' });
  expect(parseRoute('#/post/abc')).toEqual({ name: 'post', id: 'abc' });
  expect(parseRoute('#/clienti')).toEqual({ name: 'clients' });
  expect(parseRoute('#/nuovo')).toEqual({ name: 'new' });
  expect(parseRoute('#/boh')).toEqual({ name: 'board' });
});
