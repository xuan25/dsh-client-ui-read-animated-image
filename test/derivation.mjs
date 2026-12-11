// Self-test: imageCardModel + rowChromeModel gate coverage over fixture tool
// blocks. The envelope fixture is the core plugin's exact format (trunk plus
// the parenthetical animation facts), so the mirrored host patterns are
// proven against real output rather than a hand-waved string. The chrome
// cases mirror the host read_image row's state/summary/output derivation,
// including the wire-block deltas (argsRaw parsing stands in for the
// enriched argument view; the call identity comes from the dispatcher).
import assert from 'node:assert/strict';
import { imageCardModel, rowChromeModel } from '../lib/model.js';

const ENVELOPE_TEXT =
  '<path>/srv/data/test_disposal.gif</path>\n' +
  '<type>image</type>\n' +
  '<content>\n' +
  'image/png, 1760x880 px, 54321 bytes (contact sheet of animated gif: 7 frames, 7 sampled timestamp-uniform, 880 ms)\n' +
  '</content>';
const REF = { attachmentId: 'att-1', mediaType: 'image/png', bytes: 54321, width: 1760, height: 880 };
const ARGS_RAW = JSON.stringify({ file_path: '/srv/data/test_disposal.gif' });
const CWD = '/srv/data';

function settledBlock(overrides = {}) {
  return {
    kind: 'tool-result',
    call: { name: 'read_animated_image', argsRaw: ARGS_RAW },
    meta: { path: '/srv/data/test_disposal.gif' },
    content: [
      { type: 'text', text: ENVELOPE_TEXT },
      { type: 'image', attachment: REF },
    ],
    isError: false,
    ...overrides,
  };
}

const streaming = { phase: 'start', name: 'read_animated_image', argsRaw: ARGS_RAW };
const preparing = { phase: 'preparing', name: 'read_animated_image', argsRaw: ARGS_RAW };

// --- imageCardModel: the host card gate ---

// 1. Settled happy path: path from persisted metadata, references, no extras.
const happy = imageCardModel(settledBlock());
assert.equal(happy.path, '/srv/data/test_disposal.gif');
assert.deepEqual([...happy.images], [REF]);
assert.equal(happy.extraText, null);

// 2. Persisted metadata wins over the call argument.
const metaPath = imageCardModel(settledBlock({ meta: { path: '/meta/other.gif' } }));
assert.equal(metaPath.path, '/meta/other.gif');

// 3. Nested result without metadata falls back to the call argument.
const nested = imageCardModel(settledBlock({ meta: undefined, parentCallId: 'call-9' }));
assert.equal(nested.path, '/srv/data/test_disposal.gif');

// 4. Root result without metadata has no path: declines.
assert.equal(imageCardModel(settledBlock({ meta: undefined })), null);

// 5. Error result declines the card (the host shows the flattened output
//    in the fallback card instead).
assert.equal(imageCardModel(settledBlock({ isError: true })), null);

// 6. Content a post-execute hook appended beyond text/image: declines.
const foreign = imageCardModel(
  settledBlock({ content: [...settledBlock().content, { type: 'reasoning' }] }),
);
assert.equal(foreign, null);

// 7. Malformed image reference declines the whole gallery.
const malformed = settledBlock();
malformed.content = [
  { type: 'text', text: ENVELOPE_TEXT },
  { type: 'image', attachment: { ...REF, bytes: undefined } },
];
assert.equal(imageCardModel(malformed), null);

// 8. Settled result without the envelope declines.
const noEnvelope = settledBlock({ content: [{ type: 'image', attachment: REF }] });
assert.equal(imageCardModel(noEnvelope), null);

// 9. A different tool never derives this row.
const otherTool = settledBlock();
otherTool.call = { name: 'read_image', argsRaw: ARGS_RAW };
assert.equal(imageCardModel(otherTool), null);

// 10. Unparseable arguments decline.
const badArgs = settledBlock();
badArgs.call = { name: 'read_animated_image', argsRaw: '{not json' };
assert.equal(imageCardModel(badArgs), null);

// 11. Blank file_path declines (the host trims before checking).
const blankPath = settledBlock();
blankPath.call = { name: 'read_animated_image', argsRaw: JSON.stringify({ file_path: '   ' }) };
assert.equal(imageCardModel(blankPath), null);

// 12. Streaming head declines (the row renders streaming chrome instead).
assert.equal(imageCardModel(streaming), null);

// 13. Preparing head declines outright.
assert.equal(imageCardModel(preparing), null);

// 14. Non-envelope text blocks flatten into the extra trail.
const withExtra = settledBlock({
  content: [...settledBlock().content, { type: 'text', text: 'note for the model' }],
});
assert.equal(imageCardModel(withExtra).extraText, 'note for the model');

