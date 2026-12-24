import { msg, t } from '../i18n';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../state/store';
import {
  bankSpeechMs,
  closeVoiceStudio,
  discardTriedVoice,
  keepVoice,
  previewVoice,
  sampleFromAudio,
  sampleFromRecordings,
  setLegacyWish,
  studioToMessageBank,
  tryVoice,
  type VoiceSample,
} from '../state/voiceActions';
import { voice } from '../voice/VoiceManager';
import { REFERENCE_MIN_MS } from '../voice/offlineVoiceModel';
import { encodeWav } from '../messageBank/audio';
import { MicRecorder, micErrorMessage } from '../messageBank/recorder';
import { LEGACY_WISH_LABELS, type LegacyVoiceWish } from '../types/settings';
import type { VoiceConsentBy } from '../storage/db';
import { Tile } from './Tile';

/**
 * "Make my voice" (R-21, R-22, D-023): one calm step at a time, for the person or a
 * helper. Consent first; then a sample; then listen to the real voice next to the
 * new one before anything is kept. Ends with the person's wishes for their voice
 * after their death. Every control is a large Tile (no touch traps).
 */

type Step = 'consent' | 'source' | 'reading' | 'making' | 'compare' | 'wishes' | 'done';

const S = 'voice' as const;

/** Original text, about 15–20 s read aloud, with a natural mix of sounds. */
export const READING_PASSAGE =
  msg('The sun came up over the hills this morning, and the kitchen smelled of fresh coffee. I sat by the window, read a few pages of my book, and called an old friend, just to hear how she was doing. We laughed about the summer we got lost on the way to the lake.');

const COMPARE_LINE = msg('Hello, it’s me. Thank you for being here with me today.');

const CONSENT_CHOICES: { by: VoiceConsentBy; label: string; sub: string }[] = [
  { by: 'self', label: msg('I am choosing this for myself'), sub: msg('It is my voice and my choice') },
  { by: 'helper-with-permission', label: msg('I am helping, and they said yes'), sub: msg('They agreed to this today') },
  { by: 'earlier-wishes', label: msg('They asked for this earlier'), sub: msg('Following wishes they gave before') },
];

export function VoiceStudio() {
  const studio = useApp((s) => s.voiceStudio);
  if (!studio) return null;
  return <Studio start={studio.start} />;
}

