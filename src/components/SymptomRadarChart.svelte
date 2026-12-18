<script lang="ts">
  /**
   * Per-symptom radar chart. 10 axes — one per MSI symptom — each scaled
   * from 0-12 (the matrix's full range).
   *
   * Reads colors from CSS custom properties so the palette stays in one
   * place (src/styles/global.css).
   */
  import { onMount, onDestroy } from 'svelte';
  import { ensureChartJsRegistered, cssVar, Chart } from '../lib/chart-setup';
  import ChartFigure from './ChartFigure.svelte';

  interface Props {
    labels: string[];
    values: number[];
    canvasId?: string;
  }

  let { labels, values, canvasId }: Props = $props();

  let canvas: HTMLCanvasElement;
  let chart: Chart | null = null;

  /** Add an alpha channel to a hex color string, e.g. #4F2683 + 0.2 -> rgba(...). */
  function rgba(hex: string, alpha: number): string {
    const m = hex.replace('#', '').match(/.{1,2}/g);
    if (!m || m.length < 3) return hex;
    const [r, g, b] = m.map((c) => parseInt(c, 16));
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  /**
   * Wrap an axis label into lines of at most `maxChars` characters, breaking
   * at spaces. Chart.js v4 renders an array of strings as a multi-line label.
   */
  function wrapLabel(label: string, maxChars: number): string | string[] {
    if (label.length <= maxChars) return label;
    const lines: string[] = [];
    let line = '';
    for (const word of label.split(' ')) {
      if (line && (line + ' ' + word).length > maxChars) {
        lines.push(line);
        line = word;
      } else {
        line = line ? `${line} ${word}` : word;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  /**
   * On a phone the canvas is narrow and the labels around the edge get cut
   * off, so below this width the labels use a smaller font and shorter lines.
   */
  const NARROW_PX = 420;
  const isNarrow = () => (chart?.width ?? canvas?.clientWidth ?? 600) < NARROW_PX;

  onMount(() => {
    if (!canvas) return;
    ensureChartJsRegistered();

    const primary = cssVar('--color-primary');
    const gridColor = cssVar('--color-border');
    const textColor = cssVar('--color-text');
    const mutedColor = cssVar('--color-text-muted');
    const background = cssVar('--color-bg');

    chart = new Chart(canvas, {
      type: 'radar',
      data: {
        // Spread to plain arrays — Chart.js mutates/adds properties on these,
        // which conflicts with Svelte 5's $state proxies on prop arrays.
        labels: [...labels],
        datasets: [
          {
            label: 'Symptom values',
            data: [...values],
            backgroundColor: rgba(primary, 0.18),
            borderColor: primary,
            borderWidth: 2,
            pointBackgroundColor: primary,
            pointBorderColor: background,
            pointBorderWidth: 1.5,
            pointRadius: 4,
            pointHoverRadius: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        layout: { padding: 4 },
        scales: {
          r: {
            suggestedMin: 0,
            suggestedMax: 12,
            ticks: {
              stepSize: 3,
              color: mutedColor,
              backdropColor: 'transparent',
              font: { size: 10 },
            },
            grid: { color: gridColor },
            angleLines: { color: gridColor },
            pointLabels: {
              color: textColor,
              font: () => ({ size: isNarrow() ? 9 : 11 }),
              padding: 6,
              callback: (label: string) => wrapLabel(label, isNarrow() ? 11 : 18),
            },
          },
        },
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => `${ctx.label}: ${ctx.parsed.r}`,
            },
          },
        },
      },
    });
  });

  onDestroy(() => {
    chart?.destroy();
    chart = null;
  });
</script>

<ChartFigure caption="Per-symptom Radar Plot" description="Radar chart showing severity scores for each of the ten MSI symptoms" variant="radar">
  <canvas bind:this={canvas} id={canvasId}></canvas>
</ChartFigure>
