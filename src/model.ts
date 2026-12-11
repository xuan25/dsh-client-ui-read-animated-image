/**
 * Pure derivation for the read_animated_image GUI row, mirroring the host
 * read_image row's model chain so both rows derive identically from the
 * same tool blocks:
 *
 * - `imageCardModel` mirrors the host image-card gate in the same order:
 *   settled result only; the tool-name check on the parsed call head; the
 *   persisted metadata path with the nested-call argument fallback; the
 *   content-shape validation; envelope presence. One shape delta: the host
 *   wraps each reference as `{ attachment: ref }` for its two-arm gallery
 *   (preview vs. attachment); this row's gallery is attachment-only, so
 *   the references pass through unwrapped.
 * - `rowChromeModel` mirrors the host tool-row model for the read variant
 *   (summary, openable filePath, state, output, errorSummary). The host
 *   reads its enriched argument view; this row receives the wire block, so
 *   the mirror parses `argsRaw` once -- a successful JSON.parse stands in
 *   for `args.complete` -- and takes the call identity from the
 *   dispatcher contract instead of `block.callId`.
 *
 * The deviation the earlier revision carried (an errored or unfinished
 * result still yielding a minimal running model) is removed: the host
 * declines the card for an errored result and shows the flattened output
 * in the fallback card, and this mirror does the same. No DOM dependency,
 * so the selftest exercises it directly against fixture blocks.
 * @module dsh-client-ui-read-animated-image/src/model
 */

/** The wire tool name this row serves (the keyed-slot dispatch value). */
export const TOOL_NAME = 'read_animated_image';

/**
 * Mirrors the host image-envelope shape: a path trunk, an image type, and a
 * single content line. The host pattern is internal to its bundle, so the
 * shape is mirrored here and proven against the core plugin's envelope by
 * the derivation tests; no looser variant is allowed.
 */
const ENVELOPE = /^<path>[^\n]*<\/path>\n<type>image<\/type>\n<content>\n[\s\S]*\n<\/content>$/u;

/** Media types a durable image block may claim; anything else declines. */
const IMAGE_MEDIA_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

/**
 * Local structural mirror of the persisted attachment reference: the
 * consumed subset of the dsh-attachment ImageAttachmentRef. The host type is
 * not resolvable in this package's scope, so the wire boundary narrows every
 * field at runtime instead of trusting it.
 */
export interface AnimatedImageRef {
  /** Opaque provider-owned attachment id. */
  attachmentId: string;
  /** Media type reported by the attachment reference. */
  mediaType: string;
  /** Stored byte size. */
  bytes: number;
  /** Stored width in pixels. */
  width: number;
  /** Stored height in pixels. */
  height: number;
  /** Presentation-only name, when the store recorded one. */
  name?: string;
  /** Original dimensions, when storage downscaled the image. */
  originalDimensions?: { width: number; height: number };
}

/** Local structural mirror of a content block (text or image arm). */
export interface ContentBlockLike {
  /** Wire block type; only text and image are consumed. */
  type: string;
  /** Text payload, when the block is a text block. */
  text?: string;
  /** Attachment payload, when the block is an image block. */
  attachment?: unknown;
}

/**
 * Local structural mirror of the tool blocks the dispatcher supplies: the
 * settled result (kind-bearing, with call head backfill, content, and meta)
 * plus the streaming heads (name and argsRaw directly on the block).
 */
export interface ToolBlockLike {
  /** Present on settled result nodes only. */
  kind?: string;
  /** Streaming head phase; absent on settled nodes. */
  phase?: string;
  /** Wire tool name carried directly by a streaming head. */
  name?: string;
  /** Raw argument JSON carried directly by a streaming head. */
  argsRaw?: string;
  /** Backfilled call head on a settled result; null when truncated away. */
  call?: { name: string; argsRaw: string } | null;
  /** Settled result content blocks. */
  content?: readonly ContentBlockLike[];
  /** Settled error flag. */
  isError?: boolean;
  /** Settled execution error; carries the wire name/code this row flattens. */
  error?: { name?: string; code?: string };
  /** Persisted presentation metadata, defensively typed. */
  meta?: unknown;
  /** Parent call id for a nested dispatch result; absent on a root result. */
  parentCallId?: string;
}

/** The image card: the openable path, the gallery references, and extras. */
export interface ImageCard {
  /** The path the row offers to open (persisted or argument-derived). */
  path: string;
  /** Validated durable image references, in content order. */
  images: readonly AnimatedImageRef[];
  /** Non-envelope text blocks flattened for the model-facing trail. */
  extraText: string | null;
}

