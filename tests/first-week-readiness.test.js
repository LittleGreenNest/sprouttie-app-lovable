import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const { transformSync, buildSync } = createRequire(import.meta.resolve('vite'))('esbuild');

const source = fs.readFileSync('supabase/functions/generate-autopilot-suggestions/index.ts', 'utf8');
const interestModule = { exports: {} };
vm.runInNewContext(transformSync(fs.readFileSync('supabase/functions/generate-autopilot-suggestions/interests.ts', 'utf8'), { loader: 'ts', format: 'cjs' }).code, { module: interestModule, exports: interestModule.exports });
const planModule = { exports: {} };
vm.runInNewContext(buildSync({ entryPoints: ['src/utils/initialWeekPlan.js'], bundle: true, write: false, platform: 'node', format: 'cjs' }).outputFiles[0].text, { module: planModule, exports: planModule.exports });
const normalModule = { exports: {} };
vm.runInNewContext(transformSync(fs.readFileSync('supabase/functions/generate-autopilot-suggestions/words.ts', 'utf8'), { loader: 'ts', format: 'cjs' }).code, { module: normalModule, exports: normalModule.exports, Error });
const starterModule = { exports: {} };
vm.runInNewContext(buildSync({ entryPoints: ['supabase/functions/generate-autopilot-suggestions/starter.ts'], bundle: true, write: false, platform: 'node', format: 'cjs' }).outputFiles[0].text, { module: starterModule, exports: starterModule.exports });
const familyModule = { exports: {} };
vm.runInNewContext(transformSync(fs.readFileSync('supabase/functions/_shared/familyPeople.js', 'utf8'), { loader: 'js', format: 'cjs' }).code, { module: familyModule, exports: familyModule.exports });
const words = ['bus (巴士 bā shì)', 'truck (卡车 kǎ chē)', 'train (火车 huǒ chē)', 'car (汽车 qì chē)', 'boat (船 chuán)'];
const success = () => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ theme: 'Vehicles', words: words.map((word, index) => ({ word, chinese: ['巴士','卡车','火车','汽车','船'][index], pinyin: ['bā shì','kǎ chē','huǒ chē','qì chē','chuán'][index], english: word.split(' ')[0], reason: 'You mentioned vehicles.', activity_tip: 'Name it outdoors.' })) }) }] } }] });

async function generate(onboarded, responses, options = {}) {
  let handler;
  const calls = [];
  const prompts = [];
  let saved = [];
  const supabase = {
    auth: { getUser: async () => ({ data: { user: { id: 'test-family', user_metadata: options.metadata || {} } }, error: null }) },
    from(table) {
      let query;
      query = new Proxy({}, { get(_target, key) {
        if (key === 'then') return resolve => resolve({ data: table === 'profiles' ? { onboarding_completed: onboarded, target_language: 'mandarin', child_interests: 'buses and trucks', child_age_band: '2-3', ...options.profile } : (options.tables?.[table] || []), error: null });
        return (...args) => { if (key === 'insert') saved = args[0]; return query; };
      } });
      return query;
    },
  };
  vm.runInNewContext(transformSync(source, { loader: 'ts', format: 'cjs' }).code, {
    require: name => name.includes('supabase-js') ? { createClient: () => supabase } : name.includes('familyPeople.js') ? familyModule.exports : name.includes('interests') ? interestModule.exports : name.includes('starter.ts') ? starterModule.exports : name.includes('words.ts') ? normalModule.exports : { serve: fn => { handler = fn; } },
    Deno: { env: { get: () => 'test-only' } }, Response, Request, AbortSignal, Error,
    console: { log() {}, warn() {}, error() {} }, setTimeout: fn => { fn(); },
    fetch: async (url, options) => { calls.push(url); prompts.push(JSON.parse(options.body)); return responses.shift()(); },
  });
  const response = await handler(new Request('https://example.invalid', { method: 'POST', headers: { Authorization: 'Bearer test' }, body: JSON.stringify({ numSets: options.numSets || 1, weekStart: '2026-11-09' }) }));
  return { status: response.status, body: await response.json(), calls, saved, prompts };
}

test('onboarding tries the lighter model first and returns the saved words to the screen', async () => {
  const result = await generate(false, [success]);
  assert.equal(result.status, 200);
  assert.match(result.calls[0], /gemini-flash-lite-latest/);
  assert.equal(result.body.suggestions.length, 5);
  assert.equal(result.body.suggestions[0].word, result.saved[0].word);
  assert.equal(result.body.suggestions[0].activity, 'Name it outdoors.');
});

test('new-family fallback still works when the lighter model is busy', async () => {
  const result = await generate(false, [() => new Response('busy', { status: 503 }), success]);
  assert.equal(result.status, 200);
  assert.match(result.calls[1], /gemini-flash-latest/);
});

test('existing families retain the primary model with a fast fallback', async () => {
  const result = await generate(true, [() => { throw Error('timeout'); }, success]);
  assert.equal(result.status, 200);
  assert.match(result.calls[0], /gemini-flash-latest/);
  assert.match(result.calls[1], /gemini-flash-lite-latest/);
});