// --- rowChromeModel: the host read-variant chrome ---

// 15. Settled ok: relative summary, persisted path, flattened output.
const okChrome = rowChromeModel(settledBlock(), CWD, undefined, 'call-1');
assert.equal(okChrome.state, 'ok');
assert.equal(okChrome.summary, 'test_disposal.gif');
assert.equal(okChrome.filePath, '/srv/data/test_disposal.gif');
assert.ok(okChrome.output.startsWith(ENVELOPE_TEXT), 'output starts with envelope');
assert.equal(okChrome.errorSummary, null);

// 16. Home abbreviation in the summary.
const homeChrome = rowChromeModel(
  settledBlock({
    call: { name: 'read_animated_image', argsRaw: JSON.stringify({ file_path: '/home/dsh/work/a.gif' }) },
    meta: { path: '/home/dsh/work/a.gif' },
  }),
  undefined,
  '/home/dsh',
  'call-2',
);
assert.equal(homeChrome.summary, '~/work/a.gif');
assert.equal(homeChrome.filePath, '/home/dsh/work/a.gif');

// 17. Preparing head: no summary material, no output.
const prepChrome = rowChromeModel(preparing, CWD, undefined, 'call-3');
assert.equal(prepChrome.state, 'preparing');
assert.equal(prepChrome.summary, '');
assert.equal(prepChrome.filePath, undefined);
assert.equal(prepChrome.output, null);

// 18. Streaming start with a complete snapshot: running, argument summary.
const startChrome = rowChromeModel(streaming, CWD, undefined, 'call-4');
assert.equal(startChrome.state, 'running');
assert.equal(startChrome.summary, 'test_disposal.gif');
assert.equal(startChrome.output, null);

// 19. Streaming start with a partial snapshot: raw first line as summary.
const partialChrome = rowChromeModel(
  { phase: 'start', name: 'read_animated_image', argsRaw: '{"file_path":' },
  CWD,
  undefined,
  'call-5',
);
assert.equal(partialChrome.state, 'running');
assert.equal(partialChrome.summary, '{"file_path":');

// 20. Error result: flattened output, first line as error summary.
const errChrome = rowChromeModel(
  settledBlock({ isError: true, content: [{ type: 'text', text: 'boom\nmore' }] }),
  CWD,
  undefined,
  'call-6',
);
assert.equal(errChrome.state, 'error');
assert.equal(errChrome.output, 'boom\nmore');
assert.equal(errChrome.errorSummary, 'boom');

// 21. Error with empty content: wire error name/code becomes the output.
const emptyErrChrome = rowChromeModel(
  settledBlock({ isError: true, content: [], error: { name: 'ToolError', code: 'E_TIMEOUT' } }),
  CWD,
  undefined,
  'call-7',
);
assert.equal(emptyErrChrome.state, 'error');
assert.equal(emptyErrChrome.output, 'ToolError: E_TIMEOUT');
assert.equal(emptyErrChrome.errorSummary, 'ToolError: E_TIMEOUT');

// 22. Interrupted result: stopped state even when flagged errored.
const interrupted = settledBlock({ error: { name: 'InterruptedError', code: 'interrupted' }, isError: true });
assert.equal(rowChromeModel(interrupted, CWD, undefined, 'call-8').state, 'stopped');

// 23. Settled with empty content and no meta: no card, no output, but the
//     argument path stays openable for a root, non-errored result.
const bare = settledBlock({ meta: undefined, content: [] });
const bareChrome = rowChromeModel(bare, CWD, undefined, 'call-9');
assert.equal(bareChrome.state, 'ok');
assert.equal(bareChrome.output, null);
assert.equal(bareChrome.filePath, '/srv/data/test_disposal.gif');
assert.equal(imageCardModel(bare), null);

// 24. Relative argument path: openable for a root result via the argument.
const relChrome = rowChromeModel(
  settledBlock({
    meta: undefined,
    call: { name: 'read_animated_image', argsRaw: JSON.stringify({ file_path: 'rel/a.gif' }) },
  }),
  CWD,
  undefined,
  'call-10',
);
assert.equal(relChrome.filePath, 'rel/a.gif');
assert.equal(relChrome.summary, 'rel/a.gif');

// 25. Empty settled arguments: the call identity is the summary fallback.
const emptyArgs = settledBlock();
emptyArgs.call = { name: 'read_animated_image', argsRaw: '' };
const emptyArgsChrome = rowChromeModel(emptyArgs, CWD, undefined, 'call-42');
assert.equal(emptyArgsChrome.summary, 'call-42');
assert.equal(emptyArgsChrome.filePath, undefined);
assert.equal(imageCardModel(emptyArgs), null);

console.log('derivation: ok');
