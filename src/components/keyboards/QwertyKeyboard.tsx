import { t } from '../../i18n';
import { typeText } from '../../state/actions';
import { Tile } from '../Tile';

const ROWS = ['qwertyuiop', "asdfghjkl'", 'zxcvbnm,.?'];

/** Compact keyboard for touch, switch, head pointer and IR eye trackers. */
export function QwertyKeyboard() {
  return (
    <section aria-label={t('Keyboard')} className="grid min-h-0 grid-rows-4 gap-1.5">
      {ROWS.map((row, r) => (
        <div key={r} className="grid min-h-0 grid-cols-10 gap-1.5">
          {[...row].map((ch, c) => (
            <Tile
              key={ch}
              id={`key-${ch}`}
              label={ch}
              group={`kb-r${r}`}
              groupOrder={400 + r}
              order={c}
              preview={ch}
              onActivate={() => typeText(ch)}
              className="text-[clamp(1.1rem,2.2vw,2rem)] uppercase"
            />
          ))}
        </div>
      ))}
      <div className="grid min-h-0 grid-cols-10 gap-1.5">
        <Tile id="key-space" label={t('Space')} group="kb-r3" groupOrder={403} preview={t('space')} onActivate={() => typeText(' ')} className="col-span-10 text-xl">
          {t('space')}
        </Tile>
      </div>
    </section>
  );
}
