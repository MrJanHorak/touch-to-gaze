import { formatDate, t, tn } from '../i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { closeMessageBank } from '../state/actions';
import { deleteRecording, exportRecordings, keepRecording, laterPrompt, recordingAudio, skipPrompt } from '../state/messageBank';
import { getContent } from '../i18n/content';
import { CATEGORIES, categoryById, type Prompt } from '../messageBank/library';
import { DAILY_GOAL_CHOICES, dayKey, EXTRA_STEP, overallProgress, queue, RECORDING_TIPS, recordedOn, sessionState } from '../messageBank/planner';
import { LEVEL_ADVICE, prepareClip, type LevelReport } from '../messageBank/audio';
import { MicRecorder, micErrorMessage } from '../messageBank/recorder';
import { downloadBlob } from '../util/download';
import { Tile } from './Tile';

/**
 * Message bank (R-19, D-015): record the person's own voice, a few phrases a
 * day. Built for the person while they can still speak, and for family who
 * help: every control is a large Tile, nothing needs fine touch or typing.
 */

type View = 'tips' | 'record' | 'topics' | 'recordings';
type Phase = 'idle' | 'recording' | 'processing' | 'preview' | 'saving';
interface Prepared {
  wav: Blob;
  durationMs: number;
  level: LevelReport;
  source: 'recorded' | 'imported';
}
/** A phrase to record: from the library, or the person's own words from the message bar. */
interface Target {
  text: string;
  kind: Prompt['kind'];
  prompt?: Prompt;
}

/** Tips appear once per day, the first time the bank is opened. */
let tipsShownOn = '';

const S = 'bank' as const;

export function MessageBankScreen() {
  const open = useApp((s) => s.bankOpen);
  if (!open) return null;
  return <Bank />;
}

