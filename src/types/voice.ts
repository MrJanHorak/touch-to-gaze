/**
 * Bring-Your-Own-Voice abstraction. The VoiceManager picks an engine and falls
 * back down the chain (cloud → local wasm → web speech) when one is unavailable.
 */

export type VoiceEngineId = 'webspeech' | 'local-wasm' | 'elevenlabs-byok' | 'message-bank';

export interface SpeakOptions {
  /** 0–1 */
  volume: number;
  /** 0.5–2 */
  rate: number;
  signal?: AbortSignal;
  /** Language to speak, e.g. "de-AT"; the app's language if absent. */
  lang?: string;
}

export interface VoiceEngine {
  readonly id: VoiceEngineId;
  readonly label: string;
  /** True when this engine needs the network (auto-fallback when offline). */
  readonly requiresNetwork: boolean;
  isAvailable(): boolean | Promise<boolean>;
  /** Resolves when playback ends or is aborted. */
  speak(text: string, opts: SpeakOptions): Promise<void>;
  stop(): void;
}

/** A personal recording in the message bank (IndexedDB). */
export interface MessageClip {
  id: string;
  label: string;
  blob: Blob;
  mimeType: string;
  durationMs?: number;
  createdAt: number;
  /** The words spoken, so typed messages and board buttons can find it (D-015). */
  text?: string;
  /** Library prompt it answers, if any. */
  promptId?: string;
  /** Other wordings it can stand in for. */
  match?: string[];
  category?: string;
  /** 'yours' = the person's own words for a prompt: kept and playable, but not matched to typed text. */
  kind?: 'say' | 'yours';
  /**
   * Recorded in the app, or imported from a handheld recorder or phone. 'shared' came with
   * someone's board, so it may be another person's voice: never shown as "my voice" and
   * never used to make the person's voice.
   */
  source?: 'recorded' | 'imported' | 'shared';
}
