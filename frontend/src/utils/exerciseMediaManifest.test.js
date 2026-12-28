import fs from 'fs';
import path from 'path';
import media from '../exerciseMediaManifest.json';
import { applyCatalogMedia } from './catalogMedia';
import { catalogAdditions } from './catalogAdditions';

test('associa as mídias solicitadas aos exercícios', () => {
  expect(media.builtin_leg_press_calf.media).toBe('/exercises/exercisesdb/calf-press.mp4');
  expect(media.builtin_simultaneous_curl.media).toBe('/exercises/exercisesdb/band-biceps-curl.mp4');
  expect(media.builtin_triceps_kickback.media).toBe('/exercises/exercisesdb/tricep-kickback.mp4');
});

test('atualiza mídias antigas do catálogo e preserva arquivos personalizados', () => {
  const old = { id: 'builtin_diagonal_shoulder_raise', media: '/exercises/exercisesdb/old.mp4' };
  const updated = applyCatalogMedia(old);
  expect(updated.media).toBe('/exercises/exercisesdb/dumbbell-lateral-raise.mp4');
  expect(updated.customUrl).toBe('https://www.repcountapp.com/pt-br/exercises/dumbbell-lateral-raise');
  const custom = { ...old, media: 'data:video/mp4;base64,AAAA' };
  expect(applyCatalogMedia(custom)).toBe(custom);
});

test('associa as variações solicitadas às mídias locais', () => {
  const expected = {
    builtin_diagonal_shoulder_raise: 'dumbbell-lateral-raise.mp4',
    builtin_french_press: 'overhead-triceps-extension.mp4',
    builtin_cavalinho_row: 't-bar-row.mp4',
    builtin_alternating_hammer_curl: 'hammer-curl.mp4',
    builtin_ez_bar_curl: 'ez-bar-curl.mp4',
    builtin_stiff: 'romanian-deadlift.mp4',
    builtin_triceps_kickback_unilateral: 'tricep-kickback.mp4',
    builtin_skullcrusher: 'overhead-triceps-extension.mp4',
  };
  Object.entries(expected).forEach(([id, file]) => {
    expect(media[id]?.media).toBe('/exercises/exercisesdb/' + file);
  });
});

test('todos os arquivos associados existem em public', () => {
  Object.values(media).forEach(entry => {
    const file = path.join(process.cwd(), 'public', decodeURIComponent(entry.media));
    expect(fs.existsSync(file)).toBe(true);
    if (entry.mediaType === 'video/mp4') {
      expect(entry.poster).toBeTruthy();
    }
    if (entry.poster) {
      const poster = path.join(process.cwd(), 'public', decodeURIComponent(entry.poster));
      expect(fs.existsSync(poster)).toBe(true);
    }
  });
});

test('inclui as novas demonstrações e a remada pronada', () => {
  expect(catalogAdditions).toHaveLength(5);
  catalogAdditions.forEach(exercise => expect(media[exercise.id]?.media).toBeTruthy());
  expect(media.builtin_seated_row_pronated.media).toBe('/exercises/exercisesdb/remada-pronada-maquina.gif');
});
