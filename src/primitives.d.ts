/**
 * Ambient type mirror of the host chrome seed. The client bundle requires
 * `@deepseek-ai/dsh-client-ui-primitives` at runtime; the seed is baked into
 * the shell and resolved through the client module system's seed table, so it
 * is not a resolvable package in this scope and tsc cannot see a real one.
 * Only the consumed surface is declared here, mirroring the plugin's
 * narrow-at-the-wire-boundary style: the runtime shape is whatever the shell
 * seed actually exports, and a mismatch would surface as a runtime error, not
 * a type error. Every declared component is one the host read-image row and
 * its attachment gallery already import from the same seed, so the exported
 * names are usage-verified against the host bundles.
 * @module dsh-client-ui-read-animated-image/src/primitives
 */
declare module '@deepseek-ai/dsh-client-ui-primitives' {
  import type { CSSProperties, ReactElement, ReactNode } from 'react';

  /** Opaque drag-action bundle the file-drag service exposes to the gallery. */
  export type FileDragActions = Record<string, unknown>;

  /** Props for the collapsible tool-row header primitive. */
  export interface DisclosureRowProps {
    /** Class applied to the row container (host: diff-rendering hook only). */
    rowClassName?: string;
    /** Class applied to the leading glyph box. */
    leadingClassName?: string;
    /** Class applied to the title. */
    titleClassName?: string;
    /** Leading glyph, rendered in the row's leading box. */
    icon?: ReactNode;
    /** Row title. */
    title?: ReactNode;
    /** True while the call is in flight or unsettled. */
    running?: boolean;
    /** Whether the row is currently expanded; null before the first decision. */
    open?: boolean | null;
    /** Whether the row can expand at all. */
    expandable?: boolean;
    /** Expand when the row header is clicked. */
    expandOnRowClick?: boolean;
    /** Keep the collapsed content mounted while open. */
    keepContentWhenOpen?: boolean;
    /** Toggle the expanded state. */
    onToggle?: () => void;
    /** Summary region rendered with the header. */
    collapsedContent?: ReactNode;
    /** Expandable body. */
    children?: ReactNode;
  }

  /** The collapsible tool-row header primitive. */
  export function DisclosureRow(props: DisclosureRowProps): ReactElement;

  /** Props for an outline icon glyph. */
  export interface IconGlyphProps {
    /** Glyph edge length in pixels. */
    size?: number;
  }

  /** The read-family browse glyph. */
  export function IconBrowseOutlineRegular(props: IconGlyphProps): ReactElement;

  /** The trajectory-inspect glyph (host renders it without a size). */
  export function IconInspectOutlineRegular(props: IconGlyphProps): ReactElement;

  /** Props for the summary-text shimmer decoration. */
  export interface TextShimmerProps {
    /** Extra class on the shimmer wrapper. */
    className?: string;
    /** Text the shimmer decorates. */
    children?: ReactNode;
  }

  /** The summary-text shimmer decoration. */
  export function TextShimmer(props: TextShimmerProps): ReactElement;

  /** Props for a draggable gallery image. */
  export interface DraggableImageProps {
    /** Drag actions supplied by the file-drag service. */
    fileDrag: FileDragActions;
    /** Resolved image URL. */
    src: string;
    /** Accessible name for the image. */
    alt: string;
    /** File name offered to a drag operation. */
    name: string;
    /** Object-position fit, when the variant computed one. */
    style?: CSSProperties;
  }

  /** The draggable gallery image. */
  export function DraggableImage(props: DraggableImageProps): ReactElement;

  /** Props for the original-image lightbox. */
  export interface ImageLightboxProps {
    /** Resolved image URL. */
    src: string;
    /** Accessible name for the image. */
    alt: string;
    /** Dialog and close-button labels. */
    labels: { dialog: string; close: string };
    /** Dismiss the lightbox. */
    onClose: () => void;
  }

  /** The original-image lightbox. */
  export function ImageLightbox(props: ImageLightboxProps): ReactElement;
}
