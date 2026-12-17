import { readFileSync } from 'node:fs';
import test from 'node:test';
import postcss from 'postcss';

test('web stylesheet parses', () => {
  const file = process.env.CSS_PARSE_FILE || 'src/web/styles.css';
  postcss.parse(readFileSync(file, 'utf8'), { from: file });
});
