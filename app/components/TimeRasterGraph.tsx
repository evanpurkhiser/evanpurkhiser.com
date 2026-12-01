'use client';

import {useEffect, useId, useMemo, useRef, useState, type CSSProperties} from 'react';

import {motion, useReducedMotion} from 'framer-motion';

import {type DateValue, getMonthStarts, toTimestamp} from '../lib/timeRange';

import styles from './TimeRasterGraph.module.css';

export interface TimeRasterDatum {
  start: DateValue;
  end?: DateValue;
  value: number;
}

export interface TimeRasterBucket {
  start: Date;
  end: Date;
  value: number;
}

interface TimeRasterGraphProps {
  active?: boolean;
  data: readonly TimeRasterDatum[];
  start: DateValue;
  end: DateValue;
  'aria-label': string;
  bucketGap?: number;
  bucketWidth?: number;
  className?: string;
  color?: string;
  darkColor?: string;
  emptyColor?: string;
  height?: number;
  intensityExponent?: number;
  loading?: boolean;
  maxBuckets?: number;
  monthTickGap?: number;
  monthTickHeight?: number;
  revealColor?: string;
  revealDarkColor?: string;
  revealWidth?: number;
  scale?: 'linear' | 'log';
  showMonthTicks?: boolean;
  showRevealMonthTicks?: boolean;
  tickColor?: string;
}

const DEFAULT_MAX_BUCKETS = 2016;
const DEFAULT_INITIAL_WIDTH = 800;
const ACCENT_START = 0.72;
const REVEAL_BACKGROUND_INSET = 4;

function rasterExtent(datum: TimeRasterDatum, rangeStart: number, rangeEnd: number) {
  if (!Number.isFinite(datum.value) || datum.value <= 0) {
    return;
  }

  const start = toTimestamp(datum.start);
  if (!Number.isFinite(start) || start >= rangeEnd) {
    return;
  }

  if (datum.end === undefined) {
    return start >= rangeStart ? {start} : undefined;
  }

  const end = toTimestamp(datum.end);
  if (!Number.isFinite(end) || end <= start || end <= rangeStart) {
    return;
  }

  return {
    start: Math.max(start, rangeStart),
    end: Math.min(end, rangeEnd),
    duration: end - start,
  };
}

function createRasterAccumulator(
  startTimestamp: number,
  endTimestamp: number,
  count: number,
) {
  const bucketDuration = (endTimestamp - startTimestamp) / count;
  const values = new Float64Array(count);
  const bucketIndex = (timestamp: number) =>
    Math.min(count - 1, Math.floor((timestamp - startTimestamp) / bucketDuration));

  function add(datum: TimeRasterDatum) {
    const extent = rasterExtent(datum, startTimestamp, endTimestamp);
    if (!extent) {
      return;
    }

    if (extent.end === undefined) {
      values[bucketIndex(extent.start)] += datum.value;
      return;
    }

    const first = Math.max(
      0,
      Math.floor((extent.start - startTimestamp) / bucketDuration),
    );
    const last = Math.min(
      count - 1,
      Math.ceil((extent.end - startTimestamp) / bucketDuration) - 1,
    );
    for (let index = first; index <= last; index++) {
      const bucketStart = startTimestamp + index * bucketDuration;
      const overlap = Math.max(
        0,
        Math.min(extent.end, bucketStart + bucketDuration) -
          Math.max(extent.start, bucketStart),
      );
      values[index] += datum.value * (overlap / extent.duration);
    }
  }

  return {values, bucketDuration, add};
}

export function quantizeTimeRaster(
  data: readonly TimeRasterDatum[],
  start: DateValue,
  end: DateValue,
  bucketCount: number,
): TimeRasterBucket[] {
  const startTimestamp = toTimestamp(start);
  const endTimestamp = toTimestamp(end);
  const count = Math.max(0, Math.floor(bucketCount));
  const duration = endTimestamp - startTimestamp;

  if (!Number.isFinite(duration) || duration <= 0 || count === 0) {
    return [];
  }

  const {values, bucketDuration, add} = createRasterAccumulator(
    startTimestamp,
    endTimestamp,
    count,
  );
  for (const datum of data) {
    add(datum);
  }

  return Array.from(values, (value, index) => ({
    start: new Date(startTimestamp + index * bucketDuration),
    end: new Date(startTimestamp + (index + 1) * bucketDuration),
    value,
  }));
}

