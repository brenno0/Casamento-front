import { describe, expect, it } from 'vitest';
import { criaturaDe, olhos } from './criaturas';

const GRAFITE = ['Cat', 'Ghost', 'Cloud']; // ds/creatures.py character_for, mesmos nomes

describe('criaturaDe', () => {
  it('escolhe a mesma criatura que o Grafite para o mesmo nome', () => {
    expect([criaturaDe('Ana Lima'), criaturaDe('Bruno Costa'), criaturaDe('Carla Dias')]).toEqual(GRAFITE);
  });

  it('dá sempre a mesma criatura para o mesmo nome', () => {
    expect(criaturaDe('Noiva')).toBe(criaturaDe('Noiva'));
  });
});

describe('olhos', () => {
  it('fecha os olhos sorrindo e cora quando está feliz', () => {
    expect(olhos('Ghost', 'happy').map((o) => o.tinta)).toEqual(['traco', 'rubor', 'traco', 'rubor']);
  });
});
