import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type HTMLAttributeAnchorTarget,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import './AccordionGallery.css';

export interface AccordionGalleryItem {
  /** Image URL. */
  image: string;
  /** Name shown on the panel. Also the accessible name of its button. */
  label: string;
  /** Optional URL. Shows a link at the bottom of the open panel. */
  link?: string;
  /** Small uppercase line above the name (e.g. the sector). */
  eyebrow?: string;
  /** Text at the bottom of the open panel. */
  description?: ReactNode;
  /** Text of this item's link. Overrides the `linkLabel` prop. */
  linkLabel?: string;
  /** Image alt text. Empty by default: the label already names the panel. */
  alt?: string;
  /** Link target, e.g. "_blank". */
  target?: HTMLAttributeAnchorTarget;
  /** Stable key. Falls back to label + index. */
  id?: string | number;
}

export type AccordionGalleryTrigger = 'hover' | 'click';

export interface AccordionGalleryProps {
  items: AccordionGalleryItem[];
  /** Panel open on load (uncontrolled mode). */
  defaultIndex?: number;
  /** Open panel, when you control it from outside. Use with `onChange`. */
  activeIndex?: number;
  /** Called with the index of the panel that opens. */
  onChange?: (index: number) => void;
  /** Share of the row taken by the open panel, between 1/items and 0.9. */
  expandRatio?: number;
  /** 'hover' opens on mouse hover; 'click' on click. Touch always uses tap. */
  trigger?: AccordionGalleryTrigger;
  /** Colour of the dark gradient over the photos. */
  overlayColor?: string;
  /** Milliseconds on each panel before moving on. 0 = off. */
  autoplay?: number;
  /** Pauses the autoplay (for a pause button). */
  paused?: boolean;
  /** Text of the link in open panels. */
  linkLabel?: string;
  /** Milliseconds before a hovered panel opens. */
  hoverDelay?: number;
  /** Row height on wide screens: number = px, or any CSS length. */
  height?: number | string;
  /** Heading level of each panel title, to fit the page outline. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
  /** Name of the gallery for screen readers. */
  ariaLabel?: string;
  className?: string;
  style?: CSSProperties;
}

type CSSVars = CSSProperties & Record<`--${string}`, string | number>;

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

const REDUCE_QUERY = '(prefers-reduced-motion: reduce)';

/** True when the visitor asked the OS to reduce motion. Updates live. */
function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(
    () => typeof window !== 'undefined' && !!window.matchMedia?.(REDUCE_QUERY).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia?.(REDUCE_QUERY);
    if (!mq) return undefined;
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduce;
}

/** `:focus-visible` with a fallback for engines that do not know the selector. */
function isFocusVisible(el: Element): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return false;
  }
}

function ArrowUpRight() {
  return (
    <svg className="ag-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M7 17 17 7M8 7h9v9" />
    </svg>
  );
}

function Plus() {
  return (
    <svg className="ag-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 6v12M6 12h12" />
    </svg>
  );
}

/**
 * A row of image panels. One panel is open at a time and takes `expandRatio`
 * of the row; the others show their number and name vertically.
 * Below 640px of available width it becomes a vertical accordion.
 *
 * Screen readers get the standard accordion pattern: each panel title is a
 * heading containing a button (`aria-expanded`), and the visible copies of the
 * name are hidden from them, so each name is announced once.
 */
