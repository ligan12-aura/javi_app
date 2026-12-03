---
name: Consulta · Ps. Javi
description: A psychologist's agenda, patient files, session notes and monthly accounts, printed as a two-ink risograph.
colors:
  paper: "#ffffff"
  paper-tint: "#fff6fa"
  paper-hover: "#fffafc"
  pink: "#ff3d8b"
  pink-hover: "#ff5a9d"
  pink-deep: "#e0186e"
  pink-text: "#a30f50"
  pink-300: "#ff94bf"
  pink-200: "#ffc2dc"
  pink-100: "#ffe3ef"
  plum: "#4a1438"
  plum-2: "#6e2a57"
  plum-60: "#8a5a78"
  plum-200: "#e2cbd8"
  plum-100: "#f3e7ee"
  rule: "#ecd6e2"
  rule-soft: "#f5e8ef"
  ink: "#3a0f2c"
  ink-soft: "#7a4f6a"
  ok: "#1f7a55"
  ok-bg: "#e3f4ec"
  warn: "#9a5b00"
  warn-bg: "#fff1d6"
  bad: "#b3123f"
  bad-bg: "#ffe0e8"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Figtree, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.6vw, 32px)"
    fontWeight: 750
    lineHeight: 1.1
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "Bricolage Grotesque, Figtree, system-ui, sans-serif"
    fontSize: "clamp(20px, 2.2vw, 26px)"
    fontWeight: 750
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Bricolage Grotesque, Figtree, system-ui, sans-serif"
    fontSize: "21px"
    fontWeight: 750
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Figtree, system-ui, -apple-system, Segoe UI, Roboto, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.45
  label:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 600
  caption:
    fontFamily: "Figtree, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.3
    fontFeature: "tnum"
rounded:
  xs: "3px"
  ev: "8px"
  md: "10px"
  lg: "16px"
  sheet-mobile: "20px"
  pill: "999px"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "22px"
  page-x: "clamp(16px, 3vw, 36px)"
components:
  button-primary:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.plum}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  button-primary-hover:
    backgroundColor: "{colors.pink-hover}"
  button-default:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.plum}"
    rounded: "{rounded.pill}"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.plum}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "5px 12px 5px 8px"
    height: "32px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "9px 12px"
    height: "42px"
  event-sion:
    backgroundColor: "{colors.pink}"
    textColor: "{colors.plum}"
    rounded: "{rounded.ev}"
  event-bethel:
    backgroundColor: "{colors.plum}"
    textColor: "{colors.paper}"
    rounded: "{rounded.ev}"
  event-particular:
    backgroundColor: "{colors.pink-100}"
    textColor: "{colors.plum}"
    rounded: "{rounded.ev}"
---

# Design System: Consulta · Ps. Javi

## Overview

**Creative North Star: "The Two-Ink Practice Ledger"**

The practice is printed as a risograph on white paper with two inks: a fluorescent pink and a deep plum. Every session, note, patient and payment is inked in the colour of the place it belongs to, so the week grid shows at a glance which hour belongs to Rehabilita-Sion, Bethelhouse or Particular. The world refuses the grey SaaS calendar with a single pink accent: neutrals are plum-tinted, structure is drawn with hairline pink-plum rules, and the inks carry meaning rather than decoration.

Density is calm-operational: a 15px body, tabular figures everywhere numbers are compared, 1px rules instead of boxes stacked on boxes. Print material shows up in three places only: pink halftone dots (5px grid), multiply blending where inks overlap, and the 1.5px misregistration of the monthly overprint bar.

**Brand asset.** The user's own logo, `icons/icon.svg` (a crayon-textured yellow sun with a pink psi), is the brand mark. It sits in a circle with a 2px pink ring in the rail and on the login card. It is used as supplied: never recoloured, redrawn or cropped. Its yellow belongs to the logo only.

**Key Characteristics:**
- White paper, pink and plum inks; plum-tinted neutrals, no greys.
- Place is ink: solid pink, solid plum, pink halftone.
- Pill-shaped controls, 16px containers, hairline rules.
- Bricolage Grotesque for headings and big numerals, Figtree for everything else.
- Signature: paid prints over owed with multiply and a 1.5px offset.

## Colors

Two inks on paper, with three quiet status colours reserved for meaning.

### Primary
- **Fluoro Riso Pink** (pink): the primary action, the active nav item, the today marker, Rehabilita-Sion's ink, the paid ink. Text on it is always plum.
- **Pressed Pink** (pink-deep): the now-line, links, caret, form-section labels; the only pink allowed as text on white.
- **Pink tints** (pink-300, pink-200, pink-100): hover borders, dashed empty-state rules, selection, the Particular ground. **Pink text** (pink-text) is the Sion and Particular tag text.

