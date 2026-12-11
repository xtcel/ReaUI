import { useMemo, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, MousePointer2, RotateCcw, Sparkles } from 'lucide-react';
import type { Locale } from '../i18n/types';

type LayerId = 'card' | 'title' | 'price' | 'cta' | 'features';

interface DemoState {
  selected: LayerId;
  cardWidth: number;
  cardRadius: number;
  cardPadding: number;
  accentHex: string;
  ctaText: string;
  ctaX: number;
  titleText: string;
}

const ACCENT_SWATCHES = [
  { hex: '#356AF0', name: 'Accent Blue' },
  { hex: '#11151C', name: 'Studio Ink' },
  { hex: '#1F6A43', name: 'Pine Green' },
  { hex: '#C52B76', name: 'Guide Magenta' },
];

const RADIUS_OPTIONS = [4, 12, 20] as const;
const PADDING_OPTIONS = [16, 24, 32] as const;

function getInitialState(locale: Locale): DemoState {
  return {
    selected: 'cta',
    cardWidth: 312,
    cardRadius: 12,
    cardPadding: 24,
    accentHex: '#356AF0',
    ctaText: locale === 'zh' ? '开始使用桌面版' : 'Start with Desktop',
    ctaX: 0,
    titleText: locale === 'zh' ? 'Pro 工作区' : 'Pro Workspace',
  };
}

interface HeroCanvasDemoProps {
  locale: Locale;
}