function Studio({ start }: { start: 'consent' | 'wishes' }) {
  const ov = useApp((s) => s.offlineVoice);
  const wish = useApp((s) => s.settings.legacyVoiceWish);
  const bankClips = useApp((s) => s.bankClips);
  const bankMs = useMemo(() => bankSpeechMs(bankClips), [bankClips]);
  const [step, setStep] = useState<Step>(start);
  const [consent, setConsent] = useState<VoiceConsentBy>('self');
  const [sample, setSample] = useState<VoiceSample | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(true);
  const [recording, setRecording] = useState(false);
  const [level, setLevel] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const recorder = useRef<MicRecorder | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const stopPlayback = () => {
    audio.current?.pause();
    audio.current = null;
    voice.stop();
  };

  // Leaving the screen: stop the microphone and sound; a voice that was only tried is let go.
  useEffect(
    () => () => {
      recorder.current?.cancel();
      audio.current?.pause();
      void discardTriedVoice(); // a voice only tried is let go
    },
    [],
  );

  useEffect(() => {
    if (!recording) return;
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
  }, [recording]);

  const close = (section: 'voice' | 'privacy' = 'voice') => {
    stopPlayback();
    void closeVoiceStudio(section);
  };

  /** Make the voice from a sample and go to "listen and compare". */
  const make = async (got: { ok: true; value: VoiceSample } | { ok: false; message: string }, back: Step) => {
    if (!got.ok) {
      setError(got.message);
      setStep(back);
      return;
    }
    setError(null);
    setSample(got.value);
    setStep('making');
    const ok = await tryVoice(got.value);
    if (!ok) {
      const st = voice.offline.getState().status;
      setError(st === 'not-installed' ? t('The offline voice is not installed on this computer yet. A helper runs “npm run voice-model” once.') : t('Could not make the voice. Please try again, or try another recording.'));
      setStep(back);
      return;
    }
    setStep('compare');
    void previewVoice(t(COMPARE_LINE));
  };

  const fromRecordings = async () => {
    setStep('making');
    await make(await sampleFromRecordings(), 'source');
  };

  const startReading = async () => {
    setError(null);
    if (!MicRecorder.supported()) {
      setError(t('This browser cannot record. Use one of the other ways instead.'));
      return;
    }
    try {
      const r = new MicRecorder();
      recorder.current = r;
      await r.start();
      setSeconds(0);
      setRecording(true);
    } catch (err) {
      recorder.current = null;
      setError(micErrorMessage(err));
    }
  };

  const stopReading = async () => {
    const r = recorder.current;
    recorder.current = null;
    setRecording(false);
    if (!r) return;
    const blob = await r.stop();
    await make(await sampleFromAudio(blob, 'reading'), 'reading');
  };

  const cancelReading = () => {
    recorder.current?.cancel();
    recorder.current = null;
    setRecording(false);
    setStep('source');
  };

  const onFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setStep('making');
    await make(await sampleFromAudio(f, 'file', f.name.replace(/\.[^.]+$/, '') || t('My voice')), 'source');
  };

  const playReal = () => {
    if (!sample) return;
    stopPlayback();
    const a = new Audio(URL.createObjectURL(new Blob([encodeWav(sample.sample, sample.rate)], { type: 'audio/wav' })));
    a.onended = () => URL.revokeObjectURL(a.src);
    audio.current = a;
    void a.play().catch(() => {});
  };

  const playNew = () => {
    stopPlayback();
    void previewVoice(t(COMPARE_LINE));
  };

  const keep = async () => {
    if (!sample) return;
    stopPlayback();
    setSaved(await keepVoice(sample, consent));
    setStep(wish ? 'done' : 'wishes');
  };

  const tryAnother = async () => {
    stopPlayback();
    setSample(null);
    await discardTriedVoice();
    setStep('source');
  };

  const chooseWish = (w: LegacyVoiceWish) => {
    setLegacyWish(w);
    if (start === 'wishes') close('privacy');
    else setStep('done');
  };

  const enough = bankMs >= REFERENCE_MIN_MS;
  const installed = ov.status !== 'not-installed';
  const firstTime = ov.encoderBytes && !ov.personalReady ? t(' The first time, about {0} MB more is set up.', Math.round(ov.encoderBytes / 1e6)) : '';
  const busy = step === 'making' || recording;
  const title = start === 'wishes' ? t('My voice, later') : t('Make my voice');

  return (
    <div className="fixed inset-0 z-40 flex flex-col gap-3 bg-ink p-2" role="dialog" aria-modal="true" aria-label={title}>
      <input ref={fileRef} type="file" accept="audio/*,video/*" className="hidden" onChange={(e) => void onFile(e)} aria-hidden tabIndex={-1} />
      <nav className="flex h-[12vh] min-h-20 gap-2" aria-label={title}>
        <Tile id="voice-studio-close" label={step === 'compare' ? t('Close without keeping') : t('Close')} scope={S} group="vs-nav" groupOrder={5} order={0} disabled={busy} onActivate={() => close(start === 'wishes' ? 'privacy' : 'voice')} className="w-[13vw] min-w-32 text-xl" bg="#2b4a3c">
          {t('✕ Close')}
        </Tile>
        <div className="flex min-w-0 flex-1 flex-col justify-center rounded-2xl bg-panel px-4">
          <span className="text-xl font-semibold">{title}</span>
          <span className="text-sm text-muted">{t('Everything happens on this device. Nothing is uploaded.')}</span>
        </div>
      </nav>

      <div className="flex min-h-0 flex-1 flex-col gap-3" aria-live="polite">
        {step === 'consent' && (
          <Card
            title={t('A voice that sounds like you')}
            body={t('From a few seconds of your own speech, this device can learn to speak in your voice. It is made here, kept here, and you can remove it at any time. Only make it if you want it.{0}', firstTime)}
            note={t('Who is choosing this?')}
          >
            {CONSENT_CHOICES.map((c, i) => (
              <Tile key={c.by} id={`vs-consent-${c.by}`} label={t(c.label)} scope={S} group="vs-consent" groupOrder={20} order={i} onActivate={() => { setConsent(c.by); setStep('source'); }} className="flex-1 text-xl">
                <span className="pointer-events-none flex flex-col items-center px-2">
                  <span>{t(c.label)}</span>
                  <span className="text-base font-normal text-muted">{t(c.sub)}</span>
                </span>
              </Tile>
            ))}
            <Tile id="vs-consent-no" label={t('Not now')} scope={S} group="vs-consent" groupOrder={20} order={3} onActivate={() => close()} className="w-[16vw] min-w-36 text-xl">
              {t('Not now')}
            </Tile>
          </Card>
        )}

        {step === 'source' && (
          <Card
            title={t('Where should your voice come from?')}
            body={t('Use speech from when your voice was clearest. A quiet room and only one person speaking work best. About 15 seconds is enough.')}
            note={error ?? (!installed ? t('The offline voice is not installed on this computer yet. A helper runs “npm run voice-model” once.') : undefined)}
            warn={!!error || !installed}
          >
            <Tile id="vs-src-read" label={t('Read a short passage now, usually sounds best')} scope={S} group="vs-src" groupOrder={20} order={0} disabled={!installed} onActivate={() => { setError(null); setStep('reading'); }} className="flex-1 text-xl">
              <span className="pointer-events-none flex flex-col items-center px-2">
                <span>{t('📖 Read a short passage now')}</span>
                <span className="text-base font-normal text-muted">{t('Usually sounds best · about 20 s')}</span>
              </span>
            </Tile>
            <Tile id="vs-src-bank" label={enough ? t('From my recordings') : t('From my recordings: record a few more first')} scope={S} group="vs-src" groupOrder={20} order={1} disabled={!installed || !enough} onActivate={() => void fromRecordings()} className="flex-1 text-xl">
              <span className="pointer-events-none flex flex-col items-center px-2">
                <span>{t('🎙 From my recordings')}</span>
                <span className="text-base font-normal text-muted">{enough ? t('Uses the earliest {0} s', Math.round(Math.min(bankMs, 15000) / 1000)) : t('{0} of {1} s recorded', Math.round(bankMs / 1000), REFERENCE_MIN_MS / 1000)}</span>
              </span>
            </Tile>
            {/* A file picker only opens from a real tap or click, so this is for a helper. */}
            <Tile id="vs-src-file" label={t('Use an old video or voicemail (helper)')} scope={S} group="vs-src" groupOrder={20} order={2} disabled={!installed} onActivate={() => fileRef.current?.click()} className="flex-1 text-xl">
              <span className="pointer-events-none flex flex-col items-center px-2">
                <span>{t('📂 An old video or voicemail')}</span>
                <span className="text-base font-normal text-muted">{t('For a helper to choose')}</span>
              </span>
            </Tile>
            {!enough && (
              <Tile id="vs-src-record-more" label={t('Record phrases in the message bank')} scope={S} group="vs-src" groupOrder={20} order={3} onActivate={() => void studioToMessageBank()} className="w-[16vw] min-w-36 text-lg">
                {t('Record phrases ▸')}
              </Tile>
            )}
          </Card>
        )}

        {step === 'reading' && (
          <section className="flex min-h-0 flex-1 flex-col justify-center gap-4 rounded-2xl bg-panel px-[4vw] py-4">
            <p className="text-xl text-muted">{t('Read this in your everyday voice, as if talking to a friend. Mistakes are fine; just carry on.')}</p>
            <p className="text-[clamp(1.6rem,3.2vw,3rem)] font-medium leading-snug">{t(READING_PASSAGE)}</p>
            <div className="min-h-10">
              {recording && (
                <div className="flex items-center gap-4 text-xl" role="status">
                  <span className="flex items-center gap-2 font-semibold text-[#e06c6c]">
                    <span className="inline-block h-4 w-4 animate-pulse rounded-full bg-[#e06c6c]" aria-hidden /> {t('Recording')} {seconds}s
                  </span>
                  <span className="h-3 flex-1 overflow-hidden rounded-full bg-ink" aria-hidden>
                    <span className="block h-full bg-accent transition-[width] duration-75" style={{ width: `${Math.round(level * 100)}%` }} />
                  </span>
                </div>
              )}
              {error && <p className="text-xl text-scan">{error}</p>}
            </div>
            <div className="flex h-[16vh] min-h-24 gap-2">
              {recording ? (
                <>
                  <Tile id="vs-read-stop" label={t('Stop, I have finished')} scope={S} group="vs-read" groupOrder={20} order={0} onActivate={() => void stopReading()} className="flex-[2] text-2xl" bg="#7a2e2e">
                    {t('■ Finished')}
                  </Tile>
                  <Tile id="vs-read-cancel" label={t('Cancel recording')} scope={S} group="vs-read" groupOrder={20} order={1} onActivate={cancelReading} className="flex-1 text-xl">
                    {t('Cancel')}
                  </Tile>
                </>
              ) : (
                <>
                  <Tile id="vs-read-start" label={t('Start recording')} scope={S} group="vs-read" groupOrder={20} order={0} onActivate={() => void startReading()} className="flex-[2] text-2xl" bg="#7a2e2e">
                    {t('● Start')}
                  </Tile>
                  <Tile id="vs-read-back" label={t('Back')} scope={S} group="vs-read" groupOrder={20} order={1} onActivate={() => { setError(null); setStep('source'); }} className="flex-1 text-xl">
                    {t('Back')}
                  </Tile>
                </>
              )}
            </div>
          </section>
        )}

        {step === 'making' && (
          <section className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 rounded-2xl bg-panel px-[4vw]" role="status">
            <p className="text-4xl font-semibold">{t('Making your voice…')}</p>
            <p className="text-2xl text-muted">
              {ov.status === 'loading' && ov.progress !== null ? t('Getting the offline voice ready: {0}%', Math.round(ov.progress * 100)) : t('This takes a few moments. You can rest your eyes.')}
            </p>
          </section>
        )}

        {step === 'compare' && (
          <Card title={t('Listen and compare')} body={t('Play your real voice, then the new voice. Keep it only if it feels like you. You can always try another recording.')}>
            <Tile id="vs-cmp-real" label={t('Play my real voice')} scope={S} group="vs-cmp" groupOrder={20} order={0} onActivate={playReal} className="flex-1 text-xl">
              {t('▶ My real voice')}
            </Tile>
            <Tile id="vs-cmp-new" label={t('Play the new voice')} scope={S} group="vs-cmp" groupOrder={20} order={1} onActivate={playNew} className="flex-1 text-xl">
              {t('▶ The new voice')}
            </Tile>
            <Tile id="vs-cmp-keep" label={t('Keep this voice')} scope={S} group="vs-cmp" groupOrder={20} order={2} onActivate={() => void keep()} className="flex-[1.3] text-2xl" bg="#2b4a3c">
              {t('✓ Keep it')}
            </Tile>
            <Tile id="vs-cmp-again" label={t('Try another recording')} scope={S} group="vs-cmp" groupOrder={20} order={3} onActivate={() => void tryAnother()} className="flex-1 text-xl">
              {t('↻ Try another')}
            </Tile>
          </Card>
        )}

        {step === 'wishes' && (
          <Card
            title={t('Later on, what should happen to your voice?')}
            body={t('This is a note of your wishes for your family; the app keeps it with your voice and never acts on it by itself. You can change it at any time in Settings → Privacy.')}
            note={wish ? t('Now: {0}', t(LEGACY_WISH_LABELS[wish])) : undefined}
          >
            {(Object.keys(LEGACY_WISH_LABELS) as LegacyVoiceWish[]).map((w, i) => (
              <Tile key={w} id={`vs-wish-${w}`} label={t(LEGACY_WISH_LABELS[w])} scope={S} group="vs-wish" groupOrder={20} order={i} selected={wish === w} onActivate={() => chooseWish(w)} className="flex-1 text-lg">
                <span className="pointer-events-none px-2">{t(LEGACY_WISH_LABELS[w])}</span>
              </Tile>
            ))}
          </Card>
        )}

        {step === 'done' && (
          <Card
            title={saved ? t('Your voice is ready') : t('Your voice works, but could not be saved')}
            body={
              saved
                ? t('It speaks everything you type and choose. Common phrases are now being prepared in your voice, so they play instantly.')
                : t('It will work until the app is closed. This device may be out of space: ask a helper to free some, then make the voice again. Any voice you saved before is still safe.')
            }
          >
            <Tile id="vs-done-test" label={t('Hear my voice')} scope={S} group="vs-done" groupOrder={20} order={0} onActivate={() => void voice.say(t('Hello, this is my voice. I am glad you are here.'))} className="flex-1 text-xl">
              {t('🔊 Hear it')}
            </Tile>
            <Tile id="vs-done-close" label={t('Done')} scope={S} group="vs-done" groupOrder={20} order={1} onActivate={() => close()} className="flex-1 text-2xl" bg="#2b4a3c">
              {t('Done')}
            </Tile>
          </Card>
        )}
      </div>
    </div>
  );
}

function Card(p: { title: string; body: string; note?: string; warn?: boolean; children: React.ReactNode }) {
  return (
    <section className="flex min-h-0 flex-1 flex-col justify-center gap-5 rounded-2xl bg-panel px-[4vw] py-6">
      <h2 className="text-4xl font-semibold">{p.title}</h2>
      <p className="max-w-5xl text-2xl text-muted">{p.body}</p>
      {p.note && <p className={`text-xl ${p.warn ? 'text-scan' : 'text-accent'}`}>{p.note}</p>}
      <div className="flex h-[18vh] min-h-28 gap-2">{p.children}</div>
    </section>
  );
}