test('exhausted AI requests return failure and do not save an empty plan', async () => {
  const result = await generate(false, [() => { throw Error('timeout'); }, () => { throw Error('timeout'); }]);
  assert.equal(result.status, 500);
  assert.equal(result.saved.length, 0);
});

test('onboarding cards keep Chinese, pinyin and English separate; pinyin does not make a phrase', () => {
  const plan = planModule.exports.buildInitialWeekPlan(words.map(word => ({ word })), 'Vehicles', null, 1);
  assert.equal(plan.sets[0].words[0].word, '巴士');
  assert.equal(plan.sets[0].words[0].back, 'bus');
  assert.equal(plan.sets[0].words[0].pinyin, 'bā shì');
  assert.ok(plan.sets[0].words.every(word => !word.is_phrase));
});

 test('Mandarin suggestions require separate fields and preserve translations in stored display strings', () => {
  const normal = normalModule.exports.normaliseSuggestion;
  const word = normal({ word: '火车', chinese: '火车', pinyin: 'huǒ chē', english: 'train' }, true);
  assert.equal(word.word, 'train (火车 huǒ chē)');
  assert.throws(() => normal({ word: '火车 huǒ chē' }, true), /missing translations/);
  assert.throws(() => normal({ chinese: '火车', pinyin: '火车', english: 'train' }, true), /missing translations/);
  const plan = planModule.exports.buildInitialWeekPlan([word], 'Vehicles', null, 1);
  assert.equal(plan.sets[0].words[0].back, 'train');
  assert.equal(plan.sets[0].words[0].word, '火车');
});

test('incomplete Mandarin AI output is rejected before replacing saved suggestions', async () => {
  const incomplete = () => Response.json({ candidates: [{ content: { parts: [{ text: JSON.stringify({ theme: 'Vehicles', words: [{ word: '火车 huǒ chē' }] }) }] } }] });
  const result = await generate(false, [incomplete]);
  assert.equal(result.status, 500);
  assert.equal(result.saved.length, 0);
  assert.match(result.body.error, /missing translations/);
});

for (const numSets of [1, 2, 3, 5]) {
  test(`blank interests generate ${numSets * 5} reviewed everyday words without AI`, async () => {
    const result = await generate(false, [], { numSets, profile: { child_interests: '' }, tables: { weekly_suggestions: [{ word: 'car', category: 'Vehicles', status: 'dismissed' }] } });
    assert.equal(result.status, 200);
    assert.equal(result.calls.length, 0);
    assert.equal(result.body.theme, 'Everyday first words');
    assert.equal(result.saved.length, numSets * 5);
    assert.ok(result.body.suggestions.every(word => word.chinese && word.english && word.pinyin));
    assert.ok(result.saved.every(word => !/vehicle|told us|loves/i.test(word.reason + word.category)));
  });
}
test('unmapped Chinese history is not treated as a cold start', async () => {
  const result = await generate(true, [success], { profile: { child_interests: '' }, tables: { spoken_words: [{ word: '大象' }] } });
  assert.equal(result.status, 200);
  assert.equal(result.body.coldStart, false);
  assert.equal(result.calls.length, 1);
});
for (const interest of ['farm', 'family', 'home']) {
  test(`explicit ${interest} interests retain the personalised generation path`, async () => {
    const result = await generate(false, [success], { profile: { child_interests: interest } });
    assert.equal(result.status, 200);
    assert.equal(result.body.coldStart, false);
    assert.equal(result.body.categorySource, 'profile_interests');
    assert.equal(result.calls.length, 1);
    assert.match(JSON.stringify(result.body.dominantCategories), new RegExp(interest));
  });
}
test('starter skips previously dismissed everyday words and fills the requested count', async () => {
  const result = await generate(false, [], { profile: { child_interests: '' }, tables: { weekly_suggestions: [{ word: 'mother (妈妈 mā ma)', status: 'dismissed' }] } });
  assert.equal(result.status, 200);
  assert.equal(result.saved.length, 5);
  assert.ok(result.body.suggestions.every(word => word.chinese !== '妈妈'));
});

test('family preferences reach generation as separate home and target words, with pair and household safeguards', async () => {
  const result = await generate(false, [success], { profile: { child_interests: '' }, metadata: { family_people: [{ relationship: 'Mother', home_name: 'Mama', target_word: '妈妈' }, { relationship: 'Father', home_name: 'Papa', target_word: '爸爸' }] } });
  assert.equal(result.status, 200);
  assert.equal(result.body.coldStart, false);
  const prompt = JSON.stringify(result.prompts);
  assert.match(prompt, /Papa/);
  assert.match(prompt, /爸爸/);
  assert.match(prompt, /same set/);
  assert.match(prompt, /do not assume absent parents/);
  assert.match(prompt, /never substitute Dada for Papa/);
});
test('empty family preferences keep the instant blank-interest starter', async () => {
  const result = await generate(false, [], { profile: { child_interests: '' }, metadata: { family_people: [] } });
  assert.equal(result.status, 200);
  assert.equal(result.calls.length, 0);
});
