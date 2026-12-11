/**
 * The read_animated_image GUI row: a near-verbatim port of the host
 * read_image row (dsh-client-ui-tool ToolRow + ReadImageRow, plus the
 * attachment plugin's image gallery), so the two rows are visually and
 * behaviourally identical apart from three forced deltas:
 *
 * 1. Gallery rendering. The host dispatches its gallery through the
 *    `tool.call.images` child slot; that slot is single-occupant and owned
 *    by the attachment plugin, so this row renders the gallery inline
 *    instead, copying the host gallery's component chain (ImageGallery /
 *    MessageImage / singleFit) and its visual values.
 * 2. Locale. Row chrome copy resolves from this plugin's own namespace
 *    (read-animated-image) because the conversation namespace is
 *    single-occupant; the copied host strings keep the wording identical.
 * 3. Styling. The host row styles itself with CSS-module classes hashed
 *    into its own bundle; this row injects its own stylesheet (src/styles.ts)
 *    under a stable prefix with the host's exact token values.
 *
 * Everything else matches the host row: the same card gate and chrome
 * model (src/model.ts mirrors the host imageCardModel/toolRowModel), the
 * same disclosure behaviour (collapsed by default, on the supplied
 * useDisclosure store), the same header (separator + openable file link +
 * sr-only status), and the same error/stopped fallback (errorSummary
 * header + output-only ioCard). The animation facts reach the model
 * through the envelope (which gates the card, host-identical); the gallery
 * shows the contact-sheet frames.
 * @module dsh-client-ui-read-animated-image/src/row
 */
import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react';
import {
  DisclosureRow,
  DraggableImage,
  IconBrowseOutlineRegular,
  IconInspectOutlineRegular,
  ImageLightbox,
  TextShimmer,
} from '@deepseek-ai/dsh-client-ui-primitives';
import { imageCardModel, rowChromeModel, type AnimatedImageRef, type ToolBlockLike } from './model.js';
import { css } from './styles.js';

/** Local structural mirror of the owner-supplied durable image loader. */
export interface ImageLoaderLike {
  (attachment: AnimatedImageRef): Promise<string>;
  peek?: (attachment: AnimatedImageRef) => string | undefined;
}

/** Local structural mirror of the dispatcher-supplied disclosure hook. */
type UseDisclosureLike = () => { expanded: boolean | null; toggle: () => void };

/** Framework-injected translate seat bound to this plugin's namespace. */
type Translate = (key: string, params?: Record<string, string | number>) => string;

/** The localized label set the inline gallery consumes. */
interface GalleryLabels {
  image: string;
  open: string;
  openNamed: (label: string) => string;
  loading: string;
  loadFailed: string;
  lightbox: { dialog: string; close: string };
}

/**
 * Props the keyed-slot dispatcher supplies to this row (the consumed subset
 * of ToolCallCommonProps), plus the drag actions the plugin closes over at
 * registration time (the host gallery receives them the same way, from the
 * file-drag service).
 */
export interface AnimatedImageRowProps {
  /** The wire tool name (keyed dispatch value), rendered as data-tool. */
  toolName: string;
  /** The current tool block: streaming head or settled result. */
  block: ToolBlockLike;
  /** Stable call identity, used for the empty-argument summary fallback. */
  callId: string;
  /** Workspace root for summary relativization. */
  cwd?: string | undefined;
  /** Home root for summary abbreviation. */
  home?: string | undefined;
  /** Open a path in the user's editor. */
  openFile: (path: string) => void;
  /** Resolve a durable attachment reference to a display URL. */
  loadImage: ImageLoaderLike;
  /** Open the call in the trajectory inspector, when the owner supplies one. */
  inspect?: (() => void) | undefined;
  /** The conversation-owned disclosure store for this row. */
  useDisclosure: UseDisclosureLike;
  /** Drag actions supplied by the file-drag service. */
  fileDrag: Record<string, unknown>;
  /** Translate seat for this plugin's locale namespace. */
  t: Translate;
}

/**
 * The host gallery's single-variant fit box (dsh-client-ui-attachment
 * singleFit): clamp the natural aspect into [0.25, 4], scale the 240px box
 * down to the image's own size, and pick the object-position for extreme
 * aspects. The contact-sheet references always carry positive integer
 * dimensions (the card gate guarantees it), so the no-dimensions default
 * box is unreachable and not ported.
 */