export function HeroCanvasDemo({ locale }: HeroCanvasDemoProps) {
  const isZh = locale === 'zh';
  const [state, setState] = useState<DemoState>(() => getInitialState(locale));
  const [copiedTsx, setCopiedTsx] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragStartRef = useRef<{ clientX: number; startCtaX: number } | null>(null);

  const selectedMeta = useMemo(() => {
    const innerWidth = state.cardWidth - state.cardPadding * 2;
    switch (state.selected) {
      case 'card':
        return { name: 'PricingCard', x: 36, y: 28, w: state.cardWidth, h: 284 };
      case 'title':
        return {
          name: 'PlanTitle',
          x: 36 + state.cardPadding,
          y: 28 + state.cardPadding,
          w: innerWidth,
          h: 28,
        };
      case 'price':
        return {
          name: 'PriceMetric',
          x: 36 + state.cardPadding,
          y: 28 + state.cardPadding + 38,
          w: innerWidth,
          h: 40,
        };
      case 'features':
        return {
          name: 'FeatureList',
          x: 36 + state.cardPadding,
          y: 28 + state.cardPadding + 92,
          w: innerWidth,
          h: 58,
        };
      case 'cta':
        return {
          name: 'PrimaryButton',
          x: 36 + state.cardPadding + state.ctaX,
          y: 28 + state.cardPadding + 168,
          w: innerWidth,
          h: 40,
        };
    }
  }, [state]);

  const tsxLines = useMemo(() => {
    const innerW = state.cardWidth - state.cardPadding * 2;
    const ctaLeft = state.cardPadding + state.ctaX;
    return [
      { id: 'import', text: `import { Page, Frame, Rect, Text } from '@rea/design';` },
      { id: 'blank', text: `` },
      { id: 'export', text: `export default (` },
      {
        id: 'page',
        text: `  <Page id="main" designId="page-root" name="Pricing" className="bg-[#eef0f4]">`,
      },
      {
        id: 'card',
        layer: 'card' as LayerId,
        text: `    <Frame designId="ui-card" name="PricingCard" className="absolute left-[36px] top-[28px] w-[${state.cardWidth}px] h-[284px] rounded-[${state.cardRadius}px] p-[${state.cardPadding}px] bg-[#ffffff] border border-[#dfe3ea]">`,
      },
      {
        id: 'title',
        layer: 'title' as LayerId,
        text: `      <Text designId="ui-title" name="PlanTitle" className="w-[${innerW}px] h-[28px] text-[18px] font-bold text-[#11151c]">{"${state.titleText}"}</Text>`,
      },
      {
        id: 'price',
        layer: 'price' as LayerId,
        text: `      <Text designId="ui-price" name="PriceMetric" className="w-[${innerW}px] h-[40px] text-[28px] font-bold text-[#11151c]">{"$0 · Apache-2.0"}</Text>`,
      },
      {
        id: 'features',
        layer: 'features' as LayerId,
        text: `      <Text designId="ui-list" name="FeatureList" className="w-[${innerW}px] h-[58px] text-[12px] text-[#424b59]">{"TSX Source · WASM Canvas · MCP"}</Text>`,
      },
      {
        id: 'cta',
        layer: 'cta' as LayerId,
        text: `      <Frame designId="ui-cta" name="PrimaryButton" className="absolute left-[${ctaLeft}px] top-[${state.cardPadding + 168}px] w-[${innerW}px] h-[40px] rounded-[${Math.max(4, state.cardRadius - 4)}px] bg-[${state.accentHex.toLowerCase()}]">`,
      },
      {
        id: 'cta-text',
        layer: 'cta' as LayerId,
        text: `        <Text designId="ui-cta-label" className="text-[13px] font-medium text-[#ffffff]">{"${state.ctaText}"}</Text>`,
      },
      { id: 'cta-close', layer: 'cta' as LayerId, text: `      </Frame>` },
      { id: 'card-close', layer: 'card' as LayerId, text: `    </Frame>` },
      { id: 'page-close', text: `  </Page>` },
      { id: 'end', text: `);` },
    ];
  }, [state]);

  const fullTsxString = useMemo(() => tsxLines.map((l) => l.text).join('\n'), [tsxLines]);

  async function handleCopyTsx() {
    try {
      await navigator.clipboard.writeText(fullTsxString);
      setCopiedTsx(true);
      window.setTimeout(() => setCopiedTsx(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  function handlePointerDownCta(event: React.PointerEvent<HTMLDivElement>) {
    event.stopPropagation();
    setState((prev) => ({ ...prev, selected: 'cta' }));
    setDragging(true);
    dragStartRef.current = { clientX: event.clientX, startCtaX: state.ctaX };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMoveCta(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging || !dragStartRef.current) return;
    const dx = Math.round(event.clientX - dragStartRef.current.clientX);
    const clamped = Math.max(-24, Math.min(24, dragStartRef.current.startCtaX + dx));
    const snapped = Math.abs(clamped) <= 3 ? 0 : clamped;
    setState((prev) => ({ ...prev, ctaX: snapped }));
  }

  function handlePointerUpCta(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragging) return;
    setDragging(false);
    dragStartRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  const innerWidth = state.cardWidth - state.cardPadding * 2;
  const ctaRounded = Math.max(4, state.cardRadius - 4);
  const alignedCenter = state.ctaX === 0;

  return (
    <div className="overflow-hidden rounded-xl border border-[var(--site-border)] bg-[var(--site-surface)] shadow-[var(--site-shadow-elevated)]">
      {/* Studio top bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--site-border)] bg-[var(--site-chrome)] px-3.5 py-2">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="inline-flex h-6 items-center gap-1.5 rounded bg-[var(--site-selected)] px-2 font-medium text-[var(--site-accent)]">
            <MousePointer2 className="h-3.5 w-3.5" strokeWidth={2} />
            <span>{isZh ? '选择' : 'Select'}</span>
          </span>
          <span className="text-[var(--site-border)]">/</span>
          <span className="font-mono text-[11px] text-[var(--site-ink-secondary)]">
            Pricing / PricingCard / <strong className="text-[var(--site-ink)]">{selectedMeta.name}</strong>
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="hidden rounded border border-[var(--site-border)] bg-[var(--site-surface)] px-2 py-0.5 font-mono text-[11px] tabular-nums text-[var(--site-muted)] sm:inline-block">
            100%
          </span>
          <button
            type="button"
            onClick={() => setState(getInitialState(locale))}
            className="inline-flex h-7 items-center gap-1 rounded border border-[var(--site-border)] bg-[var(--site-surface)] px-2 text-[11px] font-medium text-[var(--site-ink-secondary)] transition-colors hover:bg-[var(--site-chrome)] hover:text-[var(--site-ink)]"
          >
            <RotateCcw className="h-3 w-3" strokeWidth={1.8} />
            <span>{isZh ? '重置' : 'Reset'}</span>
          </button>
          <a
            href="/app/#demo"
            className="inline-flex h-7 items-center gap-1 rounded bg-[var(--site-accent)] px-2.5 text-[11px] font-medium text-[var(--site-on-accent)] no-underline transition-colors hover:bg-[var(--site-accent-hover)]"
          >
            <span>{isZh ? '打开 249 图层完整画布' : 'Open 249-layer Demo'}</span>
            <ExternalLink className="h-3 w-3" strokeWidth={2} />
          </a>
        </div>
      </div>

      {/* Main split workbench: Interactive Canvas | Live TSX Source */}
      <div className="grid lg:grid-cols-[1.08fr_0.92fr]">
        {/* Left: Interactive Canvas with 20px rulers */}
        <div className="relative flex min-w-0 flex-col border-b border-[var(--site-border)] bg-[var(--site-canvas)] lg:border-b-0 lg:border-r">
          {/* Top 20px ruler */}
          <div className="relative flex h-5 items-end overflow-hidden border-b border-[var(--site-border)] bg-[var(--site-chrome)] pl-5 font-mono text-[9px] tabular-nums text-[var(--site-muted)] select-none">
            <div
              className="absolute bottom-0 top-0 bg-[var(--site-accent)]/16 transition-all"
              style={{ left: `${20 + selectedMeta.x}px`, width: `${selectedMeta.w}px` }}
            />
            {[0, 80, 160, 240, 320].map((tick) => (
              <span
                key={tick}
                className="absolute bottom-0.5 border-l border-[var(--site-border)] pl-1 leading-none"
                style={{ left: `${20 + tick}px` }}
              >
                {tick}
              </span>
            ))}
          </div>

          <div className="relative flex flex-1">
            {/* Left 20px ruler */}
            <div className="relative w-5 shrink-0 overflow-hidden border-r border-[var(--site-border)] bg-[var(--site-chrome)] font-mono text-[9px] tabular-nums text-[var(--site-muted)] select-none">
              <div
                className="absolute left-0 right-0 bg-[var(--site-accent)]/16 transition-all"
                style={{ top: `${selectedMeta.y}px`, height: `${selectedMeta.h}px` }}
              />
              {[0, 80, 160, 240, 320].map((tick) => (
                <span
                  key={tick}
                  className="absolute right-0.5 border-t border-[var(--site-border)] pt-0.5 leading-none"
                  style={{ top: `${tick}px` }}
                >
                  {tick}
                </span>
              ))}
            </div>

            {/* Canvas pasteboard */}
            <div
              className="studio-canvas-dots relative min-h-[346px] flex-1 overflow-x-auto p-6 sm:p-7"
              onClick={() => setState((prev) => ({ ...prev, selected: 'card' }))}
            >
              {/* Smart alignment guide line (#c52b76) when button is centered */}
              {alignedCenter && state.selected === 'cta' ? (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-4 bottom-4 z-10 w-px bg-[var(--site-guide)]/75"
                  style={{ left: `${36 + state.cardWidth / 2}px` }}
                />
              ) : null}

              {/* Authored Frame: PricingCard (keeps crisp light document colors inside Shadow DOM boundary) */}
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  setState((prev) => ({ ...prev, selected: 'card' }));
                }}
                style={{
                  width: `${state.cardWidth}px`,
                  borderRadius: `${state.cardRadius}px`,
                  padding: `${state.cardPadding}px`,
                }}
                className={`relative bg-white text-[#11151c] shadow-sm transition-[width,border-radius,padding] duration-150 ${
                  state.selected === 'card'
                    ? 'ring-2 ring-[var(--site-accent)]'
                    : 'ring-1 ring-[#dfe3ea] hover:ring-[#94a3b8]'
                }`}
              >
                {state.selected === 'card' ? (
                  <>
                    <SelectionHandles />
                    <DimensionPill width={state.cardWidth} height={284} />
                  </>
                ) : null}

                {/* PlanTitle */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setState((prev) => ({ ...prev, selected: 'title' }));
                  }}
                  className={`relative block w-full text-left font-display text-[18px] font-bold leading-7 text-[#11151c] ${
                    state.selected === 'title' ? 'ring-1 ring-[var(--site-accent)]' : 'hover:ring-1 hover:ring-[#93c5fd]'
                  }`}
                >
                  {state.titleText}
                  {state.selected === 'title' ? <SelectionHandles compact /> : null}
                </button>

                {/* PriceMetric */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setState((prev) => ({ ...prev, selected: 'price' }));
                  }}
                  className={`relative mt-2.5 flex w-full items-baseline gap-2 text-left ${
                    state.selected === 'price' ? 'ring-1 ring-[var(--site-accent)]' : 'hover:ring-1 hover:ring-[#93c5fd]'
                  }`}
                >
                  <span className="font-display text-[26px] font-bold tracking-tight tabular-nums text-[#11151c]">
                    $0
                  </span>
                  <span className="font-mono text-[11px] text-[#616976]">Apache-2.0</span>
                  {state.selected === 'price' ? <SelectionHandles compact /> : null}
                </button>

                {/* FeatureList */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setState((prev) => ({ ...prev, selected: 'features' }));
                  }}
                  className={`relative mt-3.5 block w-full space-y-1.5 text-left text-[12px] leading-5 text-[#424b59] ${
                    state.selected === 'features' ? 'ring-1 ring-[var(--site-accent)]' : 'hover:ring-1 hover:ring-[#93c5fd]'
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#356af0]" />
                    <span>{isZh ? 'React TSX + Tailwind 单一设计源' : 'React TSX + Tailwind single source'}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#356af0]" />
                    <span>{isZh ? 'Rust/WASM 几何吸附 + 原生 MCP' : 'Rust/WASM snapping + native MCP'}</span>
                  </div>
                  {state.selected === 'features' ? <SelectionHandles compact /> : null}
                </button>

                {/* Distance badge (#b43b12) between list and CTA */}
                {state.selected === 'cta' ? (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none relative my-1.5 flex items-center justify-center"
                  >
                    <span className="h-3.5 w-px bg-[var(--site-distance)]" />
                    <span className="ml-1.5 rounded bg-[var(--site-distance)] px-1 font-mono text-[9px] font-semibold tabular-nums text-white">
                      16px
                    </span>
                  </div>
                ) : (
                  <div className="h-4" />
                )}

                {/* Draggable PrimaryButton */}
                <div
                  role="button"
                  tabIndex={0}
                  onPointerDown={handlePointerDownCta}
                  onPointerMove={handlePointerMoveCta}
                  onPointerUp={handlePointerUpCta}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft') setState((p) => ({ ...p, ctaX: Math.max(-24, p.ctaX - 4) }));
                    if (e.key === 'ArrowRight') setState((p) => ({ ...p, ctaX: Math.min(24, p.ctaX + 4) }));
                  }}
                  style={{
                    transform: `translateX(${state.ctaX}px)`,
                    borderRadius: `${ctaRounded}px`,
                    backgroundColor: state.accentHex,
                  }}
                  className={`relative flex h-10 w-full cursor-grab items-center justify-center text-[13px] font-medium text-white select-none active:cursor-grabbing ${
                    state.selected === 'cta' ? 'ring-2 ring-[var(--site-accent)] ring-offset-2 ring-offset-white' : ''
                  }`}
                >
                  <span>{state.ctaText}</span>
                  {state.selected === 'cta' ? (
                    <>
                      <SelectionHandles />
                      <DimensionPill width={innerWidth} height={40} />
                    </>
                  ) : null}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive quick inspector bar */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-t border-[var(--site-border)] bg-[var(--site-surface)] px-3.5 py-2.5 text-[11px]">
            <div className="flex items-center gap-1.5">
              <span className="font-medium text-[var(--site-muted)]">{isZh ? '颜色' : 'Fill'}</span>
              <div className="flex items-center gap-1">
                {ACCENT_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.hex}
                    type="button"
                    aria-label={swatch.name}
                    onClick={() => setState((prev) => ({ ...prev, accentHex: swatch.hex, selected: 'cta' }))}
                    style={{ backgroundColor: swatch.hex }}
                    className={`h-4 w-4 rounded-sm border transition-transform ${
                      state.accentHex === swatch.hex
                        ? 'scale-110 border-[var(--site-ink)] ring-1 ring-[var(--site-accent)]'
                        : 'border-black/15 hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-medium text-[var(--site-muted)]">{isZh ? '圆角' : 'Radius'}</span>
              <div className="flex rounded border border-[var(--site-border)] bg-[var(--site-chrome)] p-0.5">
                {RADIUS_OPTIONS.map((radius) => (
                  <button
                    key={radius}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, cardRadius: radius }))}
                    className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors ${
                      state.cardRadius === radius
                        ? 'bg-[var(--site-surface)] font-semibold text-[var(--site-accent)] shadow-2xs'
                        : 'text-[var(--site-muted)] hover:text-[var(--site-ink)]'
                    }`}
                  >
                    {radius}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="font-medium text-[var(--site-muted)]">{isZh ? '内边距' : 'Pad'}</span>
              <div className="flex rounded border border-[var(--site-border)] bg-[var(--site-chrome)] p-0.5">
                {PADDING_OPTIONS.map((pad) => (
                  <button
                    key={pad}
                    type="button"
                    onClick={() => setState((prev) => ({ ...prev, cardPadding: pad }))}
                    className={`rounded-sm px-1.5 py-0.5 font-mono text-[10px] tabular-nums transition-colors ${
                      state.cardPadding === pad
                        ? 'bg-[var(--site-surface)] font-semibold text-[var(--site-accent)] shadow-2xs'
                        : 'text-[var(--site-muted)] hover:text-[var(--site-ink)]'
                    }`}
                  >
                    {pad}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-1.5">
              <span className="font-medium text-[var(--site-muted)]">{isZh ? '宽度' : 'W'}</span>
              <input
                type="range"
                min={276}
                max={348}
                step={4}
                value={state.cardWidth}
                onChange={(e) => setState((prev) => ({ ...prev, cardWidth: Number(e.target.value) }))}
                className="h-1.5 w-16 accent-[var(--site-accent)]"
              />
              <span className="font-mono text-[10px] tabular-nums text-[var(--site-ink)]">
                {state.cardWidth}px
              </span>
            </label>
          </div>
        </div>

        {/* Right: Live home.page.tsx output */}
        <div className="flex min-w-0 flex-col bg-[var(--site-code-bg)] text-[var(--site-code-ink)]">
          <div className="flex items-center justify-between border-b border-[var(--site-code-border)] px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] font-medium text-[#9ab8ff]">pages/pricing.page.tsx</span>
              <span className="inline-flex items-center gap-1 rounded bg-[#1d3055] px-1.5 py-0.5 font-mono text-[10px] text-[#9ab8ff]">
                <Sparkles className="h-2.5 w-2.5" />
                <span>{isZh ? '画布实时同步' : 'Live AST sync'}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={handleCopyTsx}
              className="inline-flex items-center gap-1 rounded border border-[#2c364d] bg-[#161c2a] px-2 py-1 text-[11px] text-[#cbd5e1] transition-colors hover:border-[#7fa4ff] hover:text-white"
            >
              {copiedTsx ? (
                <>
                  <Check className="h-3 w-3 text-[#64c493]" />
                  <span>{isZh ? '已复制' : 'Copied'}</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>{isZh ? '复制 TSX' : 'Copy TSX'}</span>
                </>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-x-auto p-3.5 font-mono text-[11.5px] leading-[1.65]">
            {tsxLines.map((line, idx) => {
              const isHighlighted = line.layer && line.layer === state.selected;
              return (
                <div
                  key={line.id}
                  className={`flex rounded-sm px-2 transition-colors ${
                    isHighlighted ? 'bg-[#356af0]/22 text-white' : 'text-[#b7c4db]'
                  }`}
                >
                  <span className="mr-3 w-4 shrink-0 select-none text-right text-[10px] tabular-nums text-[#53607a]">
                    {idx + 1}
                  </span>
                  <span className="whitespace-pre">{line.text || ' '}</span>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between border-t border-[var(--site-code-border)] px-4 py-2 text-[11px] text-[#8d9ab3]">
            <span>
              {isZh
                ? '点击左侧任意图层或水平拖动蓝色按钮，右侧 TSX 立即更新'
                : 'Click any layer or drag the CTA button horizontally to watch TSX update'}
            </span>
            <span className="hidden font-mono text-[10px] text-[#64c493] sm:inline">valid ✓</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SelectionHandles({ compact = false }: { compact?: boolean }) {
  const size = compact ? 'h-1.5 w-1.5' : 'h-2 w-2';
  return (
    <>
      <span className={`pointer-events-none absolute -left-1 -top-1 ${size} rounded-[1px] border border-[var(--site-accent)] bg-white`} />
      <span className={`pointer-events-none absolute -right-1 -top-1 ${size} rounded-[1px] border border-[var(--site-accent)] bg-white`} />
      <span className={`pointer-events-none absolute -bottom-1 -left-1 ${size} rounded-[1px] border border-[var(--site-accent)] bg-white`} />
      <span className={`pointer-events-none absolute -bottom-1 -right-1 ${size} rounded-[1px] border border-[var(--site-accent)] bg-white`} />
    </>
  );
}

function DimensionPill({ width, height }: { width: number; height: number }) {
  return (
    <span className="pointer-events-none absolute -bottom-6 left-1/2 -translate-x-1/2 rounded bg-[var(--site-accent)] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-white whitespace-nowrap">
      {width} × {height}
    </span>
  );
}
