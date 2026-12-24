// Every text the app can show, read from the source: t('…'), msg('…'), tn('…', '…').
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const src = join(dirname(fileURLToPath(import.meta.url)), '..', 'src');

export function appTexts() {
  const out = new Set();
  for (const f of readdirSync(src, { recursive: true, encoding: 'utf8' }).sort()) {
    if (!/\.tsx?$/.test(f) || /\.test\.|^i18n|^test/.test(f)) continue;
    const visit = (n) => {
      if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && ['t', 'msg', 'tn'].includes(n.expression.text))
        for (const a of n.arguments.slice(0, n.expression.text === 'tn' ? 2 : 1)) if (ts.isStringLiteralLike(a)) out.add(a.text);
      ts.forEachChild(n, visit);
    };
    visit(ts.createSourceFile(f, readFileSync(join(src, f), 'utf8'), ts.ScriptTarget.Latest, true, f.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  }
  return [...out];
}