function singleFit(ref: AnimatedImageRef): { width: number; height: number; objectPosition: string } {
  const natural = ref.width / ref.height;
  const ratio = Math.min(4, Math.max(0.25, natural));
  const box = ratio >= 1 ? { width: 240, height: 240 / ratio } : { width: 240 * ratio, height: 240 };
  const scale = Math.min(1, ref.width / box.width, ref.height / box.height);
  return {
    width: Math.max(1, Math.round(box.width * scale)),
    height: Math.max(1, Math.round(box.height * scale)),
    objectPosition: natural < 0.25 ? 'center top' : natural > 4 ? 'left center' : 'center',
  };
}

/** Build the gallery label set from the translate seat (host messageImageLabels). */
function galleryLabels(t: Translate): GalleryLabels {
  return {
    image: t('image.label'),
    open: t('image.openOriginal'),
    openNamed: (label) => t('image.openOriginalLabel', { label }),
    loading: t('image.loading'),
    loadFailed: t('image.loadFailed'),
    lightbox: { dialog: t('image.preview'), close: t('image.closePreview') },
  };
}

/**
 * One gallery image, mirroring the host attachment plugin's MessageImage
 * for the single and tile variants (the tool-call gallery never renders
 * the thumbnail variant): peek-first load, retry on failure, and the
 * original-image lightbox on activation.
 */
function MessageImage(props: {
  image: AnimatedImageRef;
  load: ImageLoaderLike;
  variant: 'single' | 'tile';
  fileDrag: Record<string, unknown>;
  labels: GalleryLabels;
}) {
  const { image, load, variant, fileDrag, labels } = props;
  const [loaded, setLoaded] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setError(false);
    setLoaded(load.peek?.(image) ?? null);
    load(image)
      .then((url) => {
        if (live) setLoaded(url);
      })
      .catch(() => {
        if (live) setError(true);
      });
    return () => {
      live = false;
    };
  }, [image, load, attempt]);
  const src = loaded;
  const label = image.name ?? labels.image;
  const fit = variant === 'single' ? singleFit(image) : undefined;
  if (error) {
    return (
      <button type="button" className={css.error} data-variant={variant} onClick={() => setAttempt((n) => n + 1)}>
        {labels.loadFailed}
      </button>
    );
  }
  return (
    <>
      <button
        type="button"
        className={css.frame}
        data-variant={variant}
        style={fit ? { width: fit.width, height: fit.height } : undefined}
        title={labels.open}
        aria-label={labels.openNamed(label)}
        onClick={() => {
          if (src !== null) setOpen(true);
        }}
      >
        {src === null ? (
          <span className={css.loading}>{labels.loading}</span>
        ) : (
          <DraggableImage
            fileDrag={fileDrag}
            src={src}
            alt={label}
            name={image.name ?? 'image'}
            style={fit ? { objectPosition: fit.objectPosition } : undefined}
          />
        )}
      </button>
      {open && src !== null ? (
        <ImageLightbox src={src} alt={label} labels={labels.lightbox} onClose={() => setOpen(false)} />
      ) : null}
    </>
  );
}

/**
 * The inline gallery, mirroring the host attachment plugin's ImageGallery
 * for the variants the tool-call gallery can render: a single frame for
 * one reference, a tile row for several. The host keys each frame by
 * attachment id, resolved url, and index; the resolved url is not available
 * at map time here, so the mirror keys by attachment id, media type, and
 * index -- equally stable and unique per position.
 */
function ImageGallery(props: {
  images: readonly AnimatedImageRef[];
  load: ImageLoaderLike;
  fileDrag: Record<string, unknown>;
  labels: GalleryLabels;
}) {
  const { images, load, fileDrag, labels } = props;
  if (images.length === 0) return null;
  const variant: 'single' | 'tile' = images.length > 1 ? 'tile' : 'single';
  return (
    <div className={css.gallery} data-align="start">
      {images.map((ref, index) => (
        <MessageImage
          key={`${ref.attachmentId}:${ref.mediaType}:${index}`}
          image={ref}
          load={load}
          variant={variant}
          fileDrag={fileDrag}
          labels={labels}
        />
      ))}
    </div>
  );
}

/**
 * The row itself: the host ToolRow's read-family subset. The card branch
 * renders the gallery, the persisted path, and the per-reference size
 * labels; the null-card fallback renders the flattened output (error-red
 * when errored). The header shows the summary as an openable file link
 * while the path is openable, and the sr-only status mirrors the host's
 * accessibility announcement.
 */
