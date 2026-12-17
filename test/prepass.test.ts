import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadCorpus, getLine } from '../src/corpus.ts';
import { buildIndex } from '../src/prepass.ts';

const corpus = loadCorpus('corpus');
const idx = buildIndex(corpus);

describe('pass 0 index', () => {
  test('finds every requirement heading in both designs', () => {
    const ids = idx.requirement_ids.filter((r) => r.heading).map((r) => r.id).sort();
    assert.deepEqual(ids.filter((i) => i.startsWith('DM-')), ['DM-04-R01','DM-04-R02','DM-04-R03','DM-04-R04','DM-04-R05','DM-04-R06','DM-04-R07','DM-04-R08','DM-04-R09']);
    assert.deepEqual(ids.filter((i) => i.startsWith('CLIN-')), ['CLIN-11-R01','CLIN-11-R02','CLIN-11-R03','CLIN-11-R04','CLIN-11-R05','CLIN-11-R06']);
  });
  test('every indexed location points at a real line containing the thing', () => {
    for (const r of idx.requirement_ids) assert.ok(getLine(corpus, r.file, r.line)?.includes(r.id));
    for (const a of idx.approvals) assert.ok(getLine(corpus, a.file, a.line)?.includes(a.name));
    for (const c of idx.chat_messages) assert.ok(getLine(corpus, c.file, c.line)?.includes(c.speaker));
    for (const s of idx.snomed_codes) assert.ok(getLine(corpus, s.file, s.line)?.includes(s.code));
  });
  test('approval blocks carry name, role and date', () => {
    const cso = idx.approvals.find((a) => a.name === 'Dr Fiona Gallagher')!;
    assert.match(cso.role, /Clinical Safety Officer/);
    assert.equal(cso.date, '19-Feb-2026');
  });
  test('csv rows are parsed by header', () => {
    const row6 = idx.csv_rows.find((r) => r.Row === '6')!;
    assert.equal(row6.Migrate, 'N');
    assert.equal(row6.line, 7);
  });
  test('identifiable data is flagged by location only, never by value', () => {
    const kinds = new Set(idx.identifiable_data.map((x) => x.kind));
    for (const k of ['nhs_number', 'date_of_birth', 'contract_value', 'safeguarding', 'named_clinician']) assert.ok(kinds.has(k), k);
    const json = JSON.stringify(idx.identifiable_data);
    assert.doesNotMatch(json, /\d{3} \d{3} \d{4}/);
    assert.doesNotMatch(json, /Ramasubramanian|Okafor/);
  });
});

test('a quoted comma in a CSV cell stays in that cell, so later columns do not shift', () => {
  const corpus = { dir: 'mem', files: [{ file: 'rows.csv', path: 'rows.csv', sha256: '', lines: [
    'code,name,owner', '716186003,"Allergy, penicillin",Ward 3', '"1, 2",plain,"say ""hi"" now"',
  ] }] };
  const rows = buildIndex(corpus).csv_rows;
  assert.equal(rows[0].name, 'Allergy, penicillin');
  assert.equal(rows[0].owner, 'Ward 3');
  assert.equal(rows[1].code, '1, 2');
  assert.equal(rows[1].owner, 'say "hi" now');
});

test('the pre-pass runs from a folder whose path has a space in it', async () => {
  const { mkdtempSync, cpSync, existsSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join, dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const { spawnSync } = await import('node:child_process');
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const spaced = join(mkdtempSync(join(tmpdir(), 'hazlog ')), 'my copy');
  cpSync(join(root, 'src'), join(spaced, 'src'), { recursive: true });
  const out = join(spaced, 'out', 'index.json');
  const r = spawnSync(process.execPath, [join(spaced, 'src', 'prepass.ts'), join(root, 'corpus'), out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /wrote /);
  assert.ok(existsSync(out));
});

test('a corpus folder that does not exist is a plain message, not a stack trace', async () => {
  const { spawnSync } = await import('node:child_process');
  const { join, dirname } = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const r = spawnSync(process.execPath, ['src/prepass.ts', 'no-such-corpus', '/dev/null'], { cwd: root, encoding: 'utf8' });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /No corpus folder at no-such-corpus/);
  assert.doesNotMatch(r.stderr, /\n\s+at /);
});
