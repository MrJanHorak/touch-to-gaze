import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/store';
import { closeMessageBank } from '../state/actions';
import { deleteRecording, exportRecordings, keepRecording, laterPrompt, skipPrompt } from '../state/messageBank';
import { CATEGORIES, PROMPTS, categoryById, type Prompt } from '../messageBank/library';
import { DAILY_GOAL_CHOICES, dayKey, EXTRA_STEP, overallProgress, queue, RECORDING_TIPS, recordedOn, sessionState } from '../messageBank/planner';
import { LEVEL_ADVICE, prepareClip, type LevelReport } from '../messageBank/audio';
import { MicRecorder, micErrorMessage } from '../messageBank/recorder';
import { getClip } from '../storage/db';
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
  const todo = useMemo(() => queue(PROMPTS, recordedIds, progress, focus), [recordedIds, progress, focus]);
  const doneToday = recordedOn(progress, today);
  const state = sessionState(doneToday, goal, extra, todo.length);
  const overall = overallProgress(PROMPTS, recordedIds, progress);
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
      setError('This browser cannot record. Import recordings from a phone or recorder instead.');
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
      setError('That recording could not be read. Try again, or use a .wav or .mp3 file.');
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
      set({ notice: r.linkedButtons ? `Saved. It now plays on ${r.linkedButtons} board button${r.linkedButtons > 1 ? 's' : ''}.` : 'Saved in your voice.' });
      setCustom(null);
      setPrepared(null);
      setPhase('idle');
    } catch {
      setError('Could not save on this device. Storage may be full or blocked.');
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
      const blob = await exportRecordings();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `My voice recordings ${today}.zip`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10_000);
    } catch {
      set({ notice: 'Could not export the recordings.' });
    }
  };

  const busy = phase === 'recording' || phase === 'processing' || phase === 'saving';
  const focusLabel = focus ? (categoryById(focus)?.label ?? 'Topic') : 'Today’s mix';

  return (
    <div className="fixed inset-0 z-40 flex flex-col gap-3 bg-ink p-2" role="dialog" aria-modal="true" aria-label="Message bank">
      <input ref={fileInput} type="file" accept="audio/*,.wav,.mp3,.m4a" className="hidden" onChange={(e) => void onFile(e)} aria-hidden tabIndex={-1} />
      <nav className="flex h-[12vh] min-h-20 gap-2" aria-label="Message bank">
        <Tile id="bank-close" label="Close message bank" scope={S} group="bank-nav" groupOrder={5} order={0} disabled={busy} onActivate={closeMessageBank} className="w-[13vw] min-w-32 text-xl" bg="#2b4a3c">
          ✕ Close
        </Tile>
        <div className="flex min-w-0 flex-1 flex-col justify-center rounded-2xl bg-panel px-4">
          <span className="text-xl font-semibold">Message bank</span>
          <span className="text-sm text-muted">
            Today {doneToday} of {goal} · {overall.recorded} of {overall.total} phrases recorded
          </span>
        </div>
        <Tile id="bank-tips" label="Tips for recording" scope={S} group="bank-nav" groupOrder={5} order={1} disabled={busy} selected={view === 'tips'} onActivate={() => setView(view === 'tips' ? 'record' : 'tips')} className="w-[11vw] min-w-28 text-xl">
          Tips
        </Tile>
        <Tile id="bank-topic" label={`Choose topic, now ${focusLabel}`} scope={S} group="bank-nav" groupOrder={5} order={2} disabled={busy} selected={view === 'topics'} onActivate={() => setView(view === 'topics' ? 'record' : 'topics')} className="w-[17vw] min-w-40 text-lg">
          <span className="pointer-events-none flex flex-col items-center">
            <span>Topic</span>
            <span className="text-sm font-normal text-muted">{focusLabel}</span>
          </span>
        </Tile>
        <Tile id="bank-list" label={`My recordings, ${clips.length}`} scope={S} group="bank-nav" groupOrder={5} order={3} disabled={busy} selected={view === 'recordings'} onActivate={() => setView(view === 'recordings' ? 'record' : 'recordings')} className="w-[15vw] min-w-36 text-lg">
          <span className="pointer-events-none flex flex-col items-center">
            <span>My recordings</span>
            <span className="text-sm font-normal text-muted">{clips.length} saved</span>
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

        {view === 'recordings' && <RecordingsView onPlay={(id) => void getClip(id).then((c) => c && play(c.blob))} />}

        {view === 'record' && (
          <>
            {state.kind === 'rest' && !custom && phase === 'idle' ? (
              <Card
                title={`That’s ${state.today} today. Well done.`}
                body="Rest your voice now: recordings sound best when you’re not tired. Everything is saved, and we’ll carry on next time."
              >
                <Tile id="bank-more" label={`Record ${EXTRA_STEP} more anyway`} scope={S} group="bank-rest" groupOrder={20} order={0} onActivate={() => setExtra(extra + EXTRA_STEP)} className="flex-1 text-xl">
                  Record {EXTRA_STEP} more anyway
                </Tile>
                <Tile id="bank-rest-close" label="Finish for today" scope={S} group="bank-rest" groupOrder={20} order={1} onActivate={closeMessageBank} className="flex-1 text-xl" bg="#2b4a3c">
                  Finish for today
                </Tile>
              </Card>
            ) : !target ? (
              <Card
                title={focus ? `Nothing left in “${focusLabel}”` : 'You’ve been through the whole list'}
                body="Choose another topic, or record your own words: type them on the keyboard first, then come back here."
              >
                <Tile id="bank-all-topics" label="Choose a topic" scope={S} group="bank-done" groupOrder={20} onActivate={() => setView('topics')} className="flex-1 text-xl">
                  Choose a topic
                </Tile>
              </Card>
            ) : (
              <>
                <PromptCard target={target} phase={phase} level={level} seconds={seconds} prepared={prepared} error={error} />
                <div className="flex h-[16vh] min-h-24 gap-2">
                  {phase === 'idle' && (
                    <>
                      <Tile id="bank-rec" label="Record" scope={S} group="bank-act" groupOrder={20} order={0} onActivate={() => void startRecording()} className="flex-[2] text-2xl" bg="#7a2e2e">
                        ● Record
                      </Tile>
                      <Tile id="bank-import" label="Import a recording" scope={S} group="bank-act" groupOrder={20} order={1} onActivate={() => fileInput.current?.click()} className="flex-1 text-xl">
                        Import a file
                      </Tile>
                      {target.prompt && (
                        <>
                          <Tile id="bank-later" label="Later" scope={S} group="bank-act" groupOrder={20} order={2} onActivate={() => void laterPrompt(target.prompt!.id)} className="flex-1 text-xl">
                            Later
                          </Tile>
                          <Tile id="bank-skip" label="Not for me" scope={S} group="bank-act" groupOrder={20} order={3} onActivate={() => void skipPrompt(target.prompt!.id)} className="flex-1 text-xl">
                            Not for me
                          </Tile>
                        </>
                      )}
                      {custom && (
                        <Tile id="bank-custom-cancel" label="Back to the list" scope={S} group="bank-act" groupOrder={20} order={2} onActivate={() => setCustom(null)} className="flex-1 text-xl">
                          Back to the list
                        </Tile>
                      )}
                    </>
                  )}
                  {phase === 'recording' && (
                    <>
                      <Tile id="bank-stop" label="Stop recording" scope={S} group="bank-act" groupOrder={20} order={0} onActivate={() => void stopRecording()} className="flex-[2] text-2xl" bg="#7a2e2e">
                        ■ Stop
                      </Tile>
                      <Tile id="bank-rec-cancel" label="Cancel recording" scope={S} group="bank-act" groupOrder={20} order={1} onActivate={cancelRecording} className="flex-1 text-xl">
                        Cancel
                      </Tile>
                    </>
                  )}
                  {(phase === 'processing' || phase === 'saving') && <div className="flex flex-1 items-center justify-center rounded-2xl bg-panel text-xl text-muted">{phase === 'saving' ? 'Saving…' : 'Getting it ready…'}</div>}
                  {phase === 'preview' && prepared && (
                    <>
                      <Tile id="bank-keep" label="Keep this recording" scope={S} group="bank-act" groupOrder={20} order={0} onActivate={() => void keep()} className="flex-[2] text-2xl" bg="#2b4a3c">
                        ✓ Keep
                      </Tile>
                      <Tile id="bank-listen" label="Listen" scope={S} group="bank-act" groupOrder={20} order={1} onActivate={() => play(prepared.wav)} className="flex-1 text-xl">
                        ▶ Listen
                      </Tile>
                      <Tile id="bank-again" label="Record again" scope={S} group="bank-act" groupOrder={20} order={2} onActivate={() => void startRecording()} className="flex-1 text-xl">
                        ↻ Again
                      </Tile>
                      <Tile id="bank-discard" label="Discard" scope={S} group="bank-act" groupOrder={20} order={3} onActivate={discard} className="flex-1 text-xl">
                        Discard
                      </Tile>
                    </>
                  )}
                </div>
                {phase === 'idle' && !custom && (
                  <div className="flex h-[9vh] min-h-16 gap-2">
                    <Tile
                      id="bank-own"
                      label={utterance ? `Record your own words: ${utterance}` : 'Record your own words: type them on the keyboard first'}
                      scope={S}
                      group="bank-own"
                      groupOrder={21}
                      disabled={!utterance}
                      onActivate={() => setCustom({ text: utterance, kind: 'say' })}
                      className="flex-1 text-lg"
                    >
                      <span className="pointer-events-none truncate px-2">
                        {utterance ? `＋ Record your own words: “${utterance}”` : '＋ Your own words: type them on the keyboard first, then come back'}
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
  const advice = p.prepared ? LEVEL_ADVICE[p.prepared.level.verdict] : '';
  return (
    <section className="flex min-h-0 flex-1 flex-col justify-center gap-3 rounded-2xl bg-panel px-[4vw] py-4" aria-live="polite">
      <p className="text-lg text-muted">
        {cat ? cat.label : 'Your own words'}
        {cat && <span className="ml-3 text-base">· {cat.about}</span>}
      </p>
      {target.kind === 'yours' && <p className="text-xl text-accent">In your own words:</p>}
      <p className="text-[clamp(2rem,5vw,4.5rem)] font-semibold leading-tight">{target.text}</p>
      {target.prompt?.hint && <p className="text-xl text-muted">{target.prompt.hint}</p>}
      <div className="min-h-10">
        {p.phase === 'recording' && (
          <div className="flex items-center gap-4 text-xl" role="status">
            <span className="flex items-center gap-2 font-semibold text-[#e06c6c]">
              <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-[#e06c6c]" aria-hidden /> Recording {p.seconds}s
            </span>
            <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink" aria-hidden>
              <span className="block h-full bg-accent transition-[width] duration-75" style={{ width: `${Math.round(p.level * 100)}%` }} />
            </span>
          </div>
        )}
        {p.phase === 'preview' && p.prepared && (
          <p className="text-xl">
            {advice ? <span className="text-scan">{advice}</span> : <span className="text-accent">Sounds good. Keep it, or try again.</span>}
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
      <h2 className="text-2xl font-semibold">Before you start</h2>
      <ul className="grid min-h-0 flex-1 grid-cols-2 gap-x-8 gap-y-2 text-lg leading-snug">
        {RECORDING_TIPS.map((t) => (
          <li key={t} className="flex gap-2">
            <span aria-hidden className="text-accent">
              •
            </span>
            {t}
          </li>
        ))}
      </ul>
      <div className="flex items-baseline gap-3">
        <h3 className="text-lg font-semibold">Phrases a day</h3>
        <span className="text-sm text-muted">We’ll suggest resting after this many</span>
      </div>
      <div className="flex h-[9vh] min-h-14 gap-2">
        {DAILY_GOAL_CHOICES.map((g, i) => (
          <Tile key={g} id={`bank-goal-${g}`} label={`${g} a day`} scope={S} group="bank-goal" groupOrder={20} order={i} selected={p.goal === g} onActivate={() => p.setGoal(g)} className="flex-1 text-xl">
            {g}
          </Tile>
        ))}
      </div>
      <div className="flex h-[11vh] min-h-16 gap-2">
        <Tile id="bank-start" label="Start recording" scope={S} group="bank-start" groupOrder={21} order={0} onActivate={p.onStart} className="flex-[2] text-2xl" bg="#2b4a3c">
          Start
        </Tile>
        <Tile id="bank-export" label="Export all recordings" scope={S} group="bank-start" groupOrder={21} order={1} disabled={!p.canExport} onActivate={p.onExport} className="flex-1 text-lg">
          <span className="pointer-events-none flex flex-col items-center">
            <span>⤓ Export all recordings</span>
            <span className="text-sm font-normal text-muted">WAV files, for safe keeping</span>
          </span>
        </Tile>
      </div>
    </section>
  );
}

function TopicsView(p: { focus: string | null; recordedIds: Set<string>; skipped: string[]; onPick: (f: string | null) => void }) {
  const skipped = new Set(p.skipped);
  const count = (id: string) => {
    const all = PROMPTS.filter((x) => x.category === id && !skipped.has(x.id));
    return `${all.filter((x) => p.recordedIds.has(x.id)).length} of ${all.length}`;
  };
  return (
    <section className="grid min-h-0 flex-1 grid-cols-6 grid-rows-3 gap-2">
      <Tile id="bank-topic-mix" label="Today’s mix" scope={S} group="bank-topics-0" groupOrder={20} order={0} selected={p.focus === null} onActivate={() => p.onPick(null)} className="text-lg">
        <span className="pointer-events-none flex flex-col items-center">
          <span>Today’s mix</span>
          <span className="text-sm font-normal text-muted">most useful first</span>
        </span>
      </Tile>
      {CATEGORIES.map((c, i) => (
        <Tile
          key={c.id}
          id={`bank-topic-${c.id}`}
          label={`${c.label}, ${count(c.id)} recorded`}
          scope={S}
          group={`bank-topics-${Math.floor((i + 1) / 6)}`}
          groupOrder={20 + Math.floor((i + 1) / 6)}
          order={(i + 1) % 6}
          selected={p.focus === c.id}
          onActivate={() => p.onPick(c.id)}
          className="text-lg"
        >
          <span className="pointer-events-none flex flex-col items-center">
            <span>{c.label}</span>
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
      <section className="flex flex-1 items-center justify-center rounded-2xl bg-panel text-2xl text-muted">Nothing recorded yet. Your recordings will appear here.</section>
    );
  }
  return (
    <>
      <section className="grid min-h-0 flex-1 grid-cols-4 grid-rows-3 gap-2">
        {shown.map((c, i) => (
          <Tile
            key={c.id}
            id={`bank-clip-${c.id}`}
            label={deleting ? `Delete ${c.text}` : `Play ${c.text}`}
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
                {c.kind === 'yours' ? 'own words · ' : ''}
                {new Date(c.createdAt).toLocaleDateString()}
              </span>
            </span>
          </Tile>
        ))}
      </section>
      <div className="flex h-[10vh] min-h-16 gap-2">
        <Tile id="bank-page-prev" label="Previous page" scope={S} group="bank-pages" groupOrder={30} order={0} disabled={page === 0} onActivate={() => setPage(page - 1)} className="w-32 text-2xl">
          ◀
        </Tile>
        <div className="flex flex-1 items-center justify-center rounded-2xl bg-panel text-lg text-muted">
          Page {page + 1} of {pages}
        </div>
        <Tile id="bank-page-next" label="Next page" scope={S} group="bank-pages" groupOrder={30} order={1} disabled={page >= pages - 1} onActivate={() => setPage(page + 1)} className="w-32 text-2xl">
          ▶
        </Tile>
        {/* Deleting needs two steps, and the confirm sits away from the recordings (R-08). */}
        <Tile
          id="bank-delete-mode"
          label={deleting ? 'Stop deleting' : 'Delete recordings'}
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
          {deleting ? 'Done deleting' : 'Delete…'}
        </Tile>
        {confirm && (
          <Tile
            id="bank-delete-confirm"
            label={`Yes, delete ${confirm.text}`}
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
            <span className="pointer-events-none line-clamp-2">Yes, delete “{confirm.text}”</span>
          </Tile>
        )}
      </div>
    </>
  );
}
