---
name: "AI Development Radar"
description: "Editorial technical intelligence system on deep ink surfaces with ivory typography, restrained amber focus accents, and tabular monospace telemetry."
---

# AI Development Radar — Design System

## Overview

AI Development Radar is a daily technical intelligence bulletin and queryable data archive for developers tracking AI model releases, ecosystem tooling, and pricing shifts. Its visual language pairs the editorial authority of a high-craft technical dispatch (Hallmark and Impeccable as craft benchmarks) with the calm, high-precision cadence of modern developer telemetry.

The interface is strictly dark-mode, flat, and typographically driven. Information hierarchy is established through scale, tabular alignment, and hairline rules rather than elevated cards, shadows, or decorative chrome.

## Colors

The palette is anchored on a deep matte ink ground (`#111211`) paired with warm ivory text (`#F1EEE6`) to prevent halation while preserving crisp editorial contrast. A single restrained amber accent (`#F0BA63`) marks active focus, primary editorial links, and signals requiring developer attention.

- **Surface & Ink:** Deep ink (`#111211`) forms the primary canvas, stepping slightly outward to `#171817` and `#1B1C1B` for subtle container separation without shadows.
- **Primary Accent (`#F0BA63`):** Reserved strictly for focus states, primary edition links, active navigation indicators, and high-priority Radar Score or breakout signals. Paired with deep amber-ink (`#281800`) for accessible text on amber fills.
- **Hairline Dividers:** Low-contrast neutral outlines (`#272826` and `#464745`) separate dense rows, tables, and editorial columns.
- **Semantic Status:** Restrained green (`#6CC08A`) indicates verified price drops or positive efficiency gains; muted coral (`#FF897D`) indicates deprecations or cost increases.

```yaml
colors:
  primary: "#F0BA63"
  on-primary: "#281800"
  primary-container: "#432C00"
  on-primary-container: "#FFDEAE"
  surface: "#111211"
  surface-container-low: "#171817"
  surface-container: "#1B1C1B"
  surface-container-high: "#232422"
  on-surface: "#F1EEE6"
  on-surface-variant: "#ACABA9"
  outline: "#464745"
  outline-variant: "#272826"
  success: "#6CC08A"
  on-success: "#092916"
  error: "#FF897D"
  on-error: "#410002"
```

## Typography

A disciplined three-family system balances editorial gravitas with dense technical scannability:

- **Headline (`Bitter`):** A restrained, sturdy serif used exclusively for the daily edition headline and detail entity titles. Never used for UI controls or navigation.
- **Body & UI (`Geist`):** Clean neo-grotesque sans-serif for navigation, editorial summaries, prose analysis, and interactive controls.
- **Telemetry (`Geist Mono`):** Monospace with `tabular-nums` for Radar Scores, token pricing, dates, deltas, and the binary brand silhouette grid.

```yaml
typography:
  display-lg:
    fontFamily: "Bitter"
    fontSize: 40px
    fontWeight: 500
    lineHeight: 46px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Bitter"
    fontSize: 28px
    fontWeight: 500
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Bitter"
    fontSize: 32px
    fontWeight: 500
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-lg-mobile:
    fontFamily: "Bitter"
    fontSize: 24px
    fontWeight: 500
    lineHeight: 30px
    letterSpacing: -0.25px
  title-lg:
    fontFamily: "Geist"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.25px
  title-md:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Geist"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Geist"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Geist"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Geist"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Geist"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-lg:
    fontFamily: "Geist Mono"
    fontSize: 22px
    fontWeight: 500
    lineHeight: 28px
    letterSpacing: -0.3px
    fontFeature: "tnum"
  mono-md:
    fontFamily: "Geist Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
    fontFeature: "tnum"
  mono-sm:
    fontFamily: "Geist Mono"
    fontSize: 11px
    fontWeight: 400
    lineHeight: 15px
    letterSpacing: 0.2px
    fontFeature: "tnum"
```

## Layout & Spacing

Desktop layouts (`1440px`) use an asymmetric 12-column editorial grid with generous outer margins (`48px`) and crisp internal gutters (`24px`), allowing the editorial pick and primary context to command wider tracks than secondary telemetry. Mobile layouts (`390px`) collapse to a single-column reading flow with `16px` horizontal margins, prioritizing context first, Video del día second, and key signals third.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 48px
  page-margin-mobile: 16px
```

## Elevation & Depth

Flat architectural surfaces only. Depth is communicated exclusively through subtle tonal steps (`#111211` -> `#171817` -> `#1B1C1B`) and `1px` solid hairline dividers (`#272826`). Drop shadows, backdrop blurs, glassmorphism, and ambient glows are strictly prohibited.

## Shapes

Crisp, technical geometry with minimal corner softening. Interactive controls and flat surface modules use tight radii (`4px` to `6px`), avoiding pill-shaped marketing cards or heavy rounded containers.

```yaml
rounded:
  none: 0px
  sm: 2px
  DEFAULT: 4px
  md: 6px
  lg: 8px
  full: 9999px
```

## Motion & Micro-interaction

Motion follows a restrained, deliberate cadence: instant state feedback on interactive rows and filters (`100ms`), smooth disclosure for raw verification data (`180ms`), and a calm 8-second cycle for the header's binary brand silhouette animation (`2s` formation by groups, `3s` hold, `2s` edge-inward dissolution, `1s` rest). Always honor `prefers-reduced-motion` by rendering a static binary silhouette, and provide an explicit "Pausar animación" control.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  disclosure:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  binary-step:
    duration: 240ms
    delay: 0ms
    timingFunction: linear
```

## Voice & Content Strategy

- **Tone:** Precise, analytical, and verifiable—written in natural Spanish (`es`) for working AI engineers. Zero hype, zero marketing adjectives ("revolucionario", "sin precedentes").
- **Separation of Fact and Analysis:** Editorial judgment ("Qué cambió", "Por qué importa", "Cuándo probarlo") is visually distinct from observed data ("Ver datos originales" with exact values, units, timestamps, and source links). All prototype examples are explicitly labeled as `Datos de muestra`.
- **Capitalisation:** Sentence case across all headings, navigation items, table headers, and action links.
- **Formatting:** Tabular figures (`tabular-nums`), explicit units (`$/1M tokens`, `$/mes`, `ms`, `pts`), and ISO or concise Spanish dates (`3 dic 2026`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