### Secondary
- **Deep Plum Ink** (plum): the rail, headings, names, Bethelhouse's ink, toasts, the theme colour. Plum-2 is its hover and secondary label; plum-60 is meta text (table heads, hours, inactive tabs).
- **Plum tints** (plum-200, plum-100): control borders, segmented-control track, owed-bar ground, Bethelhouse tag ground.

### Neutral
- **Paper** (paper) with **Tinted Paper** (paper-tint, paper-hover) for table heads, the today column and row hover; **Ink** (ink) and **Soft Ink** (ink-soft) for text; **Hairline** (rule) for borders and **Soft Hairline** (rule-soft) for row and grid lines.

### Tertiary (status only)
- **Settled Green** (ok / ok-bg), **Amber** (warn / warn-bg), **Owed Red** (bad / bad-bg): session status (realizada, no asistió), balances (al día, saldo), errors and destructive actions. Never used as decoration or as a place colour.

### Named Rules
**The Place-Is-Ink Rule.** Each place has exactly one ink treatment, repeated on every surface (event block, month chip, swatch, avatar, tag, place tab, agenda bar): Rehabilita-Sion is solid pink with plum text; Bethelhouse is solid plum with white text; Particular is pink-100 with pink halftone dots and a 1 to 1.5px inset pink rule, plum text. Bold text sitting on dots gets a white backing.

**The Two Inks Rule.** Chrome uses only pink and plum on paper. Green, amber and red appear only as status. The logo's yellow never leaves the logo.

**The Plum-On-Pink Rule.** Text on pink is plum (4.7:1), never white. Pink is never body text.

## Typography

**Display Font:** Bricolage Grotesque (600/750 loaded; used at 750), falling back to Figtree
**Body Font:** Figtree (400/500/600/700), falling back to system-ui

**Character:** A soft, slightly quirky grotesk for headings and big numerals over a friendly, open sans for working text. Two families, heavy contrast in weight rather than size.

### Hierarchy
- **Display** (750, clamp 24 to 32px, 1.1): page titles and the patient name, in plum. **Headline** (750, clamp 20 to 26px): the agenda guide words naming the range in view.
- **Title** (750, 21px): sheet titles; 19px for section titles; 20 to 24px numerals (week-day numbers, note dates).
- **Body** (400, 15px, 1.45): working text; panel headings are Figtree 700 16px; 14px in tables, notes and notices. Inputs are 16px to avoid mobile zoom.
- **Label** (600, 13px): field labels, chips, segmented control, buttons (14px).
- **Caption** (700, 12px): tags, status pills, table heads, hour labels (11px).

### Named Rules
**The Tabular Figures Rule.** Times, counts and CLP amounts always use tabular numerals and right-align in tables.

**The Display-For-Names-And-Numbers Rule.** Bricolage is for titles, guide words and big date numerals only; labels, buttons and tables stay in Figtree.

## Layout

App shell: a sticky plum rail on the left and a fluid main column. Page padding is 22px top with clamp(16px, 3vw, 36px) sides. Headers are a wrapping flex row: title, spacer, controls, primary action at the end.

- **Above 1100px:** full rail (232px) with brand, labelled nav and the Registros place sub-nav.
- **761 to 1100px:** icon rail (76px), labels and sub-nav hidden; the Mes summary strip stacks.
- **760px and below:** rail hidden; fixed bottom tab bar (64px plus safe area, 96% white with blur, hairline top); pink FAB (58px) above it; side sheets become bottom sheets with a grab handle; tables swap to card rows; buttons grow to 44px; the agenda guide goes full width above the controls.

Spacing rhythm runs on 6/8/12/16/22px; gaps inside toolbars are 10 to 12px. The week grid uses a 56px hour row with a half-hour hairline, and 56px of hour gutter.

## Elevation & Depth

Flat at rest. Containers are separated by hairline rules on paper, never by shadow. Soft plum-tinted shadows appear only on layers that float above the page: sheets, confirm dialogs, the FAB, toasts, the login card, and an event block on hover. Backdrops are plum at 32%.

### Shadow Vocabulary
- **Lift** (`0 1px 2px rgb(74 20 56 / .06), 0 6px 18px -6px rgb(74 20 56 / .18)`): hovered event block; **Pressed tab** (`0 1px 3px rgb(74 20 56 / .15)`): selected segment.
- **Float** (`0 2px 6px rgb(74 20 56 / .08), 0 24px 48px -16px rgb(74 20 56 / .35)`): sheets, dialogs, FAB, toasts, login card.

### Named Rules
**The Hairline-Not-Shadow Rule.** Panels, tables, the week and month grids and note cards are 1px rule borders on white. A shadow means the thing is floating.

