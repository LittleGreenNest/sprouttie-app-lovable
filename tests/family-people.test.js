import test from 'node:test';
import assert from 'node:assert/strict';
import { normaliseFamilyPeople } from '../supabase/functions/_shared/familyPeople.js';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import vm from 'node:vm';
const require = createRequire(import.meta.resolve('vite'));
const { buildSync } = require('esbuild');
const module = { exports: {} };
vm.runInNewContext(buildSync({ entryPoints: ['src/components/family/FamilyPeopleEditor.jsx'], bundle: true, write: false, platform: 'node', format: 'cjs', external: ['react'] }).outputFiles[0].text, { module, exports: module.exports, require });
const Editor = module.exports.default;

test('family preferences remain optional, bounded and separate from translations', () => {
  assert.deepEqual(normaliseFamilyPeople(null), []);
  assert.deepEqual(normaliseFamilyPeople([{ relationship: 'Father', home_name: ' Papa ', target_word: ' 爸爸 ' }, { relationship: 'Mother', home_name: ' ' }]), [{ relationship: 'Father', home_name: 'Papa', target_word: '爸爸' }]);
  assert.equal(normaliseFamilyPeople(Array(20).fill({ home_name: 'A'.repeat(50) })).length, 12);
  assert.equal(normaliseFamilyPeople([{ home_name: 'A'.repeat(50) }])[0].home_name.length, 40);
});
test('editor renders supplied names without prefilling or assuming relatives', () => {
  const empty = renderToStaticMarkup(React.createElement(Editor, { value: [], onChange() {} }));
  assert.match(empty, /optional/);
  assert.doesNotMatch(empty, /value="Papa"/);
  const filled = renderToStaticMarkup(React.createElement(Editor, { value: [{ relationship: 'Father', home_name: 'Papa', target_word: '爸爸' }], onChange() {} }));
  assert.match(filled, /value="Papa"/);
  assert.match(filled, /value="爸爸"/);
  assert.match(filled, /Remove person 1/);
});

test('saving merges only family preferences, supports clearing and rejects failed or unconfirmed writes', async () => {
  const { saveFamilyPeople } = await import('../supabase/functions/_shared/familyPeople.js');
  let metadata = { child_name: 'Test child', display_name: 'Parent' };
  const auth = { async updateUser({ data }) { metadata = { ...metadata, ...data }; return { data: { user: { user_metadata: metadata } }, error: null }; } };
  await saveFamilyPeople(auth, [{ relationship: 'Father', home_name: 'Papa' }]);
  assert.equal(metadata.child_name, 'Test child');
  assert.equal(metadata.family_people[0].home_name, 'Papa');
  await saveFamilyPeople(auth, []);
  assert.deepEqual(metadata.family_people, []);
  await assert.rejects(saveFamilyPeople({ async updateUser() { return { error: new Error('offline') }; } }, []), /offline/);
  await assert.rejects(saveFamilyPeople({ async updateUser() { return { data: { user: { user_metadata: {} } } }; } }, [{ home_name: 'Papa' }]), /not confirmed/);
});