/** Row states, mirroring the host tool-row state set. */
export type RowState = 'preparing' | 'running' | 'stopped' | 'error' | 'ok';

/**
 * The row chrome model: the read-variant subset of the host tool-row model.
 * The host also derives a variant and a title key; this row is keyed to one
 * tool and one title, so neither is part of the mirror.
 */
export interface RowChrome {
  /** Collapsed summary text (empty while preparing). */
  summary: string;
  /** Openable absolute-or-relative path, when the row offers one. */
  filePath: string | undefined;
  /** Derived row state. */
  state: RowState;
  /** Flattened result text for the fallback card, when settled. */
  output: string | null;
  /** First line of the output for the error header, when errored. */
  errorSummary: string | null;
}

/** A positive finite integer, for defensive narrowing of wire dimensions. */
function positiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/** Read the persisted path trunk out of the metadata bag, defensively. */
function imageMeta(meta: unknown): { path: string } | null {
  if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) return null;
  const path = (meta as { path?: unknown }).path;
  return typeof path === 'string' && path !== '' ? { path } : null;
}

/**
 * Validate the settled content into durable image references, mirroring the
 * host's reference gate: non-object parts are skipped, every image block
 * must carry a claimable media type and a well-formed attachment object
 * (a malformed one declines the whole gallery rather than rendering a
 * partial one), and a content set with no valid image block yields null.
 */
function imageReferences(content: readonly ContentBlockLike[]): readonly AnimatedImageRef[] | null {
  const refs: AnimatedImageRef[] = [];
  for (const part of content) {
    if (typeof part !== 'object' || part === null) continue;
    const { type, attachment } = part;
    if (type !== 'image') continue;
    if (attachment === null || typeof attachment !== 'object' || Array.isArray(attachment)) return null;
    const ref = attachment as Partial<AnimatedImageRef> & Record<string, unknown>;
    const { attachmentId, mediaType, bytes, width, height, name, originalDimensions } = ref;
    if (typeof attachmentId !== 'string' || attachmentId === '') return null;
    if (typeof mediaType !== 'string' || !IMAGE_MEDIA_TYPES.has(mediaType)) return null;
    if (!positiveInteger(bytes) || !positiveInteger(width) || !positiveInteger(height)) return null;
    if (name !== void 0 && typeof name !== 'string') return null;
    let inputDimensions: { width: number; height: number } | undefined;
    if (originalDimensions !== void 0) {
      if (
        typeof originalDimensions !== 'object' ||
        originalDimensions === null ||
        Array.isArray(originalDimensions)
      ) {
        return null;
      }
      const dims = originalDimensions as { width?: unknown; height?: unknown };
      const ow = dims.width;
      const oh = dims.height;
      if (!positiveInteger(ow) || !positiveInteger(oh)) return null;
      inputDimensions = { width: ow, height: oh };
    }
    refs.push({
      attachmentId,
      mediaType,
      bytes,
      width,
      height,
      ...(name === void 0 ? {} : { name }),
      ...(inputDimensions === void 0 ? {} : { originalDimensions: inputDimensions }),
    });
  }
  return refs.length > 0 ? refs : null;
}

/**
 * Whether the content carries only blocks the card consumes, mirroring the
 * host gate: ContentBlock is a merge-extensible union, so a post-execute
 * hook could append a block of a type this card does not render (reasoning,
 * an extension type, or a non-object); anything beyond a well-formed text
 * or image object declines to the generic card, which shows the flattened
 * content.
 */
function fullyRendered(content: readonly ContentBlockLike[]): boolean {
  return content.every((part) => {
    if (typeof part !== 'object' || part === null) return false;
    const { type, text } = part;
    return type === 'image' || (type === 'text' && typeof text === 'string');
  });
}

/** Parse memo per block object: one JSON.parse per settled/streaming head. */
const parsedCalls = new WeakMap<object, { name: string; args: Record<string, unknown> } | null>();

/**
 * Parse the call head (settled backfill or streaming head) once per block
 * object, mirroring the host: a preparing head, a missing head, an
 * unparseable argument snapshot, or a non-object JSON value all yield null
 * (each cached). The host types the head as always present; the wire mirror
 * also guards the undefined case.
 */