function getIntensity(
  value: number,
  maximum: number,
  scale: 'linear' | 'log',
  exponent: number,
) {
  if (value <= 0 || maximum <= 0) {
    return 0;
  }

  const normalized =
    scale === 'log' ? Math.log1p(value) / Math.log1p(maximum) : value / maximum;
  const curved = normalized ** Math.max(0.1, exponent);

  return 0.12 + Math.min(1, curved) * 0.88;
}

function getColorIntensities(
  value: number,
  maximum: number,
  scale: TimeRasterGraphProps['scale'] = 'log',
  exponent = 1,
) {
  const intensity = getIntensity(value, maximum, scale, exponent);

  return {
    dark: Math.min(1, intensity / ACCENT_START),
    accent: Math.max(0, (intensity - ACCENT_START) / (1 - ACCENT_START)),
  };
}

function rasterDimensions(
  width: number,
  maxBuckets: number,
  {
    bucketWidth = 2,
    bucketGap = 1,
    height = 16,
    monthTickGap = 2,
    monthTickHeight = 6,
    showMonthTicks = true,
  }: Pick<
    TimeRasterGraphProps,
    | 'bucketWidth'
    | 'bucketGap'
    | 'height'
    | 'monthTickGap'
    | 'monthTickHeight'
    | 'showMonthTicks'
  >,
) {
  const stripWidth = Math.max(1, Math.floor(bucketWidth));
  const stripGap = Math.max(0, Math.floor(bucketGap));
  const stripSlot = stripWidth + stripGap;
  const bucketCount = Math.min(
    Math.max(1, Math.floor((width + stripGap) / stripSlot)),
    Math.max(1, Math.floor(maxBuckets)),
  );
  const tickHeight = showMonthTicks ? Math.max(0, Math.floor(monthTickHeight)) : 0;
  const tickGap = tickHeight > 0 ? Math.max(0, Math.floor(monthTickGap)) : 0;

  return {
    stripWidth,
    stripSlot,
    bucketCount,
    graphWidth: bucketCount * stripSlot - stripGap,
    height,
    tickHeight,
    tickGap,
    chartHeight: height + tickGap + tickHeight,
  };
}

function rasterLayerStyles({
  color = 'var(--color-orange)',
  darkColor = 'color-mix(in oklch, var(--color-canvas), var(--color-orange) 45%)',
  emptyColor = 'transparent',
  revealColor,
  revealDarkColor,
  revealWidth = 100,
  tickColor = 'var(--color-text-muted)',
}: Pick<
  TimeRasterGraphProps,
  | 'color'
  | 'darkColor'
  | 'emptyColor'
  | 'revealColor'
  | 'revealDarkColor'
  | 'revealWidth'
  | 'tickColor'
>) {
  const shared = {
    '--time-raster-empty': emptyColor,
    '--time-raster-tick': tickColor,
  };
  const baseStyle = {
    ...shared,
    '--time-raster-color': color,
    '--time-raster-dark': darkColor,
  } as CSSProperties;
  const width = Math.max(1, revealWidth);
  const revealStyle = revealColor
    ? ({
        ...shared,
        '--time-raster-color': revealColor,
        '--time-raster-dark': revealDarkColor ?? revealColor,
        '--time-raster-reveal-width': `${width}px`,
        '--time-raster-reveal-half-width': `${width / 2}px`,
      } as CSSProperties)
    : undefined;

  return {emptyColor, baseStyle, revealStyle};
}

function useRasterWidth(maxBuckets: number) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(() =>
    Math.min(DEFAULT_INITIAL_WIDTH, Math.max(1, Math.floor(maxBuckets))),
  );

  useEffect(() => {
    const container = containerRef.current;

    if (!container) {
      return;
    }

    const updateWidth = () =>
      setWidth(Math.floor(container.getBoundingClientRect().width));
    const observer = new ResizeObserver(updateWidth);

    updateWidth();
    observer.observe(container);

    return () => observer.disconnect();
  }, []);

  return {containerRef, width};
}

