import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdownToSafeHtml } from './markdown-parser';

test('renderMarkdownToSafeHtml escapes scripts and formats student notes cleanly', () => {
  const html = renderMarkdownToSafeHtml(`
# Exam Cheat Sheet
- **Formula:** \`E = mc^2\`
- [x] Reviewed derivations
1. First step
<script>alert('xss')</script>
`);

  assert.match(html, /<h1>Exam Cheat Sheet<\/h1>/);
  assert.match(html, /<strong>Formula:<\/strong> <code>E = mc\^2<\/code>/);
  assert.match(html, /checked|☑/);
  assert.match(html, /<ol>[\s\S]*<li>First step<\/li>[\s\S]*<\/ol>/);
  assert.ok(!html.includes('<script>'));
  assert.match(html, /&lt;script&gt;/);
});