function parsedToolCall(block: ToolBlockLike): { name: string; args: Record<string, unknown> } | null {
  if (!('kind' in block) && block.phase === 'preparing') return null;
  const cached = parsedCalls.get(block as object);
  if (cached !== undefined || parsedCalls.has(block as object)) return cached ?? null;
  const call = ('kind' in block ? block.call : block) as { name?: string; argsRaw?: string } | null | undefined;
  if (call === null || call === undefined) {
    parsedCalls.set(block as object, null);
    return null;
  }
  let value: unknown;
  try {
    value = JSON.parse(call.argsRaw ?? '');
  } catch {
    parsedCalls.set(block as object, null);
    return null;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    parsedCalls.set(block as object, null);
    return null;
  }
  const parsed = { name: call.name ?? '', args: value as Record<string, unknown> };
  parsedCalls.set(block as object, parsed);
  return parsed;
}

/** Windows drive or UNC prefix, mirroring the host path helper. */
function isWindowsStylePath(value: string): boolean {
  return /^[A-Za-z]:[/\\]/.test(value) || value.startsWith('\\\\');
}

/** Absolute path test, mirroring the host path helper. */
function isAbsoluteWorkspacePath(path: string): boolean {
  return path.startsWith('/') || isWindowsStylePath(path);
}

/** Strip the cwd prefix from a path, mirroring the host helper. */
function relativizeToCwd(text: string, cwd: string | undefined): string {
  if (cwd === undefined || cwd === '') return text;
  const root = cwd.replace(/[/\\]+$/, '');
  if (text.startsWith(`${root}/`) || text.startsWith(`${root}\\`)) return text.slice(root.length + 1);
  return text;
}

/** Abbreviate a home prefix to `~`, mirroring the host helper. */
function abbreviateHomePath(path: string, home: string | undefined): string {
  if (home === undefined || home === '') return path;
  if (isWindowsStylePath(path) || isWindowsStylePath(home)) return path;
  const root = home.replace(/\/+$/, '');
  if (root === '' || root === '/') return path;
  if (path.replace(/\/+$/, '') === root) return '~';
  if (path.startsWith(`${root}/`)) return `~${path.slice(root.length)}`;
  return path;
}

/** Read an absolute path out of the metadata bag, mirroring the host helper. */
function recordedAbsolutePath(meta: unknown, field: string): string | undefined {
  if (meta === null || typeof meta !== 'object' || Array.isArray(meta)) return void 0;
  const value = (meta as Record<string, unknown>)[field];
  return typeof value === 'string' && isAbsoluteWorkspacePath(value) ? value : void 0;
}

/**
 * Flatten the settled result content into the text the fallback card shows:
 * text blocks verbatim, every other block JSON-printed, and the wire
 * error name/code when the content flattened to nothing.
 */
function resultText(node: ToolBlockLike): string {
  const parts: string[] = [];
  for (const block of node.content ?? []) {
    if (block.type === 'text') parts.push(block.text ?? '');
    else parts.push(JSON.stringify(block, null, 2));
  }
  if (parts.length === 0 && node.error !== void 0) parts.push(`${node.error.name}: ${node.error.code}`);
  return parts.join('\n');
}

/** JSON.parse behind a guard; unparseable snapshots derive no arguments. */
function parseArgs(argsRaw: string): unknown {
  try {
    return JSON.parse(argsRaw);
  } catch {
    return void 0;
  }
}

/** The first line of a text, mirroring the host helper. */
function firstLine(text: string): string {
  const nl = text.indexOf('\n');
  return nl === -1 ? text : text.slice(0, nl);
}

/** The first non-empty string value among the keys, mirroring the host. */
function pickString(args: Record<string, unknown>, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const value = args[key];
    if (typeof value === 'string' && value !== '') return value;
  }
  return void 0;
}

/** Read-variant summary keys (host SUMMARY_KEYS.read). */
const SUMMARY_KEYS_READ = ['path', 'file_path', 'url'];

/** Path keys only -- never `url` (host FILE_PATH_KEYS). */
const FILE_PATH_KEYS = ['path', 'file_path'];

/**
 * Derive the summary material from a raw argument snapshot: the parsed
 * record's first summary key, else its first non-empty string value, else
 * the raw snapshot's first line.
 */
function deriveSummary(argsRaw: string): string {
  const parsed = parseArgs(argsRaw);
  if (typeof parsed !== 'object' || parsed === null) return firstLine(argsRaw);
  const args = parsed as Record<string, unknown>;
  const picked = pickString(args, SUMMARY_KEYS_READ);
  if (picked !== void 0) return firstLine(picked);
  for (const value of Object.values(args)) {
    if (typeof value === 'string' && value !== '') return firstLine(value);
  }
  return firstLine(argsRaw);
}

/** Derive the openable path from a raw argument snapshot, read variant. */
function deriveFilePath(argsRaw: string): string | undefined {
  const parsed = parseArgs(argsRaw);
  if (typeof parsed !== 'object' || parsed === null) return void 0;
  const picked = pickString(parsed as Record<string, unknown>, FILE_PATH_KEYS);
  return picked === void 0 ? void 0 : firstLine(picked);
}

