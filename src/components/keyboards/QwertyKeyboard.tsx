import { t } from '../../i18n';
import { getContent } from '../../i18n/content';
import { typeText } from '../../state/actions';
import { Tile } from '../Tile';

/** Compact letter keyboard for touch, switch, head pointer and IR eye trackers, in the language's own layout. */
export function QwertyKeyboard() {
  const { rows, extra } = getContent().keyboard;
  const columns = Math.max(...rows.map((r) => r.length));
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` };
  const key = (ch: string, r: number, c: number) => (
    <Tile
      key={ch}
      id={`key-${ch}`}
      label={ch}
      group={`kb-r${r}`}
      groupOrder={400 + r}
      order={c}
      preview={ch}
      onActivate={() => typeText(ch)}
      // CSS would turn ß into SS.
      className={`text-[clamp(1.1rem,2.2vw,2rem)] ${ch === 'ß' ? '' : 'uppercase'}`}
    />
  );
  return (
    <section aria-label={t('Keyboard')} className="grid min-h-0 grid-rows-4 gap-1.5">
      {rows.map((row, r) => (
        <div key={r} className="grid min-h-0 gap-1.5" style={grid}>
          {[...row].map((ch, c) => key(ch, r, c))}
        </div>
      ))}
      <div className="grid min-h-0 gap-1.5" style={grid}>
        {[...extra].map((ch, c) => key(ch, 3, c))}
        <Tile id="key-space" label={t('Space')} group="kb-r3" groupOrder={403} order={extra.length} preview={t('space')} onActivate={() => typeText(' ')} className="text-xl" style={{ gridColumn: `span ${columns - extra.length}` }}>
          {t('space')}
        </Tile>
      </div>
    </section>
  );
}