export default function TimeRasterGraph(props: TimeRasterGraphProps) {
  const {
    active = false,
    data,
    start,
    end,
    'aria-label': ariaLabel,
    className,
    intensityExponent,
    loading = false,
    maxBuckets = DEFAULT_MAX_BUCKETS,
    scale,
    showRevealMonthTicks = true,
  } = props;
  const {containerRef, width} = useRasterWidth(maxBuckets);
  const maskId = `time-raster-reveal-${useId().replaceAll(':', '')}`;
  const prefersReducedMotion = useReducedMotion();

  const {
    stripWidth,
    stripSlot,
    bucketCount,
    graphWidth,
    height,
    tickHeight,
    tickGap,
    chartHeight,
  } = rasterDimensions(width, maxBuckets, props);
  const {emptyColor, baseStyle, revealStyle} = rasterLayerStyles(props);
  const buckets = useMemo(
    () => quantizeTimeRaster(data, start, end, bucketCount),
    [bucketCount, data, end, start],
  );
  const maximum = Math.max(0, ...buckets.map(bucket => bucket.value));
  const graphClassName = [styles.graph, className].filter(Boolean).join(' ');
  const startTimestamp = toTimestamp(start);
  const duration = toTimestamp(end) - startTimestamp;
  const monthStarts = useMemo(() => getMonthStarts(start, end), [end, start]);

  const renderBuckets = () =>
    buckets.map((bucket, index) => {
      const intensity = getColorIntensities(
        bucket.value,
        maximum,
        scale,
        intensityExponent,
      );

      return (
        <rect
          className={styles.bucket}
          style={
            {
              '--time-raster-dark-intensity': `${intensity.dark * 100}%`,
              '--time-raster-color-intensity': `${intensity.accent * 100}%`,
            } as CSSProperties
          }
          x={index * stripSlot}
          y={0}
          width={stripWidth}
          height={height}
          key={bucket.start.getTime()}
        />
      );
    });

  const renderMonthTicks = () =>
    tickHeight > 0 &&
    duration > 0 &&
    monthStarts.map(monthStart => (
      <rect
        className={styles.monthTick}
        x={Math.round(((monthStart - startTimestamp) / duration) * graphWidth)}
        y={height + tickGap}
        width={1}
        height={tickHeight}
        key={monthStart}
      />
    ));

  return (
    <div
      className={styles.container}
      style={
        {
          '--time-raster-chart-height': `${chartHeight}px`,
          '--time-raster-height': `${height}px`,
          '--time-raster-empty': emptyColor,
        } as CSSProperties
      }
      ref={containerRef}
    >
      {loading ? (
        <div
          className={styles.placeholder}
          role="img"
          aria-label={`${ariaLabel}, loading`}
        />
      ) : (
        bucketCount > 0 && (
          <>
            <svg
              className={`${graphClassName} ${styles.baseLayer}`}
              style={baseStyle}
              height={chartHeight}
              viewBox={`0 0 ${graphWidth} ${chartHeight}`}
              preserveAspectRatio="none"
              shapeRendering="crispEdges"
              role="img"
              aria-label={ariaLabel}
            >
              {renderBuckets()}
              {renderMonthTicks()}
            </svg>
            {revealStyle && (
              <svg
                className={`${graphClassName} ${styles.colorLayer}`}
                style={revealStyle}
                height={chartHeight}
                viewBox={`0 0 ${graphWidth} ${chartHeight}`}
                preserveAspectRatio="none"
                shapeRendering="crispEdges"
                aria-hidden="true"
              >
                <mask
                  id={maskId}
                  x={-REVEAL_BACKGROUND_INSET}
                  y={-REVEAL_BACKGROUND_INSET}
                  width={graphWidth + REVEAL_BACKGROUND_INSET * 2}
                  height={chartHeight + REVEAL_BACKGROUND_INSET * 2}
                  maskUnits="userSpaceOnUse"
                >
                  <motion.rect
                    className={styles.revealMask}
                    y={-REVEAL_BACKGROUND_INSET}
                    height={chartHeight + REVEAL_BACKGROUND_INSET * 2}
                    initial={false}
                    animate={{scaleX: active ? 1 : 0}}
                    transition={
                      prefersReducedMotion
                        ? {duration: 0}
                        : {duration: 0.15, ease: [0.22, 1, 0.36, 1]}
                    }
                  />
                </mask>
                <g mask={`url(#${maskId})`}>
                  <rect
                    className={styles.colorBackdrop}
                    x={-REVEAL_BACKGROUND_INSET}
                    y={-REVEAL_BACKGROUND_INSET}
                    width={graphWidth + REVEAL_BACKGROUND_INSET * 2}
                    height={height + REVEAL_BACKGROUND_INSET * 2}
                  />
                  {renderBuckets()}
                  {showRevealMonthTicks && renderMonthTicks()}
                </g>
              </svg>
            )}
          </>
        )
      )}
    </div>
  );
}
