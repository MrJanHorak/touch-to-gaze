import { formatDate, t, tn } from '../../i18n';
import { useRef, useState } from 'react';
import type { BackupData } from '../../backup/format';
import { openBackup, recordingsSinceBackup, restoreBackup, saveBackup } from '../../state/backup';
import { useApp } from '../../state/store';
import { Tile } from '../Tile';
import { Row, Toggle } from './controls';

type Phase = 'idle' | 'saving' | 'opening' | 'restoring';

const date = (at: number) => formatDate(at, { dateStyle: 'long' });
const recordings = (n: number) => tn('{0} recording', '{0} recordings', n);

function contents(d: BackupData): string {
  return [recordings(d.clips.length), d.voice ? t('your voice') : null, tn('{0} board', '{0} boards', d.boards.length), t('settings'), d.said ? t('what you’ve said') : null].filter(Boolean).join(', ');
}

/** Backup and restore (D-026). Everything is a Tile; only choosing the file needs a real tap. */
export function BackupRows() {
  const clips = useApp((s) => s.bankClips);
  const last = useApp((s) => s.settings.lastBackupAt);
  const [includeSaid, setIncludeSaid] = useState(false);
  const [phase, setPhase] = useState<Phase>('idle');
  const [found, setFound] = useState<BackupData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const picker = useRef<HTMLInputElement>(null);
  const busy = phase !== 'idle';
  const fresh = recordingsSinceBackup(clips, last);

  const save = async () => {
    setPhase('saving');
    await saveBackup(includeSaid);
    setPhase('idle');
  };
  const onFile = async (f: File) => {
    setError(null);
    setPhase('opening');
    const r = await openBackup(f);
    if (r.ok) setFound(r.data);
    else setError(r.message);
    setPhase('idle');
  };
  const restore = async (d: BackupData) => {
    setPhase('restoring');
    if (await restoreBackup(d)) setFound(null);
    setPhase('idle');
  };

  return (
    <>
      <Row title={t('Back up')} hint={t('One file with recordings, your voice, boards and settings. It is not locked: anyone with the file can hear them, so keep it somewhere safe.')}>
        <Tile id="backup-save" label={t('Save a backup')} scope="settings" group="backup" groupOrder={21} order={0} disabled={busy} onActivate={() => void save()} className="flex-1 text-xl" bg="#2b4a3c">
          <span className="pointer-events-none flex flex-col items-center">
            <span>{phase === 'saving' ? t('Making and checking…') : t('⤓ Save a backup')}</span>
            <span className="text-sm font-normal text-muted">
              {last ? t('Last: {0}', date(last)) : t('No backup yet')}
              {clips.length > 0 && fresh > 0 && t(' · {0} not backed up', recordings(fresh))}
            </span>
          </span>
        </Tile>
        <Toggle id="backup-said" label={t('Include what I’ve said')} groupOrder={22} value={includeSaid} onChange={setIncludeSaid} />
      </Row>
      <input
        ref={picker}
        type="file"
        accept=".zip,application/zip"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) void onFile(f);
        }}
      />
      {found ? (
        <Row title={t('Backup from {0}', date(found.createdAt))} hint={t('{0}. Recordings and a voice already here are kept. Boards and settings come from the backup.', contents(found))}>
          {/* Cancel takes the spot the person is already looking at (D-004). */}
          <Tile id="restore-cancel" label={t('Cancel')} scope="settings" group="restore" groupOrder={23} order={0} disabled={busy} onActivate={() => setFound(null)} className="flex-1 text-xl" />
          <Tile id="restore-confirm" label={t('Restore this backup')} scope="settings" group="restore" groupOrder={23} order={1} disabled={busy} onActivate={() => void restore(found)} className="flex-1 text-xl" bg="#2b4a3c">
            {phase === 'restoring' ? t('Restoring…') : t('✓ Restore it')}
          </Tile>
        </Row>
      ) : (
        <Row title={t('Restore')} hint={t('On a new device, or after a problem. You can look before anything changes.')}>
          {/* Browsers open a file picker only from a real tap or click, so this is for a helper. */}
          <Tile id="restore-open" label={t('Restore a backup (helper)')} scope="settings" group="restore" groupOrder={23} order={0} disabled={busy} onActivate={() => picker.current?.click()} className="flex-1 text-xl">
            <span className="pointer-events-none flex flex-col items-center">
              <span>{phase === 'opening' ? t('Checking the file…') : t('📂 Restore a backup')}</span>
              <span className="text-sm font-normal text-muted">{t('For a helper to choose the file')}</span>
            </span>
          </Tile>
          <div className="flex flex-1 items-center px-3 text-lg text-scan" role="status">
            {error}
          </div>
        </Row>
      )}
    </>
  );
}