export function AnimatedImageRow(props: AnimatedImageRowProps) {
  const { toolName, block, callId, cwd, home, openFile, loadImage, inspect, useDisclosure, fileDrag, t } = props;
  const { expanded, toggle: toggleExpand } = useDisclosure();
  const card = imageCardModel(block);
  const chrome = rowChromeModel(block, cwd, home, callId);
  const { state } = chrome;
  const status =
    state === 'preparing'
      ? t('row.preparing')
      : state === 'running'
        ? t('row.running')
        : state === 'error'
          ? t('row.failed')
          : state === 'stopped'
            ? t('row.stopped')
            : null;
  const running = state === 'running' || state === 'preparing';
  const settledWithCue = state === 'error' || state === 'stopped';
  const summaryText = state === 'error' && chrome.errorSummary !== null ? chrome.errorSummary : chrome.summary;
  const expandable = state !== 'preparing' && (chrome.output !== null || card !== null);
  const open = expanded && expandable;
  const openFileHandler = useMemo(() => {
    if (chrome.filePath === undefined || settledWithCue) return undefined;
    const target = chrome.filePath;
    return (event: MouseEvent) => {
      event.stopPropagation();
      openFile(target);
    };
  }, [chrome.filePath, settledWithCue, openFile]);
  const summaryLinkKeyDown = useCallback((event: KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
  }, []);
  const labels = useMemo(() => galleryLabels(t), [t]);
  const collapsedContent = summaryText !== '' && (
    <Fragment>
      <span className={css.sep} data-shimmer-decoration="true" aria-hidden="true" />
      {openFileHandler !== undefined ? (
        <button type="button" className={css.fileLink} onClick={openFileHandler} onKeyDown={summaryLinkKeyDown}>
          <TextShimmer>{summaryText}</TextShimmer>
        </button>
      ) : (
        <span
          className={[css.summary, state === 'error' && css.errorSummary, state === 'stopped' && css.stoppedSummary]
            .filter(Boolean)
            .join(' ')}
        >
          <TextShimmer>{summaryText}</TextShimmer>
        </span>
      )}
    </Fragment>
  );
  const expandedContent = open ? (
    <div className={css.bodyWrap}>
      {card !== null ? (
        <div className={css.imageBody}>
          <ImageGallery images={card.images} load={loadImage} fileDrag={fileDrag} labels={labels} />
          <div className={css.imageMeta}>
            <div>{card.path}</div>
            {card.images.map((ref, index) => (
              <div key={index}>
                {ref.originalDimensions === undefined
                  ? t('row.imageSize', { width: ref.width, height: ref.height, bytes: ref.bytes })
                  : t('row.imageSizeDownscaled', {
                      width: ref.width,
                      height: ref.height,
                      originalWidth: ref.originalDimensions.width,
                      originalHeight: ref.originalDimensions.height,
                      bytes: ref.bytes,
                    })}
              </div>
            ))}
          </div>
          {card.extraText !== null ? <div className={css.imageExtra}>{card.extraText}</div> : null}
        </div>
      ) : chrome.output !== null ? (
        <div className={css.ioCard}>
          <div className={css.ioSection}>
            <span className={css.ioLabel}>{t('row.output')}</span>
            <span className={css.ioText} data-error={state === 'error' || undefined}>
              {chrome.output}
            </span>
          </div>
        </div>
      ) : null}
      {inspect !== undefined ? (
        <button type="button" className={css.inspectButton} onClick={inspect}>
          <IconInspectOutlineRegular />
          {t('row.inspect')}
        </button>
      ) : null}
    </div>
  ) : null;
  return (
    <div className={css.root} data-variant="read" data-tool={toolName} data-state={state}>
      {status !== null ? <span className={css.visuallyHidden}>{status}</span> : null}
      <DisclosureRow
        rowClassName={css.row}
        leadingClassName={css.leading}
        titleClassName={css.title}
        icon={<IconBrowseOutlineRegular size={14} />}
        title={t('row.title')}
        running={running}
        open={open}
        expandable={expandable}
        expandOnRowClick
        keepContentWhenOpen
        onToggle={toggleExpand}
        collapsedContent={collapsedContent}
      >
        {expandedContent}
      </DisclosureRow>
    </div>
  );
}
