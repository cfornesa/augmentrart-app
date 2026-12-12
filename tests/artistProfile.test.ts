import assert from 'node:assert/strict';
import test from 'node:test';
import {
  invalidArtistProfileField, isValidArtistBio, isValidArtistName, isValidArtistSlug,
  makeArtistSlug, normalizeArtistName,
} from '../src/core/artistProfile.js';

test('artist profile name, slug and bio rules', () => {
  assert.equal(normalizeArtistName('  Ada Lovelace  '), 'Ada Lovelace');
  assert.equal(isValidArtistName('a'.repeat(80)), true);
  assert.equal(isValidArtistName('a'.repeat(81)), false);
  assert.equal(isValidArtistName('  '), false);
  assert.equal(isValidArtistSlug('ada-lovelace-2'), true);
  for (const slug of ['ab', 'Ada', '-ada', 'ada-', 'a--b', 'admin', 'new', 'me']) {
    assert.equal(isValidArtistSlug(slug), false, slug);
  }
  assert.equal(isValidArtistBio(''), true);
  assert.equal(isValidArtistBio('b'.repeat(500)), true);
  assert.equal(isValidArtistBio('b'.repeat(501)), false);
  assert.equal(invalidArtistProfileField({ name: '', slug: 'valid-slug', bio: '' }), 'name');
  assert.equal(invalidArtistProfileField({ name: 'Ada', slug: 'bad slug', bio: '' }), 'slug');
  assert.equal(invalidArtistProfileField({ name: 'Ada', slug: 'ada', bio: 'x'.repeat(501) }), 'bio');
  assert.equal(invalidArtistProfileField({ name: ' Ada ', slug: 'ada', bio: '' }), null);
  assert.equal(invalidArtistProfileField({ name: 'Ada', slug: 'ada', bio: '', directoryListed: true }), null);
  assert.equal(invalidArtistProfileField({ name: 'Ada', slug: 'ada', bio: '', directoryListed: false }), null);
  assert.equal(invalidArtistProfileField({ name: 'Ada', slug: 'ada', bio: '', directoryListed: 'yes' }), 'directoryListed');
});

test('artist slug is made from a name', () => {
  assert.equal(makeArtistSlug('  Ada Lovelace  '), 'ada-lovelace');
  assert.equal(makeArtistSlug('Élodie Art'), 'elodie-art');
  assert.equal(makeArtistSlug('!'), 'artist');
});