**The Overprint Rule.** Where inks overlap they multiply. In Mes, the pink paid bar prints over the dotted plum owed bar with `mix-blend-mode: multiply`, offset 1.5px right and down, and inks in from the left (0.7s). This misregistered overprint is reserved for paid-versus-owed.

## Shapes

Pill everything you press (buttons, chips, segmented controls, tags, status pills, place tabs, toasts). Containers (panels, tables, week, month, notes, empty states) are 16px. Inputs and nav items are 10px. Event blocks are 8px, month chips 5px, bars 3px. Avatars, swatches, the brand mark, the today marker and the FAB are circles. Halftone dots are the only texture: 5px grid on event blocks and place tabs, 4px on small swatches and bars, 7px for the rail grain and login blobs.

## Components

### Buttons
- **Shape:** full pill (999px), 40px tall (44px on phone), 16px sides; small is 32px.
- **Primary:** pink with plum text, one per view (Nueva sesión, Registrar pago, Guardar).
- **Default:** white with plum-200 border; hover tints paper and turns the border pink-300; presses down 1px.
- **Plum, Ghost, Danger, Icon:** plum fill with white text (hover plum-2); transparent with pink-100 hover (sheet close, cancel); white with red text and pink-red border; square 40px with a 20px stroke icon.

### Chips and Tags
- **Filter chips:** white pill with hairline, a place swatch, 13px semibold; unpressed dims the swatch to 35%.
- **Place tags:** caption pill: pink-100 with pink-text (Sion), plum-100 with plum (Bethelhouse), white with pink-200 inset rule (Particular).
- **Status pills:** agendada plum-100, realizada green, no asistió amber, cancelada muted plum with strikethrough.

### Cards / Containers
- **Style:** white, 16px corners, 1px rule outside and rule-soft between rows, tinted-paper heads and footers, no shadow; 14 to 16px padding, rows 10 to 12px.

### Inputs / Fields
- **Style:** white, 1px plum-200 border, 10px radius, 42px tall, 16px text, pink-deep caret, 13px plum-2 label above. Place picker is pill radios; checked gets a plum border and inset plum ring.
- **Focus:** border turns pink with a 3px pink halo at 18%. Global focus-visible is a 2px pink outline offset 2px.

### Navigation
- **Rail:** plum ground with a pink dot grain screened in from the bottom; brand mark and name at top; items in 15px Figtree on pale pink; active item is a pink pill-cornered block with plum text; sync status dot at the foot.
- **Tab bar (phone):** five items, 22px icons over 11px labels in plum-60; active wraps the icon in a pink pill.
- **Icons:** one hand-drawn set of 24px-grid stroke icons (1.75 stroke, round caps), inline SVG, current colour.

### Agenda Event Blocks
Absolutely placed on the 56px hour grid, 8px corners, bold patient name over time and room. Inked by place (see the Place-Is-Ink Rule). Cancelled fades to 45% with strikethrough; no-show is veiled with white dots; a hover lifts 1px. The now-line is a 2px pink-deep rule with a 10px dot. On phone, month cells reduce sessions to 6px ink bars.

### Sheets, Confirm, Toast
- **Sheet:** forms open in a right-hand sheet (max 520px, 16px left corners, slides in 40px); on phone a bottom sheet (20px top corners, 92dvh max, grab handle). Head has a Bricolage title and a ghost close; foot holds actions.
- **Confirm:** centred 400px dialog, 16px corners, stacked full-width actions with Cancelar last.
- **Toast:** plum pill at bottom centre, above the tab bar on phone; errors in owed red.

### Overprint Bar (signature)
A 14px bar (22px in the per-place summary): owed is plum-100 with plum dots (solid plum-200 for Bethelhouse), paid is solid pink multiplied on top with the 1.5px misregistration. Always paired with the legend and an aria-label stating paid of owed.

## Do's and Don'ts

### Do:
- **Do** ink every session, note, patient avatar and filter in its place treatment, identically across views.
- **Do** keep text on pink plum, and use pink-deep for the rare pink text on white.
- **Do** use tabular figures and right alignment for every time, count and amount.
- **Do** separate content with 1px rule borders on white; keep shadows for floating layers.
- **Do** keep pressable controls pill-shaped and at least 40px tall (44px on phone).
- **Do** use the user's logo `icons/icon.svg` as supplied, ringed in 2px pink.

### Don't:
- **Don't** introduce grey neutrals; every neutral is plum-tinted.
- **Don't** give a place a new hue or a second treatment; three places, three ink treatments.
- **Don't** use green, amber or red outside status, balance and error meaning.
- **Don't** use the misregistered overprint for anything but paid-versus-owed.
- **Don't** pull the logo's yellow into the interface or recolour the logo.
- **Don't** set labels, buttons or table text in Bricolage.
