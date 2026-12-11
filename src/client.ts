/**
 * Client half entry point: registers the read_animated_image row into the
 * Tool-owned keyed view slot and supplies the drag actions the inline
 * gallery's draggable images consume (the host gallery receives them the
 * same way, from the file-drag service the attachment plugin mounts).
 *
 * The registration mirrors the host read-image toolview shape minus the
 * image child slot: the gallery renders inline (the child slot is
 * single-occupant), so no child is claimed. Row chrome copy is localized
 * through this plugin's own namespace (read-animated-image) because the
 * conversation namespace is single-occupant; the zh/en dictionaries carry
 * the host read-image row and gallery wording verbatim, plus this plugin's
 * own row title, registered as owned effects per the dsh-client-locale
 * plugin contract. The `row.input` key is not carried because the read
 * family never renders an input section.
 * @module dsh-client-ui-read-animated-image/client
 */
import { createElement } from 'react';
import { AnimatedImageRow, type AnimatedImageRowProps } from './row.js';

/** Locale namespace owned by this plugin (row chrome copy). */
const NS = 'read-animated-image';

/** Chinese row chrome copy: host read-image wording, plus this row's title. */
const DICT_ZH = {
  'row.title': '读取动图',
  'row.running': '运行中',
  'row.preparing': '正在准备调用',
  'row.failed': '失败',
  'row.stopped': '已停止',
  'row.output': '输出',
  'row.inspect': '查看',
  'row.imageSize': '{width}x{height}px，{bytes} 字节',
  'row.imageSizeDownscaled': '{width}x{height}px（由 {originalWidth}x{originalHeight}px 缩小），{bytes} 字节',
  'image.label': '图片',
  'image.openOriginal': '查看原图',
  'image.openOriginalLabel': '{label}，点击查看原图',
  'image.loading': '图片加载中…',
  'image.loadFailed': '图片加载失败，点击重试',
  'image.preview': '原图预览',
  'image.closePreview': '关闭原图预览',
};

/** English row chrome copy: the same host wording the Chinese set mirrors. */
const DICT_EN = {
  'row.title': 'Read animated image',
  'row.running': 'Running',
  'row.preparing': 'Preparing tool call',
  'row.failed': 'Failed',
  'row.stopped': 'Stopped',
  'row.output': 'OUT',
  'row.inspect': 'Inspect',
  'row.imageSize': '{width}x{height}px, {bytes} bytes',
  'row.imageSizeDownscaled': '{width}x{height}px (downscaled from {originalWidth}x{originalHeight}px), {bytes} bytes',
  'image.label': 'Image',
  'image.openOriginal': 'View original',
  'image.openOriginalLabel': '{label}, click to view original',
  'image.loading': 'Loading image…',
  'image.loadFailed': 'Image failed to load; click to retry',
  'image.preview': 'Original image preview',
  'image.closePreview': 'Close original image preview',
};

/** Local structural mirror of the client slot runtime (inject/register). */
interface SlotsLike {
  inject: (name: string, factory: () => void) => void;
  register: (spec: Record<string, unknown>, component: unknown) => void;
}

/** Local structural mirror of the locale runtime (register seat). */
interface LocaleRuntimeLike {
  register: (ns: string, locale: string, dict: Record<string, string>) => void;
}

/** Local structural mirror of the file-drag service (actions bundle). */
interface FileDragServiceLike {
  actions: Record<string, unknown>;
}

/** Local structural mirror of the registrant context the client runner supplies. */
interface RegistrantCtxLike {
  slots: SlotsLike;
  locale: LocaleRuntimeLike;
  fileDrag: FileDragServiceLike;
  effect: (dispose: () => void) => void;
}

/** Services the client runner injects before apply() runs. */
export const inject = ['slots', 'locale', 'fileDrag'];

/**
 * Register the locale dictionaries and the keyed tool view. The row is
 * wrapped in a thin component that closes over the drag actions, because
 * the toolview dispatcher's prop contract does not carry them; the host
 * gallery receives the same actions from the same service.
 */
export function apply(ctx: RegistrantCtxLike): void {
  ctx.effect(() => ctx.locale.register(NS, 'zh', DICT_ZH));
  ctx.effect(() => ctx.locale.register(NS, 'en', DICT_EN));
  const fileDrag = ctx.fileDrag.actions;
  ctx.slots.inject('tool.call.toolview', () =>
    ctx.slots.register(
      { name: 'tool.call.toolview', key: 'read_animated_image', locale: NS },
      (props: Omit<AnimatedImageRowProps, 'fileDrag'>) =>
        createElement(AnimatedImageRow, { ...props, fileDrag }),
    ),
  );
}
