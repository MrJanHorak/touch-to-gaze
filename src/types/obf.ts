/**
 * Open Board Format (open-board-0.1) types.
 * Spec: https://www.openboardformat.org/docs
 *
 * Only fields we read or write are typed strictly; unknown `ext_*` fields are
 * preserved on round-trip so boards stay portable and vendor-neutral.
 */

export const OBF_FORMAT = 'open-board-0.1' as const;

/** Spec-defined actions. Custom actions must be prefixed with `+` (append text) or `ext_`. */
export type ObfSpecAction = ':space' | ':home' | ':speak' | ':clear' | ':backspace' | ':shift' | ':capitalize' | ':lowercase';

/** App-specific actions, namespaced per the spec's `ext_` rule. */
export type TtgAction = 'ext_ttg_snooze' | 'ext_ttg_back' | 'ext_ttg_settings' | 'ext_ttg_message_bank';

export type ObfAction = ObfSpecAction | TtgAction | `+${string}` | `ext_${string}`;

export interface ObfLoadBoard {
  id?: string;
  name?: string;
  /** Relative path inside an .obz archive. */
  path?: string;
  url?: string;
  data_url?: string;
}

export interface ObfButton {
  id: string;
  label?: string;
  /** Text spoken/added instead of `label` when present. */
  vocalization?: string;
  image_id?: string;
  sound_id?: string;
  background_color?: string;
  border_color?: string;
  load_board?: ObfLoadBoard;
  action?: ObfAction;
  actions?: ObfAction[];
  hidden?: boolean;
  /** The person chose this button's recording (or none): automatic linking leaves it alone (D-027). */
  ext_ttg_clip_chosen?: boolean;
  [ext: `ext_${string}`]: unknown;
}

export interface ObfGrid {
  rows: number;
  columns: number;
  /** rows × columns matrix of button ids (null = empty cell). */
  order: (string | null)[][];
}

export interface ObfImage {
  id: string;
  url?: string;
  data?: string;
  content_type?: string;
  width?: number;
  height?: number;
  path?: string;
  [ext: `ext_${string}`]: unknown;
}

export interface ObfSound {
  id: string;
  url?: string;
  data?: string;
  content_type?: string;
  duration?: number;
  path?: string;
  /** Points at a clip stored in this app's IndexedDB message bank. */
  ext_ttg_clip_id?: string;
  [ext: `ext_${string}`]: unknown;
}

export interface ObfBoard {
  format: typeof OBF_FORMAT;
  id: string;
  locale?: string;
  name?: string;
  description_html?: string;
  url?: string;
  license?: Record<string, string>;
  buttons: ObfButton[];
  grid: ObfGrid;
  images: ObfImage[];
  sounds: ObfSound[];
  /** Tiles add their words to the message instead of speaking at once: for boards of sentence parts (D-018, D-033). */
  ext_ttg_tiles_to_message?: boolean;
  [ext: `ext_${string}`]: unknown;
}

/** manifest.json inside an .obz archive. */
export interface ObzManifest {
  format: typeof OBF_FORMAT;
  root: string;
  paths: {
    boards: Record<string, string>;
    images?: Record<string, string>;
    sounds?: Record<string, string>;
  };
}
