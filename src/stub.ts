/**
 * Server-side shell of the read_animated_image GUI row plugin. All GUI work
 * rides the ./client bundle export; this module only satisfies the Loader
 * import, so apply is a deliberate no-op.
 * @module dsh-client-ui-read-animated-image
 */
/** Cordis plugin name used by loader diagnostics. */
export const name = 'dsh-client-ui-read-animated-image';
/** The shell registers nothing on the server side. */
export function apply(): void {}