function Bank() {
  const clips = useApp((s) => s.bankClips);
  const progress = useApp((s) => s.bankProgress);
  const goal = useApp((s) => s.settings.bankDailyGoal);
  const updateSettings = useApp((s) => s.updateSettings);
  const utterance = useApp((s) => s.utterance.trim());
  const set = useApp((s) => s.set);

  const today = dayKey();
  const [view, setView] = useState<View>(() => (tipsShownOn === today ? 'record' : 'tips'));
  const [focus, setFocus] = useState<string | null>(null);
  const [extra, setExtra] = useState(0);
  const [custom, setCustom] = useState<Target | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MicRecorder | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    tipsShownOn = today;
  }, [today]);

  const recordedIds = useMemo(() => new Set(clips.map((c) => c.promptId).filter((x): x is string => !!x)), [clips]);
  const todo = useMemo(() => queue(getContent().prompts, recordedIds, progress, focus), [recordedIds, progress, focus]);
  const doneToday = recordedOn(progress, today);
  const state = sessionState(doneToday, goal, extra, todo.length);
  const overall = overallProgress(getContent().prompts, recordedIds, progress);
  const target: Target | null = custom ?? (todo[0] ? { text: todo[0].text, kind: todo[0].kind, prompt: todo[0] } : null);

  // Stop the microphone and any playback when the screen closes.
  useEffect(
    () => () => {
      recorder.current?.cancel();
      audio.current?.pause();
    },
    [],
  );

  // Live level meter while recording.
  useEffect(() => {
    if (phase !== 'recording') return;
    let raf = 0;
    const tick = () => {
      const r = recorder.current;
      if (r) {
        setLevel(r.level());
        setSeconds(Math.floor((performance.now() - r.startedAt) / 1000));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const stopPlayback = () => {
    audio.current?.pause();
    audio.current = null;
  };

  const startRecording = async () => {
    stopPlayback();
    setError(null);
    setPrepared(null);
    if (!MicRecorder.supported()) {
      setError(t('This browser cannot record. Import recordings from a phone or recorder instead.'));
      return;
    }
    try {
      const r = new MicRecorder();
      recorder.current = r;
      await r.start();
      setSeconds(0);
      setPhase('recording');
    } catch (err) {
      recorder.current = null;
      setError(micErrorMessage(err));
      setPhase('idle');
    }
  };

  const finish = async (raw: Blob, source: Prepared['source']) => {
    setPhase('processing');
    try {
      const p = await prepareClip(raw);
      setPrepared({ ...p, source });
      setPhase('preview');
      play(p.wav);
    } catch {
      setError(t('That recording could not be read. Try again, or use a .wav or .mp3 file.'));
      setPhase('idle');
    }
  };

  const stopRecording = async () => {
    const r = recorder.current;
    recorder.current = null;
    if (!r) return;
    await finish(await r.stop(), 'recorded');
  };

  const cancelRecording = () => {
    recorder.current?.cancel();
    recorder.current = null;
    setPhase('idle');
  };

  const play = (blob: Blob) => {
    stopPlayback();
    const a = new Audio(URL.createObjectURL(blob));
    a.onended = () => URL.revokeObjectURL(a.src);
    audio.current = a;
    void a.play().catch(() => {});
  };

  const keep = async () => {
    if (!prepared || !target) return;
    setPhase('saving');
    try {
      const p = target.prompt;
      const r = await keepRecording(prepared.wav, {
        text: target.text,
        promptId: p?.id,
        category: p?.category,
        match: p?.match,
        kind: target.kind,
        source: prepared.source,
        durationMs: prepared.durationMs,
      });
      set({ notice: r.linkedButtons ? tn('Saved. It now plays on {0} board button.', 'Saved. It now plays on {0} board buttons.', r.linkedButtons) : t('Saved in your voice.') });
      setCustom(null);
      setPrepared(null);
      setPhase('idle');
    } catch {
      setError(t('Could not save on this device. Storage may be full or blocked.'));
      setPhase('preview');
    }
  };

  const discard = () => {
    stopPlayback();
    setPrepared(null);
    setPhase('idle');
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (f) await finish(f, 'imported');
  };

  const doExport = async () => {
    try {
      downloadBlob(await exportRecordings(), `${t('My voice recordings')} ${today}.zip`);
    } catch {
      set({ notice: t('Could not export the recordings.') });
    }
  };

  const busy = phase === 'recording' || phase === 'processing' || phase === 'saving';
  const focusLabel = focus ? t(categoryById(focus)?.label ?? 'Topic') : t('Today’s mix');

  return (
    <div className="fixed inset-0 z-40 flex flex-col gap-3 bg-ink p-2" role="dialog" aria-modal="true" aria-label={t('Message bank')}>
      <input ref={fileInput} type="file" accept="audio/*,.wav,.mp3,.m4a" className="hidden" onChange={(e) => void onFile(e)} aria-hidden tabIndex={-1} />
      <nav className="flex h-[12vh] min-h-20 gap-2" aria-label={t('Message bank')}>
        <Tile id="bank-close" label={t('Close message bank')} scope={S} group="bank-nav" groupOrder={5} order={0} disabled={busy} onActivate={closeMessageBank} className="w-[13vw] min-w-32 text-xl" bg="#2b4a3c">
          {t('✕ Close')}
        </Tile>
        <div className="flex min-w-0 flex-1 flex-col justify-center rounded-2xl bg-panel px-4">
          <span className="text-xl font-semibold">{t('Message bank')}</span>
          <span className="text-sm text-muted">
            {t('Today {0} of {1} · {2} of {3} phrases recorded', doneToday, goal, overall.recorded, overall.total)}
          </span>
        </div>
        <Tile id="bank-tips" label={t('Tips for recording')} scope={S} group="bank-nav" groupOrder={5} order={1} disabled={busy} selected={view === 'tips'} onActivate={() => setView(view === 'tips' ? 'record' : 'tips')} className="w-[11vw] min-w-28 text-xl">
          {t('Tips')}
        </Tile>
        <Tile id="bank-topic" label={t('Choose topic, now {0}', focusLabel)} scope={S} group="bank-nav" groupOrder={5} order={2} disabled={busy} selected={view === 'topics'} onActivate={() => setView(view === 'topics' ? 'record' : 'topics')} className="w-[17vw] min-w-40 text-lg">
          <span className="pointer-events-none flex flex-col items-center">
            <span>{t('Topic')}</span>
            <span className="text-sm font-normal text-muted">{focusLabel}</span>
          </span>
        </Tile>
        <Tile id="bank-list" label={t('My recordings, {0}', clips.length)} scope={S} group="bank-nav" groupOrder={5} order={3} disabled={busy} selected={view === 'recordings'} onActivate={() => setView(view === 'recordings' ? 'record' : 'recordings')} className="w-[15vw] min-w-36 text-lg">
          <span className="pointer-events-none flex flex-col items-center">
            <span>{t('My recordings')}</span>
            <span className="text-sm font-normal text-muted">{t('{0} saved', clips.length)}</span>
          </span>
        </Tile>
      </nav>

      <div className="flex min-h-0 flex-1 flex-col gap-3">
        {view === 'tips' && (
          <TipsView
            goal={goal}
            setGoal={(g) => updateSettings({ bankDailyGoal: g })}
            onStart={() => setView('record')}
            onExport={() => void doExport()}
            canExport={clips.length > 0}
          />
        )}

        {view === 'topics' && (
          <TopicsView
            focus={focus}
            recordedIds={recordedIds}
            skipped={progress.skipped}
            onPick={(f) => {
              setFocus(f);
              setCustom(null);
              setView('record');
            }}
          />
        )}

        {view === 'recordings' && <RecordingsView onPlay={(id) => void recordingAudio(id).then((b) => b && play(b))} />}

        {view === 'record' && (
          <>
            {state.kind === 'rest' && !custom && phase === 'idle' ? (
              <Card
                title={t('That’s {0} today. Well done.', state.today)}
                body={t('Rest your voice now: recordings sound best when you’re not tired. Everything is saved, and we’ll carry on next time.')}
              >
                <Tile id="bank-more" label={t('Record {0} more anyway', EXTRA_STEP)} scope={S} group="bank-rest" groupOrder={20} order={0} onActivate={() => setExtra(extra + EXTRA_STEP)} className="flex-1 text-xl">
                  {t('Record {0} more anyway', EXTRA_STEP)}
                </Tile>
                <Tile id="bank-rest-close" label={t('Finish for today')} scope={S} group="bank-rest" groupOrder={20} order={1} onActivate={closeMessageBank} className="flex-1 text-xl" bg="#2b4a3c">
                  {t('Finish for today')}
                </Tile>
              </Card>
            ) : !target ? (
              <Card
                title={focus ? t('Nothing left in “{0}”', focusLabel) : t('You’ve been through the whole list')}
                body={t('Choose another topic, or record your own words: type them on the keyboard first, then come back here.')}
              >
                <Tile id="bank-all-topics" label={t('Choose a topic')} scope={S} group="bank-done" groupOrder={20} onActivate={() => setView('topics')} className="flex-1 text-xl">
                  {t('Choose a topic')}
                </Tile>
              </Card>
            ) : (
              <>
                <PromptCard target={target} phase={phase} level={level} seconds={seconds} prepared={prepared} error={error} />
                <div className="flex h-[16vh] min-h-24 gap-2">
                  {phase === 'idle' && (
                    <>
                      <Tile id="bank-rec" label={t('Record')} scope={S} group="bank-act" groupOrder={20} order={0} onActivate={() => void startRecording()} className="flex-[2] text-2xl" bg="#7a2e2e">
                        {t('● Record')}
                      </Tile>
                      <Tile id="bank-import" label={t('Import a recording')} scope={S} group="bank-act" groupOrder={20} order={1} onActivate={() => fileInput.current?.click()} className="flex-1 text-xl">
                        {t('Import a file')}
                      </Tile>
                      {target.prompt && (
                        <>
                          <Tile id="bank-later" label={t('Later')} scope={S} group="bank-act" groupOrder={20} order={2} onActivate={() => void laterPrompt(target.prompt!.id)} className="flex-1 text-xl">
                            {t('Later')}
                          </Tile>
                          <Tile id="bank-skip" label={t('Not for me')} scope={S} group="bank-act" groupOrder={20} order={3} onActivate={() => void skipPrompt(target.prompt!.id)} className="flex-1 text-xl">
                            {t('Not for me')}
                          </Tile>
                        </>
                      )}
                      {custom && (
                        <Tile id="bank-custom-cancel" label={t('Back to the list')} scope={S} group="bank-act" groupOrder={20} order={2} onActivate={() => setCustom(null)} className="flex-1 text-xl">
                          {t('Back to the list')}
                        </Tile>
                      )}
                    </>
                  )}
                  {phase === 'recording' && (
                    <>
                      <Tile id="bank-stop" label={t('Stop recording')} scope={S} group="bank-act" groupOrder={20} order={0} onActivate={() => void stopRecording()} className="flex-[2] text-2xl" bg="#7a2e2e">
                        {t('■ Stop')}
                      </Tile>
                      <Tile id="bank-rec-cancel" label={t('Cancel recording')} scope={S} group="bank-act" groupOrder={20} order={1} onActivate={cancelRecording} className="flex-1 text-xl">
                        {t('Cancel')}
                      </Tile>
                    </>
                  )}
                  {(phase === 'processing' || phase === 'saving') && <div className="flex flex-1 items-center justify-center rounded-2xl bg-panel text-xl text-muted">{phase === 'saving' ? t('Saving…') : t('Getting it ready…')}</div>}
                  {phase === 'preview' && prepared && (
                    <>
                      <Tile id="bank-keep" label={t('Keep this recording')} scope={S} group="bank-act" groupOrder={20} order={0} onActivate={() => void keep()} className="flex-[2] text-2xl" bg="#2b4a3c">
                        {t('✓ Keep')}
                      </Tile>
                      <Tile id="bank-listen" label={t('Listen')} scope={S} group="bank-act" groupOrder={20} order={1} onActivate={() => play(prepared.wav)} className="flex-1 text-xl">
                        {t('▶ Listen')}
                      </Tile>
                      <Tile id="bank-again" label={t('Record again')} scope={S} group="bank-act" groupOrder={20} order={2} onActivate={() => void startRecording()} className="flex-1 text-xl">
                        {t('↻ Again')}
                      </Tile>
                      <Tile id="bank-discard" label={t('Discard')} scope={S} group="bank-act" groupOrder={20} order={3} onActivate={discard} className="flex-1 text-xl">
                        {t('Discard')}
                      </Tile>
                    </>
                  )}
                </div>
                {phase === 'idle' && !custom && (
                  <div className="flex h-[9vh] min-h-16 gap-2">
                    <Tile
                      id="bank-own"
                      label={utterance ? t('Record your own words: {0}', utterance) : t('Record your own words: type them on the keyboard first')}
                      scope={S}
                      group="bank-own"
                      groupOrder={21}
                      disabled={!utterance}
                      onActivate={() => setCustom({ text: utterance, kind: 'say' })}
                      className="flex-1 text-lg"
                    >
                      <span className="pointer-events-none truncate px-2">
                        {utterance ? t('＋ Record your own words: “{0}”', utterance) : t('＋ Your own words: type them on the keyboard first, then come back')}
                      </span>
                    </Tile>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function PromptCard(p: { target: Target; phase: Phase; level: number; seconds: number; prepared: Prepared | null; error: string | null }) {
  const { target } = p;
  const cat = target.prompt ? categoryById(target.prompt.category) : undefined;
  const advice = p.prepared ? t(LEVEL_ADVICE[p.prepared.level.verdict]) : '';
  return (
    <section className="flex min-h-0 flex-1 flex-col justify-center gap-3 rounded-2xl bg-panel px-[4vw] py-4" aria-live="polite">
      <p className="text-lg text-muted">
        {cat ? t(cat.label) : t('Your own words')}
        {cat && <span className="ml-3 text-base">· {t(cat.about)}</span>}
      </p>
      {target.kind === 'yours' && <p className="text-xl text-accent">{t('In your own words:')}</p>}
      <p className="text-[clamp(2rem,5vw,4.5rem)] font-semibold leading-tight">{target.text}</p>
      {target.prompt?.hint && <p className="text-xl text-muted">{target.prompt.hint}</p>}
      <div className="min-h-10">
        {p.phase === 'recording' && (
          <div className="flex items-center gap-4 text-xl" role="status">
            <span className="flex items-center gap-2 font-semibold text-[#e06c6c]">
              <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-[#e06c6c]" aria-hidden /> {t('Recording')} {p.seconds}s
            </span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink" aria-hidden>
              <span className="block h-full bg-accent transition-[width] duration-75" style={{ width: `${Math.round(p.level * 100)}%` }} />
            </span>
          </div>
        )}
        {p.phase === 'preview' && p.prepared && (
          <p className="text-xl">
            {advice ? <span className="text-scan">{advice}</span> : <span className="text-accent">{t('Sounds good. Keep it, or try again.')}</span>}
            <span className="ml-3 text-muted">{(p.prepared.durationMs / 1000).toFixed(1)}s</span>
          </p>
        )}
        {p.error && <p className="text-xl text-scan">{p.error}</p>}
      </div>
    </section>
  );
}

function Card(p: { title: string; body: string; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 flex-1 flex-col justify-center gap-6 rounded-2xl bg-panel px-[4vw] py-6">
      <h2 className="text-4xl font-semibold">{p.title}</h2>
      <p className="max-w-4xl text-2xl text-muted">{p.body}</p>
      <div className="flex h-[16vh] min-h-24 gap-2">{p.children}</div>
    </section>
  );
}

function TipsView(p: { goal: number; setGoal: (g: number) => void; onStart: () => void; onExport: () => void; canExport: boolean }) {
  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden rounded-2xl bg-panel px-[3vw] py-4">
      <h2 className="text-2xl font-semibold">{t('Before you start')}</h2>
      <ul className="grid min-h-0 flex-1 grid-cols-2 gap-x-8 gap-y-2 text-lg leading-snug">
        {RECORDING_TIPS.map((tip) => (
          <li key={tip} className="flex gap-2">
            <span aria-hidden className="text-accent">
              •
            </span>
            {t(tip)}
          </li>
        ))}
      </ul>
      <div className="flex items-baseline gap-3">
        <h3 className="text-lg font-semibold">{t('Phrases a day')}</h3>
        <span className="text-sm text-muted">{t('We’ll suggest resting after this many')}</span>
      </div>
      <div className="flex h-[9vh] min-h-14 gap-2">
        {DAILY_GOAL_CHOICES.map((g, i) => (
          <Tile key={g} id={`bank-goal-${g}`} label={t('{0} a day', g)} scope={S} group="bank-goal" groupOrder={20} order={i} selected={p.goal === g} onActivate={() => p.setGoal(g)} className="flex-1 text-xl">
            {g}
          </Tile>
        ))}
      </div>
      <div className="flex h-[11vh] min-h-16 gap-2">
        <Tile id="bank-start" label={t('Start recording')} scope={S} group="bank-start" groupOrder={21} order={0} onActivate={p.onStart} className="flex-[2] text-2xl" bg="#2b4a3c">
          {t('Start')}
        </Tile>
        <Tile id="bank-export" label={t('Export all recordings')} scope={S} group="bank-start" groupOrder={21} order={1} disabled={!p.canExport} onActivate={p.onExport} className="flex-1 text-lg">
          <span className="pointer-events-none flex flex-col items-center">
            <span>{t('⤓ Export all recordings')}</span>
            <span className="text-sm font-normal text-muted">{t('WAV files, for safe keeping')}</span>
          </span>
        </Tile>
      </div>
    </section>
  );
}

function TopicsView(p: { focus: string | null; recordedIds: Set<string>; skipped: string[]; onPick: (f: string | null) => void }) {
  const skipped = new Set(p.skipped);
  const count = (id: string) => {
    const all = getContent().prompts.filter((x) => x.category === id && !skipped.has(x.id));
    return t('{0} of {1}', all.filter((x) => p.recordedIds.has(x.id)).length, all.length);
  };
  return (
    <section className="grid min-h-0 flex-1 grid-cols-6 grid-rows-3 gap-2">
      <Tile id="bank-topic-mix" label={t('Today’s mix')} scope={S} group="bank-topics-0" groupOrder={20} order={0} selected={p.focus === null} onActivate={() => p.onPick(null)} className="text-lg">
        <span className="pointer-events-none flex flex-col items-center">
          <span>{t('Today’s mix')}</span>
          <span className="text-sm font-normal text-muted">{t('most useful first')}</span>
        </span>
      </Tile>
      {CATEGORIES.map((c, i) => (
        <Tile
          key={c.id}
          id={`bank-topic-${c.id}`}
          label={t('{0}, {1} recorded', t(c.label), count(c.id))}
          scope={S}
          group={`bank-topics-${Math.floor((i + 1) / 6)}`}
          groupOrder={20 + Math.floor((i + 1) / 6)}
          order={(i + 1) % 6}
          selected={p.focus === c.id}
          onActivate={() => p.onPick(c.id)}
          className="text-lg"
        >
          <span className="pointer-events-none flex flex-col items-center">
            <span>{t(c.label)}</span>
            <span className="text-sm font-normal text-muted">{count(c.id)}</span>
          </span>
        </Tile>
      ))}
    </section>
  );
}

const PAGE = 12;

function RecordingsView(p: { onPlay: (id: string) => void }) {
  const clips = useApp((s) => s.bankClips);
  const [page, setPage] = useState(0);
  const [deleting, setDeleting] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const sorted = [...clips].sort((a, b) => b.createdAt - a.createdAt);
  const pages = Math.max(1, Math.ceil(sorted.length / PAGE));
  const shown = sorted.slice(page * PAGE, page * PAGE + PAGE);
  const confirm = clips.find((c) => c.id === confirmId);

  if (!clips.length) {
    return (
      <section className="flex flex-1 items-center justify-center rounded-2xl bg-panel text-2xl text-muted">{t('Nothing recorded yet. Your recordings will appear here.')}</section>
    );
  }
  return (
    <>
      <section className="grid min-h-0 flex-1 grid-cols-4 grid-rows-3 gap-2">
        {shown.map((c, i) => (
          <Tile
            key={c.id}
            id={`bank-clip-${c.id}`}
            label={deleting ? t('Delete {0}', c.text) : t('Play {0}', c.text)}
            scope={S}
            group={`bank-clips-${Math.floor(i / 4)}`}
            groupOrder={20 + Math.floor(i / 4)}
            order={i % 4}
            selected={c.id === confirmId}
            onActivate={() => (deleting ? setConfirmId(c.id) : p.onPlay(c.id))}
            className="text-lg"
            bg={deleting ? '#4a2a2a' : undefined}
          >
            <span className="pointer-events-none flex flex-col items-center gap-1 px-1">
              <span className="line-clamp-2">
                {deleting ? '🗑 ' : '▶ '}
                {c.text}
              </span>
              <span className="text-sm font-normal text-muted">
                {c.kind === 'yours' ? `${t('own words')} · ` : ''}
                {formatDate(c.createdAt)}
              </span>
            </span>
          </Tile>
        ))}
      </section>
      <div className="flex h-[10vh] min-h-16 gap-2">
        <Tile id="bank-page-prev" label={t('Previous page')} scope={S} group="bank-pages" groupOrder={30} order={0} disabled={page === 0} onActivate={() => setPage(page - 1)} className="w-32 text-2xl">
          ◀
        </Tile>
        <div className="flex flex-1 items-center justify-center rounded-2xl bg-panel text-lg text-muted">
          {t('Page {0} of {1}', page + 1, pages)}
        </div>
        <Tile id="bank-page-next" label={t('Next page')} scope={S} group="bank-pages" groupOrder={30} order={1} disabled={page >= pages - 1} onActivate={() => setPage(page + 1)} className="w-32 text-2xl">
          ▶
        </Tile>
        {/* Deleting needs two steps, and the confirm sits away from the recordings (R-08). */}
        <Tile
          id="bank-delete-mode"
          label={deleting ? t('Stop deleting') : t('Delete recordings')}
          scope={S}
          group="bank-pages"
          groupOrder={30}
          order={2}
          selected={deleting}
          onActivate={() => {
            setDeleting(!deleting);
            setConfirmId(null);
          }}
          className="w-[16vw] text-lg"
        >
          {deleting ? t('Done deleting') : t('Delete…')}
        </Tile>
        {confirm && (
          <Tile
            id="bank-delete-confirm"
            label={t('Yes, delete {0}', confirm.text)}
            scope={S}
            group="bank-pages"
            groupOrder={30}
            order={3}
            onActivate={() => {
              void deleteRecording(confirm.id);
              setConfirmId(null);
            }}
            className="w-[22vw] text-lg"
            bg="#7a2e2e"
          >
            <span className="pointer-events-none line-clamp-2">{t('Yes, delete “{0}”', confirm.text)}</span>
          </Tile>
        )}
      </div>
    </>
  );
}
