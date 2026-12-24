import { useRef, useState } from 'react';
import type { BackupData } from '../../backup/format';
import { openBackup, recordingsSinceBackup, restoreBackup, saveBackup } from '../../state/backup';
import { useApp } from '../../state/store';
import { Tile } from '../Tile';
import { Row, Toggle } from './controls';

type Phase = 'idle' | 'saving' | 'opening' | 'restoring';

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
const date = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });

function contents(d: BackupData): string {
  return [plural(d.clips.length, 'recording'), d.voice ? 'your voice' : null, plural(d.boards.length, 'board'), 'settings', d.said ? 'what you’ve said' : null].filter(Boolean).join(', ');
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
      <Row title="Back up" hint="One file with recordings, your voice, boards and settings. It is not locked: anyone with the file can hear them, so keep it somewhere safe.">
        <Tile id="backup-save" label="Save a backup" scope="settings" group="backup" groupOrder={21} order={0} disabled={busy} onActivate={() => void save()} className="flex-1 text-xl" bg="#2b4a3c">
          <span className="pointer-events-none flex flex-col items-center">
            <span>{phase === 'saving' ? 'Making and checking…' : '⤓ Save a backup'}</span>
            <span className="text-sm font-normal text-muted">
              {last ? `Last: ${date(last)}` : 'No backup yet'}
              {clips.length > 0 && fresh > 0 && ` · ${plural(fresh, 'recording')} not backed up`}
            </span>
          </span>
        </Tile>
        <Toggle id="backup-said" label="Include what I’ve said" groupOrder={22} value={includeSaid} onChange={setIncludeSaid} />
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
        <Row title={`Backup from ${date(found.createdAt)}`} hint={`${contents(found)}. Recordings and a voice already here are kept. Boards and settings come from the backup.`}>
          {/* Cancel takes the spot the person is already looking at (D-004). */}
          <Tile id="restore-cancel" label="Cancel" scope="settings" group="restore" groupOrder={23} order={0} disabled={busy} onActivate={() => setFound(null)} className="flex-1 text-xl" />
          <Tile id="restore-confirm" label="Restore this backup" scope="settings" group="restore" groupOrder={23} order={1} disabled={busy} onActivate={() => void restore(found)} className="flex-1 text-xl" bg="#2b4a3c">
            {phase === 'restoring' ? 'Restoring…' : '✓ Restore it'}
          </Tile>
        </Row>
      ) : (
        <Row title="Restore" hint="On a new device, or after a problem. You can look before anything changes.">
          {/* Browsers open a file picker only from a real tap or click, so this is for a helper. */}
          <Tile id="restore-open" label="Restore a backup (helper)" scope="settings" group="restore" groupOrder={23} order={0} disabled={busy} onActivate={() => picker.current?.click()} className="flex-1 text-xl">
            <span className="pointer-events-none flex flex-col items-center">
              <span>{phase === 'opening' ? 'Checking the file…' : '📂 Restore a backup'}</span>
              <span className="text-sm font-normal text-muted">For a helper to choose the file</span>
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
