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
}
