// node --test
// The page is a single file, so the tests load the block between <core> and </core>.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const page = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const core = page.split('// <core>')[1].split('// </core>')[0];
const {canon, diff, toPatch, applyPatch, readSave, change} = new Function(core + '\nreturn {canon, diff, toPatch, applyPatch, readSave, change}')();
const brief = (a, b) => diff(a, b).map(c => [c.op, c.path, ...'value' in c ? [c.value] : []]);
const holds = (a, b) => {
  const before = JSON.stringify(a), result = applyPatch(a, toPatch(diff(a, b)));
  assert.equal(canon(result), canon(b), JSON.stringify({a, b}));
  assert.equal(JSON.stringify(a), before, 'the input must not change');
};

test('values, added and removed keys', () => {
  assert.deepEqual(brief({coins: 20, stage: 1, x: null}, {coins: 15, stage: 1, y: {z: 1}}),
    [['replace', '/coins', 15], ['remove', '/x'], ['add', '/y', {z: 1}]]);
  assert.deepEqual(diff({a: 1, b: [2, {c: 3}]}, {b: [2, {c: 3}], a: 1}), []);
  assert.deepEqual(brief([1], {a: 1}), [['replace', '', {a: 1}]]);
  assert.equal(change(0.1, 0.3), 0.2);
});

test('removing the first item is one change', () => {
  assert.deepEqual(brief(['key', 'potion', 'map'], ['potion', 'map']), [['remove', '/0']]);
  assert.deepEqual(brief(['key', 'potion'], ['key', 'dust', 'compass']), [['remove', '/1'], ['add', '/1', 'dust'], ['add', '/2', 'compass']]);
  assert.deepEqual(brief(['a', 'b', 'c'], ['a', 'x', 'c']), [['replace', '/1', 'x']]);
});

test('objects in a list are matched by id, and paths say where to look', () => {
  const a = {crew: [{id: 'mia', hp: 40}, {id: 'tov', hp: 55}, {id: 'rin', hp: 30}]};
  const b = {crew: [{id: 'tov', hp: 48}, {id: 'rin', hp: 30}, {id: 'sol', hp: 60}]};
  assert.deepEqual(diff(a, b).map(c => [c.op, c.path, c.at]), [
    ['remove', '/crew/0', '/crew/0'], ['replace', '/crew/0/hp', '/crew/0/hp'], ['add', '/crew/2', '/crew/2']]);
  assert.deepEqual(diff([{name: 'Tov', bag: {map: 1}}], [{name: 'Tov', bag: {map: 2}}]).map(c => c.who), ['Tov']);
  const late = diff([{id: 1}, {id: 2}, {id: 3}, {id: 4, v: 1}], [{id: 4, v: 2}]);
  assert.deepEqual(late.map(c => [c.op, c.path, c.at]), [['remove', '/0', '/0'], ['remove', '/0', '/1'], ['remove', '/0', '/2'], ['replace', '/0/v', '/0/v']]);
  holds(a, b);
});

test('coordinates and maps of equal size are compared by position', () => {
  assert.deepEqual(brief([0, 0, 1, 0], [0, 1, 0, 0]), [['replace', '/1', 1], ['replace', '/2', 0]]);
  assert.deepEqual(brief([[1, 2], [3, 4]], [[1, 2], [3, 5]]), [['replace', '/1/1', 5]]);
});

test('a reordered list is one change', () => {
  const [c, ...rest] = diff({bag: ['a', 'b', 'c']}, {bag: ['c', 'a', 'b']});
  assert.equal(rest.length, 0);
  assert.ok(c.order);
  holds({bag: ['a', 'b', 'c']}, {bag: ['c', 'a', 'b']});
});

test('keys with slashes, tildes, empty names and __proto__ survive', () => {
  assert.deepEqual(brief({'a/b': 1, 'm~n': 1}, {'a/b': 2, 'm~n': 2}), [['replace', '/a~1b', 2], ['replace', '/m~0n', 2]]);
  const a = JSON.parse('{"":1,"__proto__":{"x":1},"constructor":1}'), b = JSON.parse('{"":2,"__proto__":{"x":2,"y":3},"toString":1}');
  holds(a, b); holds(b, a); holds({}, a);
  assert.equal({}.x, undefined);
});

test('the export always rebuilds the second save (4,000 random pairs)', () => {
  let seed = 7;
  const rand = n => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) % n;
  const make = d => {
    const k = rand(d > 3 ? 4 : 7);
    if (k < 2) return rand(4);
    if (k === 2) return 'abc'[rand(3)];
    if (k === 3) return [null, true, false][rand(3)];
    if (k < 6) return Array.from({length: rand(6)}, () => make(d + 1));
    return Object.fromEntries(Array.from({length: rand(5)}, () => ['id name a b/c __proto__ 0'.split(' ')[rand(6)], make(d + 1)]));
  };
  const nudge = v => Array.isArray(v) ? v.flatMap(x => [[x], [], [x, make(3)], [nudge(x)], [x]][rand(5)])
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).flatMap(([k, x]) => [[[k, x]], [], [[k, nudge(x)]], [[k, x], ['new' + rand(3), make(3)]]][rand(4)])) : rand(3) ? v : make(2);
  for (let i = 0; i < 2000; i++) { const a = make(0); holds(a, make(0)); holds(a, nudge(a)); }
});

test('large saves stay fast', () => {
  const units = Array.from({length: 20000}, (_, i) => ({id: 'u' + i, hp: i % 100, at: [i, i * 2]}));
  const next = structuredClone(units); next.splice(5, 3); next[9000].hp = 777; next.push({id: 'new', hp: 1, at: [0, 0]});
  const start = performance.now(), changes = diff({units}, {units: next});
  assert.equal(changes.length, 5);
  assert.ok(performance.now() - start < 2000);
  const letters = n => Array.from({length: 6000}, (_, i) => String((i * n) % 9973));
  const start2 = performance.now(); holds(letters(7), letters(11));
  assert.ok(performance.now() - start2 < 4000);
});

test('reads Base64 saves, a leading BOM, and points at errors', () => {
  const save = {stage: '灯塔', coins: 5}, wrapped = Buffer.from(JSON.stringify(save)).toString('base64');
  assert.deepEqual(readSave(wrapped).data, save);
  assert.deepEqual(readSave('\uFEFF{"a":1}').data, {a: 1});
  for (const [text, line] of [['{\n"a": 1,\n"b": }', 3], ['\n\n[1,\n2,\n]', 5], ['{"a":1\n"b":2}', 2], ['{"a":"open\n}', 1], ['{}\n{}', 2], ['{"a":[1,2}', 1], ['{\n  a: 1}', 2], ['[01]', 1]])
    assert.throws(() => readSave(text), e => e.line === line, text);
  assert.deepEqual(readSave('{"id":9007199254740993,"ok":123456789012}').big, ['/id']);
});
