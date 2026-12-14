import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ALL_TOOLS,
  IMAGE_TOOLS,
  TOOL_CATEGORIES,
  getNextStepSuggestions,
  scoreFuzzySearchMatch,
} from './tools-registry';

test('P2-1 renames Student Kit to Exam & Portal Tools and demotes Image to Prompt', () => {
  const studentCat = TOOL_CATEGORIES.find((c) => c.id === 'student');
  assert.ok(studentCat);
  assert.equal(studentCat.label, 'Exam & Portal Tools');
  assert.equal(TOOL_CATEGORIES[0].id, 'student');

  const promptTool = IMAGE_TOOLS.find((t) => t.id === 'image-to-prompt');
  assert.ok(promptTool);
  assert.equal(promptTool.group, 'more');
  assert.equal(promptTool.badge, undefined);
});

test('P2-2 fuzzy intent search surfaces Portal Squeezer & Compress PDF for real user phrasing', () => {
  const queries = ['50kb', 'under 20 kb', 'signature', 'photo size', 'compress scholarship form'];
  for (const q of queries) {
    const scored = ALL_TOOLS.map((t) => ({
      id: t.id,
      score: scoreFuzzySearchMatch(q, {
        title: t.title,
        subtitle: t.desc,
        keywords: t.keywords,
      }),
    })).sort((a, b) => b.score - a.score);

    assert.ok(scored[0].score > 0, `No tool matched "${q}"`);
    assert.ok(
      scored.slice(0, 3).some((s) => s.id === 'student-portal' || s.id === 'pdf-compress'),
      `Expected portal/pdf compressor in top 3 for "${q}", got ${scored.slice(0, 3).map((x) => x.id).join(', ')}`
    );
  }
});

test('P2-2 getNextStepSuggestions returns contextual follow-ups without horizontal strip overflow', () => {
  const nextSteps = getNextStepSuggestions('/student/portal-squeezer', []);
  assert.ok(nextSteps.length >= 2 && nextSteps.length <= 3);
  assert.ok(nextSteps.some((n) => n.href.includes('/exam/ssc/') || n.href === '/pdf/merge'));
});
