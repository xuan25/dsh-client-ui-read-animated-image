/**
 * Own stylesheet for the row, re-expressing the host read-image row's visual
 * values under a stable class prefix. The host row styles itself with
 * CSS-module classes hashed into its own bundle; importing them would couple
 * this plugin to the host's build output, so the consumed subset is copied
 * here with the host's exact design-token values and injected once per page
 * as a guarded style tag (the same mechanism the host uses). Rules for
 * gallery arms and variants this row never renders (thumbnail, spinner,
 * the input/output divider) are not copied. The host's row class carries no
 * standalone rule (a diff-rendering hook only), so none is defined here;
 * the class is still passed through to the disclosure row.
 * @module dsh-client-ui-read-animated-image/src/styles
 */

/** Style-tag identity for the guarded injection. */
const STYLE_TAG_ID = 'dsh-client-ui-read-animated-image';

/** Consumed class names, keyed by role. */
export const css = {
  root: 'raid-root',
  leading: 'raid-leading',
  title: 'raid-title',
  row: 'raid-row',
  sep: 'raid-sep',
  summary: 'raid-summary',
  fileLink: 'raid-fileLink',
  errorSummary: 'raid-errorSummary',
  stoppedSummary: 'raid-stoppedSummary',
  bodyWrap: 'raid-bodyWrap',
  inspectButton: 'raid-inspectButton',
  ioCard: 'raid-ioCard',
  ioSection: 'raid-ioSection',
  ioLabel: 'raid-ioLabel',
  ioText: 'raid-ioText',
  imageBody: 'raid-imageBody',
  imageMeta: 'raid-imageMeta',
  imageExtra: 'raid-imageExtra',
  visuallyHidden: 'raid-visuallyHidden',
  gallery: 'raid-gallery',
  frame: 'raid-frame',
  loading: 'raid-loading',
  error: 'raid-error',
} as const;

const CSS_TEXT = `
.raid-root{flex-direction:column;display:flex}
.raid-leading{flex-shrink:0}
.raid-title{font-weight:400}
.raid-sep{background:var(--dsw-alias-label-caption);border-radius:1px;flex:none;width:2px;height:2px;margin:0 8px}
.raid-summary{text-overflow:ellipsis;white-space:nowrap;min-width:0;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));flex:auto;overflow:hidden}
.raid-fileLink{text-overflow:ellipsis;white-space:nowrap;min-width:0;font:inherit;text-align:left;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));color:inherit;text-underline-offset:3px;cursor:pointer;background:0 0;border:none;flex:0 auto;margin:0;padding:0;text-decoration:underline 1px dotted;overflow:hidden}
.raid-errorSummary{color:var(--dsw-alias-state-error-primary)}
.raid-stoppedSummary{color:var(--dsw-alias-state-warn-label)}
.raid-bodyWrap{flex-direction:column;display:flex}
.raid-inspectButton{border:.5px solid var(--dsw-alias-border-l3);corner-shape:round;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);cursor:pointer;opacity:0;border-radius:999px;align-self:flex-start;align-items:center;gap:4px;margin:4px 0 2px 4px;padding:2px 8px;font-size:11px;line-height:16px;transition:opacity .1s;display:inline-flex}
.raid-inspectButton:focus-visible{opacity:1}
@media (hover:hover){.raid-root:hover .raid-inspectButton{opacity:1}}
@media (hover:hover){.raid-inspectButton:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--dsw-alias-label-primary)}}
@media (hover:none){.raid-inspectButton{opacity:1}}
.raid-ioCard{border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small);flex-direction:column;margin:4px 0 4px 4px;display:flex}
.raid-ioSection{grid-template-columns:max-content 1fr;align-items:baseline;column-gap:14px;max-height:150px;padding:12px 16px;display:grid;overflow-y:auto}
.raid-ioLabel{color:var(--dsw-alias-label-caption);align-self:start;position:sticky;top:0}
.raid-ioText{white-space:pre-wrap;word-break:break-word;min-width:0;color:var(--dsw-alias-label-secondary)}
.raid-ioText[data-error]{color:var(--dsw-alias-state-error-primary)}
.raid-imageBody{margin:4px 0 4px 4px}
.raid-imageMeta{white-space:pre-wrap;overflow-wrap:anywhere;font:var(--dsw-font-markdown-code-block-small);color:var(--dsw-alias-label-tertiary);margin-top:4px}
.raid-imageExtra{white-space:pre-wrap;overflow-wrap:anywhere;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary);margin-top:4px}
.raid-visuallyHidden{clip:rect(0 0 0 0);white-space:nowrap;width:1px;height:1px;position:absolute;overflow:hidden}
.raid-gallery{flex-wrap:wrap;gap:10px;max-width:100%;display:flex}
.raid-gallery[data-align=end]{justify-content:flex-end;align-self:flex-end}
.raid-gallery[data-align=start]{justify-content:flex-start;align-self:flex-start}
.raid-frame{border:.5px solid var(--dsw-alias-border-l2-darkmode-thin);border-radius:var(--dsw-radius-xl);background:var(--dsw-alias-interactive-bg-hover);cursor:zoom-in;flex:none;place-items:center;min-width:44px;min-height:44px;padding:0;display:grid;overflow:hidden}
.raid-frame[data-variant=tile]{width:64px;height:64px;min-width:64px;min-height:64px}
.raid-frame img{object-fit:cover;width:100%;height:100%;display:block}
.raid-loading,.raid-error{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:18px}
.raid-error{border:.5px solid var(--dsw-alias-border-l2-darkmode-thin);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-interactive-bg-hover-danger);cursor:pointer;max-width:240px;padding:10px 12px}
.raid-error[data-variant=tile]{border-radius:var(--dsw-radius-xl);width:64px;height:64px;padding:4px;overflow:hidden}
.raid-frame:focus-visible,.raid-error:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
`;

/**
 * Inject the stylesheet once per page, mirroring the host's guarded
 * style-tag mechanism. Skipped in non-DOM contexts (the node selftest),
 * so importing this module is side-effect-safe there.
 */
if (
  typeof document !== 'undefined' &&
  document.querySelector(`style[data-plugin-css="${STYLE_TAG_ID}"]`) === null
) {
  const tag = document.createElement('style');
  tag.dataset.plugin = 'dsh-client-ui-read-animated-image';
  tag.dataset.pluginCss = STYLE_TAG_ID;
  tag.textContent = CSS_TEXT;
  document.head.appendChild(tag);
}