/**
 * The argument summary for the read variant. The host reads `complete` /
 * `text` off its incremental argument view; the wire-block mirror treats a
 * successful parse as completion and reads the parsed record. The host
 * checks `complete('file_path')` twice across its two reads; one immutable
 * snapshot needs a single check.
 */
function argumentSummaryRead(
  parsed: { name: string; args: Record<string, unknown> } | null,
  cwd: string | undefined,
  home: string | undefined,
): { summary: string; filePath: string | undefined } {
  const raw = parsed?.args.file_path;
  const filePath = typeof raw === 'string' && raw !== '' ? firstLine(raw) : void 0;
  return {
    summary: filePath === void 0 ? '' : abbreviateHomePath(relativizeToCwd(filePath, cwd), home),
    filePath,
  };
}

/**
 * The image-card gate, mirroring the host read_image card gate exactly:
 * a settled, non-errored result whose call head is this tool, whose
 * argument snapshot carries a non-blank file_path, whose persisted (or
 * nested-fallback) path is present, whose content is fully rendered into
 * durable references, and whose content carries the model-facing
 * envelope. Returns null for every decline.
 */
export function imageCardModel(block: ToolBlockLike): ImageCard | null {
  if (!('kind' in block) || block.isError) return null;
  const call = parsedToolCall(block);
  if (call?.name !== TOOL_NAME) return null;
  const { file_path: filePath } = call.args;
  if (typeof filePath !== 'string' || filePath.trim() === '') return null;
  const path = imageMeta(block.meta)?.path ?? (block.parentCallId !== void 0 ? filePath : null);
  if (path === null) return null;
  if (!fullyRendered(block.content ?? [])) return null;
  const refs = imageReferences(block.content ?? []);
  if (refs === null) return null;
  if (!block.content?.some((part) => part.type === 'text' && typeof part.text === 'string' && ENVELOPE.test(part.text))) {
    return null;
  }
  return { path, images: refs, extraText: extraTexts(block.content ?? []) };
}

/**
 * The row chrome model, mirroring the host tool-row model for the read
 * variant: the argument summary (relative to the cwd, abbreviated against
 * the home), the openable path (persisted metadata wins; the argument path
 * is used when absolute or for a root, non-errored result), the state, and
 * the flattened output with its error first line.
 */
export function rowChromeModel(
  block: ToolBlockLike,
  cwd: string | undefined,
  home: string | undefined,
  callId: string,
): RowChrome {
  const done = 'kind' in block;
  // A start head without a raw argument string behaves like the preparing
  // head (the wire contract always supplies one; the guard is defensive).
  const argsRaw = done ? (block.call?.argsRaw ?? '') : block.phase === 'start' ? (block.argsRaw ?? null) : null;
  const parsed = parsedToolCall(block);
  const primary = argumentSummaryRead(parsed, cwd, home);
  const argumentPath = primary.filePath ?? (argsRaw === null ? void 0 : deriveFilePath(argsRaw));
  const recordedPath = done ? recordedAbsolutePath(block.meta, 'path') : void 0;
  const canUseArgumentPath =
    argumentPath !== void 0 &&
    (isAbsoluteWorkspacePath(argumentPath) || (done && !block.isError && block.parentCallId === void 0));
  const filePath = argumentPath === void 0 ? void 0 : (recordedPath ?? (canUseArgumentPath ? argumentPath : void 0));
  const state: RowState = !done
    ? block.phase === 'preparing'
      ? 'preparing'
      : 'running'
    : block.error?.code === 'interrupted'
      ? 'stopped'
      : block.isError
        ? 'error'
        : 'ok';
  const base =
    primary.summary !== '' || argsRaw === null
      ? primary.summary
      : argsRaw === ''
        ? callId
        : abbreviateHomePath(relativizeToCwd(deriveSummary(argsRaw), cwd), home);
  const output = done ? resultText(block) || null : null;
  const errorSummary = state === 'error' && output !== null ? firstLine(output) : null;
  return { summary: base, filePath, state, output, errorSummary };
}

/**
 * Flatten the non-envelope text blocks of the settled content into the
 * extra-text trail, mirroring the host helper.
 */
function extraTexts(content: readonly ContentBlockLike[]): string | null {
  const parts = content.flatMap((part) =>
    part.type === 'text' && typeof part.text === 'string' && !ENVELOPE.test(part.text) ? [part.text] : [],
  );
  return parts.length > 0 ? parts.join('\n') : null;
}