export default function AccordionGallery({
  items,
  defaultIndex = 0,
  activeIndex,
  onChange,
  expandRatio = 0.52,
  trigger = 'hover',
  overlayColor = '#0b0b0c',
  autoplay = 0,
  paused = false,
  linkLabel = 'Voir plus',
  hoverDelay = 90,
  height,
  headingLevel = 3,
  ariaLabel = 'Galerie',
  className = '',
  style,
}: AccordionGalleryProps) {
  const count = items.length;
  const last = Math.max(count - 1, 0);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const reduce = usePrefersReducedMotion();
  const Heading = `h${headingLevel}` as const;

  const isControlled = activeIndex !== undefined && activeIndex !== null;
  const [innerIndex, setInnerIndex] = useState(() => clamp(defaultIndex, 0, last));
  const current = clamp(isControlled ? activeIndex : innerIndex, 0, last);

  const select = useCallback(
    (i: number) => {
      const next = clamp(i, 0, last);
      if (next === current) return;
      if (!isControlled) setInnerIndex(next);
      onChange?.(next);
    },
    [current, isControlled, last, onChange],
  );

  // Latest values for timers that outlive a render.
  const selectRef = useRef(select);
  const currentRef = useRef(current);
  useEffect(() => {
    selectRef.current = select;
    currentRef.current = current;
  });

  /* ---------- Hover trigger (mouse only, short delay to avoid flicker) ---------- */
  const hoverTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pending = useRef(-1);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  const onPanelPointerMove = (i: number) => (e: PointerEvent<HTMLLIElement>) => {
    if (trigger !== 'hover' || e.pointerType !== 'mouse') return;
    if (pending.current === i || currentRef.current === i) return;
    pending.current = i;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => selectRef.current(i), hoverDelay);
  };
  const onPanelPointerLeave = (i: number) => () => {
    if (pending.current !== i) return;
    pending.current = -1;
    clearTimeout(hoverTimer.current);
  };

  /* ---------- Autoplay: holds on hover, keyboard focus, off-screen, hidden tab ---------- */
  const rootRef = useRef<HTMLDivElement>(null);
  const [hovering, setHovering] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [docHidden, setDocHidden] = useState(false);

  useEffect(() => {
    if (!autoplay) return undefined;
    const el = rootRef.current;
    let io: IntersectionObserver | undefined;
    if (el && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.2 });
      io.observe(el);
    }
    const onVis = () => setDocHidden(document.hidden);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [autoplay]);

  const autoplayOn = autoplay > 0 && count > 1 && !reduce;
  const running = autoplayOn && !paused && !hovering && !focused && visible && !docHidden;

  /* ---------- Keyboard: arrows, Home, End move between panels ---------- */
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const from = buttons.current.indexOf(document.activeElement as HTMLButtonElement);
    if (from < 0) return;
    let to: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') to = (from + 1) % count;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') to = (from - 1 + count) % count;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = last;
    if (to === null) return;
    e.preventDefault();
    buttons.current[to]?.focus();
  };

  if (!count) return null;

  const ratio = count > 1 ? clamp(expandRatio, 1 / count, 0.9) : 1;
  const grow = count > 1 ? (ratio * (count - 1)) / (1 - ratio) : 1;

  const rootStyle: CSSVars = {
    '--ag-overlay': overlayColor,
    '--ag-count': count,
    '--ag-ratio': ratio,
    '--ag-grow': grow,
    ...(height !== undefined
      ? { '--ag-height': typeof height === 'number' ? `${height}px` : height }
      : null),
    ...style,
  };

  return (
    <div
      ref={rootRef}
      className={`ag${className ? ` ${className}` : ''}`}
      style={rootStyle}
      role="group"
      aria-label={ariaLabel}
      data-trigger={trigger}
      onPointerMove={(e) => {
        if (e.pointerType === 'mouse') setHovering(true);
      }}
      onPointerLeave={() => setHovering(false)}
      onFocus={(e: FocusEvent<HTMLDivElement>) => setFocused(isFocusVisible(e.target))}
      onBlur={(e: FocusEvent<HTMLDivElement>) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
      }}
      onKeyDown={onKeyDown}
    >
      <ul className="ag-list" role="list">
        {items.map((item, i) => {
          const active = i === current;
          const contentId = `ag-${uid}-c${i}`;
          const linkText = item.linkLabel ?? linkLabel;
          return (
            <li
              key={item.id ?? `${item.label}-${i}`}
              id={`ag-${uid}-p${i}`}
              className={`ag-panel${active ? ' is-active' : ''}`}
              onPointerMove={onPanelPointerMove(i)}
              onPointerLeave={onPanelPointerLeave(i)}
            >
              <img
                className="ag-media"
                src={item.image}
                alt={item.alt ?? ''}
                loading={Math.abs(i - current) <= 1 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
              />
              <span className="ag-shade" aria-hidden="true" />

              {/* Accordion pattern: heading > button. This is the only place
                  screen readers get the name from. */}
              <Heading className="ag-heading">
                <button
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  type="button"
                  className="ag-trigger"
                  aria-expanded={active}
                  aria-controls={contentId}
                  onClick={() => select(i)}
                  onFocus={() => select(i)}
                >
                  <span className="ag-vh">{item.label}</span>
                </button>
              </Heading>

              <span className="ag-tab" aria-hidden="true">
                <span className="ag-num">{String(i + 1).padStart(2, '0')}</span>
                <span className="ag-tab-label">{item.label}</span>
                <span className="ag-plus">
                  <Plus />
                </span>
              </span>

              <div className="ag-content" id={contentId} aria-hidden={!active}>
                <div className="ag-head">
                  {item.eyebrow ? <p className="ag-eyebrow">{item.eyebrow}</p> : null}
                  <p className="ag-title" aria-hidden="true">
                    {item.label}
                  </p>
                </div>
                {item.description || item.link ? (
                  <div className="ag-body">
                    {item.description ? <p className="ag-desc">{item.description}</p> : null}
                    {item.link ? (
                      <a
                        className="ag-link"
                        href={item.link}
                        target={item.target}
                        rel={item.target === '_blank' ? 'noopener noreferrer' : undefined}
                      >
                        {linkText}
                        <ArrowUpRight />
                      </a>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {autoplayOn && active ? (
                <span className="ag-progress" aria-hidden="true">
                  <span
                    key={current}
                    className="ag-progress-fill"
                    style={{
                      animationDuration: `${autoplay}ms`,
                      animationPlayState: running ? 'running' : 'paused',
                    }}
                    onAnimationEnd={(e) => {
                      if (e.target === e.currentTarget) select((current + 1) % count);
                    }}
                  />
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
