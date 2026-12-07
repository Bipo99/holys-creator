---
name: Holys Creator
description: A glass monogram on a glacial black stage; the agency site staged as a product launch.
colors:
  ice-0: "#04070a"
  ice-1: "#0a131a"
  ice-2: "#12212b"
  ice-3: "#1c3140"
  glacier: "#eaf4f8"
  frost: "#9ec3d3"
  frost-dim: "#7f9faf"
  cyan: "#8fe3ff"
  hairline: "rgba(158, 195, 211, 0.18)"
  hairline-strong: "rgba(158, 195, 211, 0.36)"
  placeholder: "#6f8e9d"
  alert-coral: "#ff9d8a"
  alert-coral-soft: "#ffb4a6"
typography:
  display:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(2.8rem, 6.4vw, 6rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 116"
  headline:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 5.4vw, 5.2rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.035em"
    fontVariation: "'wdth' 114"
  manifesto:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(2rem, 4.6vw, 4.4rem)"
    fontWeight: 750
    lineHeight: 1.06
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 110"
  title:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 2.2vw, 2rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 112"
  body:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  lede:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(1.05rem, 1.3vw, 1.25rem)"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "0.95rem"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "-0.005em"
    fontVariation: "'wdth' 108"
  readout:
    fontFamily: "'JetBrains Mono', ui-monospace, monospace"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.08em"
    fontFeature: "'tnum' 1"
  wordmark:
    fontFamily: "'Archivo Variable', 'Archivo', system-ui, sans-serif"
    fontSize: "clamp(3rem, 13.5vw, 15rem)"
    fontWeight: 900
    lineHeight: 0.8
    letterSpacing: "-0.045em"
    fontVariation: "'wdth' 125"
rounded:
  focus: "6px"
  field: "0.8rem"
  notice: "0.9rem"
  panel: "1.4rem"
  panel-lg: "1.6rem"
  pill: "999px"
spacing:
  gutter: "clamp(1.25rem, 4vw, 4rem)"
  section: "clamp(6rem, 14vh, 10rem)"
  xs: "0.5rem"
  sm: "1rem"
  md: "1.4rem"
  lg: "2rem"
  xl: "3rem"
  xxl: "4rem"
components:
  button-solid:
    backgroundColor: "{colors.glacier}"
    textColor: "{colors.ice-0}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 1.4rem"
    height: "3rem"
  button-solid-hover:
    backgroundColor: "#ffffff"
    textColor: "{colors.ice-0}"
  button-solid-disabled:
    backgroundColor: "{colors.ice-3}"
    textColor: "{colors.frost-dim}"
  button-solid-sm:
    padding: "0 1.1rem"
    height: "2.5rem"
  button-solid-lg:
    padding: "0 1.8rem"
    height: "3.5rem"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.glacier}"
    rounded: "{rounded.pill}"
    padding: "0 0.95rem"
    height: "2.5rem"
  chip-selected:
    backgroundColor: "{colors.glacier}"
    textColor: "{colors.ice-0}"
  segmented-tab:
    backgroundColor: "transparent"
    textColor: "{colors.frost}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 1.25rem"
    height: "2.75rem"
  segmented-tab-selected:
    backgroundColor: "{colors.glacier}"
    textColor: "{colors.ice-0}"
  field:
    backgroundColor: "rgba(4, 7, 10, 0.55)"
    textColor: "{colors.glacier}"
    rounded: "{rounded.field}"
    padding: "0.8rem 1rem"
  frost-panel:
    backgroundColor: "rgba(10, 19, 26, 0.55)"
    textColor: "{colors.glacier}"
    rounded: "{rounded.panel}"
    padding: "1.4rem"
  frost-panel-form:
    backgroundColor: "rgba(10, 19, 26, 0.72)"
    textColor: "{colors.glacier}"
    rounded: "{rounded.panel-lg}"
    padding: "clamp(1.4rem, 3vw, 2.2rem)"
  deliverable-tag:
    backgroundColor: "transparent"
    textColor: "{colors.glacier}"
    rounded: "{rounded.pill}"
    padding: "0.45rem 0.85rem"
  demo-tag:
    backgroundColor: "transparent"
    textColor: "{colors.frost-dim}"
    typography: "{typography.readout}"
    rounded: "{rounded.pill}"
    padding: "0.4rem 0.55rem"
  nav-link:
    textColor: "{colors.frost}"
  nav-link-hover:
    textColor: "{colors.glacier}"
---

# Design System: Holys Creator

## Overview

**Creative North Star: "The Ice Product Launch"**

The agency is presented the way a hardware maker launches a device: one object on a black stage, giant type, scroll-pinned chapters. The object is the Holys Creator monogram, an H with a rising crossbar, rendered live in WebGL as optical glass. It sits in front of the HOLYS CREATOR wordmark and refracts it; through chromatic dispersion it is the only place colour enters the page. Everything around it is glacial: black-blue ground, glacier-white type, frost-blue secondary text, 1px frost hairlines and pill controls.

Density is low and theatrical. Headlines run very large in expanded, heavy Archivo; body copy stays in normal-width Archivo at a comfortable size. Small JetBrains Mono readouts in the stage corners (IOR, rotation, dispersion, scroll %) give the scene the feel of a measured instrument. Structure comes from hairline rules and whitespace, not containers: the only filled surfaces are the two frosted-glass panels that hold forms.

The page alternates between the transparent 3D stage (hero, manifesto, service chapters, contact) and solid ice sections (method, audience, works, footer) that cover the canvas. The HUD hides and the renderer pauses while a solid section fills the viewport.

**Key Characteristics:**
- One live glass object (the H monogram) carries all colour, through dispersion.
- Black-blue ground at the edge of black (ice-0), with no gradients in the chrome apart from one ice-0 to ice-1 section fade.
- Expanded heavy display type (weight 800 to 900, width 108 to 125%) with tight negative tracking.
- Hairline frost rules for structure; pills for every control and tag.
- Selection shown by inversion: glacier fill, ice-0 text.
- Mono only for small instrument readouts and meta labels.
- Blur-to-sharp reveal motion on a long expo-out ease.

## Colors

A near-monochrome glacial palette: four steps of black-blue ice, one white, two frost blues, one cold cyan signal. Hue lives in the glass, not in the interface.

### Primary
- **Glacier White** (glacier): all headings and primary text, the filled solid button, selected chips and tabs, active rail progress, the wordmark texture behind the glass. The interface's only "loud" value.

### Secondary
- **Frost Blue** (frost): secondary text such as ledes, paragraphs under headlines, nav links at rest, fieldset legends, the companion construction lines in the 3D scene.
- **Dim Frost** (frost-dim): tertiary metadata such as HUD labels, step numerals, the picker footnote, demo tags, inactive rail labels, disabled button text.

### Tertiary
- **Signal Cyan** (cyan): a cold accent used only as a signal: focus outlines, text caret, input focus border, text selection, the glow under the solid button, and the 3D wireframe and floor grid in the "Siti & 3D" chapter. Never a fill for surfaces or text blocks.

### Neutral
- **Ice 0, Abyss** (ice-0): page ground, WebGL clear colour, solid sections, text on glacier fills.
- **Ice 1, Deep Ice** (ice-1): frosted panel tint base, work cover ground, the end of the audience section fade.
- **Ice 2, Shelf Ice** (ice-2): segmented control track tint.
- **Ice 3, Pack Ice** (ice-3): disabled button fill, scrollbar thumb, the giant footer wordmark (a tone-on-tone engraving, decorative and hidden from assistive tech).
- **Hairline** (hairline): section dividers, nav border when scrolled, panel borders, rail tracks.
- **Hairline Strong** (hairline-strong): chip, tag and field borders; the top rule of the method steps.
- **Placeholder** (placeholder): input placeholder text.
- **Alert Coral** (alert-coral) and **Alert Coral Soft** (alert-coral-soft): the only warm values, reserved for form validation (invalid field border, error message text).

### Named Rules
**The Dispersion-Only Colour Rule.** Interface chrome stays within the ice, glacier, frost and cyan family. Saturated hue appears only where the glass refracts light in the WebGL scene; the one warm exception is alert coral for validation errors.

**The Inversion Rule.** Selected and primary states are shown by inverting to a glacier fill with ice-0 text: solid buttons, checked chips, the selected segment. There is no second accent for "active".

## Typography

**Display Font:** Archivo Variable (with Archivo, system-ui, sans-serif)
**Body Font:** Archivo Variable at normal width
**Label/Mono Font:** JetBrains Mono 400 (with ui-monospace)

**Character:** One variable family stretched in two directions: heavy and expanded for launch-scale headlines, normal width and weight for reading. Mono is a quiet instrument voice at the edges.

### Hierarchy
- **Display** (800, clamp(2.8rem, 6.4vw, 6rem), 0.98, width 116%): the hero H1 and the contact headline. On mobile the hero drops to clamp(2.5rem, 11vw, 3.4rem).
- **Headline** (800, clamp(2.4rem, 5.4vw, 5.2rem), 0.98, width 112 to 114%, -0.03 to -0.035em): section headings (method, works), service chapter claims (clamp(2.2rem, 4.4vw, 4.2rem)), and the audience lead (clamp(2.4rem, 5.6vw, 5.4rem)). Capped at 14 to 16ch and balanced.
- **Manifesto** (750, clamp(2rem, 4.6vw, 4.4rem), 1.06, width 110%): the single scroll-lit statement, max 20ch, words lighting from 0.16 to full opacity.
- **Title** (800, clamp(1.5rem, 2.2vw, 2rem), width 112%): method step titles. Smaller titles: work titles (1.3rem, width 108%, line-height 1.15), picker title (700, 1.15rem, width 110%).
- **Body** (400, 1.0625rem, 1.55): running text. Secondary paragraphs are 1.1 to 1.2rem in frost, held to 26ch to 40rem.
- **Lede** (400, clamp(1.05rem, 1.3vw, 1.25rem), 1.5): the hero offer line, max 34rem.
- **Label** (600, 0.95rem, 1, width 108%): button and segment text. Chip and tag text is 0.875rem at 400.
- **Readout** (JetBrains Mono 400, 0.6875rem, 0.08em, tabular figures): HUD corner readouts; also uppercase meta notes (0.06em) and demo tags (0.625rem). Step numerals use 0.75rem.
- **Wordmark** (900, clamp(3rem, 13.5vw, 15rem), 0.8, width 125%, uppercase): footer engraving only. The same 900-weight expanded setting is drawn into the WebGL wordmark texture.

### Named Rules
**The Stretch-With-Scale Rule.** The larger the type, the wider and tighter it runs: labels at width 108%, headlines 112 to 116%, the wordmark 125%, with tracking going from -0.005em down to -0.045em. Body text never stretches.

**The Instrument Mono Rule.** JetBrains Mono is for readouts and small meta labels only (0.625 to 0.75rem, tracked 0.06 to 0.08em). It never sets headlines, buttons or paragraphs.

## Layout

A full-bleed fixed WebGL canvas sits behind all content (z 0); content scrolls over it (z 1), with the HUD (z 2) and fixed nav (z 20) above. Horizontal padding everywhere is the fluid gutter (clamp(1.25rem, 4vw, 4rem)); there is no centred max-width container. Text blocks are held by `ch` or `rem` max-widths and placed off-centre, usually left.

- **Hero:** 100svh, two-column grid (1.25fr / 0.75fr), aligned to the bottom: H1 and lede bottom-left, the call picker bottom-right, 3rem gap. A radial ice-0 vignette behind the copy keeps it legible over the glass.
- **Manifesto:** 170vh with sticky text at 22vh.
- **Services:** 480vh scroll track with a 100svh sticky stage. Chapters swap in place on the left (width min(38rem, 46vw)) while the H moves right. A four-column progress rail sits at the bottom.
- **Solid sections:** vertical padding clamp(6rem, 14vh, 10rem), separated by top hairlines. Method is a four-column ruled grid; works is an offset three-column strip (1.2fr / 0.9fr / 1fr, columns 2 and 3 dropped 5rem and 2rem).
- **Contact:** 100svh, two equal columns, copy bottom-aligned on the left and the form panel on the right; the H moves to the left side of the stage.

Breakpoints: at 1080px the nav links hide, the hero, contact and audience go to one column, and method goes to two columns. At 760px the HUD hides, the hero copy starts at 62svh below the stacked wordmark, chapters pin to the bottom above the rail (rail labels collapse to bars only), every grid goes to a single column, and form actions stretch full width.

Spacing rhythm is rem-based around 0.5 / 1 / 1.4 / 2 / 3 / 4rem, with vh-based clamps for section-scale breathing room.

## Elevation & Depth

Real depth belongs to the WebGL stage: a physically based glass object lit by a cold key light and a blue rim light over a PMREM room environment, a frost halo behind it, and drifting frost particles. The DOM layer stays nearly flat. Elevation is shown with frosted translucency (backdrop blur 18 to 24px with saturate 1.3 to 1.4) and very soft, negative-spread drop shadows that read as darkness under a panel rather than a visible edge. Text over the stage gets a soft ice-0 text-shadow halo for legibility.

### Shadow Vocabulary
- **Signal glow** (`box-shadow: 0 6px 24px -10px rgba(143, 227, 255, 0.5)`; hover `0 10px 34px -10px rgba(143, 227, 255, 0.75)`): under the solid button only.
- **Panel drop** (`box-shadow: 0 30px 60px -30px rgba(0, 0, 0, 0.8)`): the hero call picker.
- **Form drop** (`box-shadow: 0 40px 80px -40px rgba(0, 0, 0, 0.9)`): the contact form panel.
- **Legibility halo** (`text-shadow: 0 2px 30px rgba(4, 7, 10, 0.6)` to `0 1px 18px rgba(4, 7, 10, 0.9)`): headlines and copy placed over the 3D stage.

### Named Rules
**The One Object Rule.** The page has one dimensional object, the glass H, and its chapter companions (construction grid, orbiting posts, ice bars, wireframe). DOM elements never imitate 3D with bevels, hard shadows or faux-glass highlights; they get frost translucency at most.

**The Frost Panel Rule.** Translucent frosted panels are reserved for interactive forms (call picker, contact form). Content never sits in cards.

## Shapes

The form language is pill and hairline. Every control and tag is fully rounded (999px): buttons, chips, segments, deliverable tags, demo tags, the skip link. Panels use large soft corners (1.4rem picker, 1.6rem contact form; the segmented track becomes 1.4rem when it wraps on mobile). Inputs are softer rectangles (0.8rem), notices 0.9rem. Borders are always 1px. Rules are full-bleed hairlines. Work covers are square-cornered 4:5 frames with only a strong top hairline. Icons are inline stroked SVG (1.8 stroke, round caps) sized at 1.1em. The monogram's slanted crossbar is the one recurring angle in the system.

## Components

### Buttons
Confident, luminous, with a single glacier fill.
- **Shape:** full pill (999px), heights 2.5 / 3 / 3.5rem (sm / default / lg).
- **Solid:** glacier fill, ice-0 label in 600 Archivo at width 108%, with the signal glow beneath. An optional trailing arrow icon.
- **Hover / Focus:** fill brightens to pure white, lifts 1px, the glow intensifies, the arrow nudges 3px right (0.4s expo-out). Press scales to 0.98. Focus is a 2px cyan outline at 3px offset.
- **Disabled / sending:** ice-3 fill, dim frost text, no glow, progress cursor.
- There is no secondary or ghost button: secondary actions are text links in frost.

### Chips
- **Style:** transparent pill, 2.5rem tall, strong hairline border, glacier text at 0.875rem with tabular figures. Day chips carry a small uppercase dim-frost weekday prefix.
- **State:** hover brightens the border to frost; checked inverts to glacier fill with ice-0 text. The native input stays in place (invisible) so radio and checkbox semantics are kept. Focus shows a cyan outline on the visible pill.

### Segmented Switch
- A pill track (ice-2 at 50%, strong hairline, 0.3rem inset) holding pill tabs 2.75rem tall in frost text. Hover goes to glacier; the selected tab inverts. Arrow keys move between tabs. Panel content swaps with a blur-out / blur-in (opacity, 10px rise, 6px blur).

### Cards / Containers
- **Corner Style:** no content cards. The two frosted panels use 1.4rem and 1.6rem corners.
- **Background:** ice-1 at 55% (picker) or 72% (contact) over a backdrop blur.
- **Shadow Strategy:** panel drop or form drop (see Elevation & Depth).
- **Border:** 1px hairline.
- **Internal Padding:** 1.4rem (picker), clamp(1.4rem, 3vw, 2.2rem) (contact form).

### Inputs / Fields
- **Style:** 0.8rem radius, strong hairline border, ice-0 at 55% fill, glacier text, cyan caret, 1rem Archivo. Label above in 0.8125rem frost; optional markers in dim frost.
- **Focus:** border turns cyan and the fill deepens to ice-0 at 80%; no outline ring. Hover brightens the border to dim frost.
- **Error:** alert-coral border on the invalid field, alert-coral-soft message text; focus moves to the first invalid field.
- **Checkbox:** native control with glacier accent colour.

### Navigation
- Fixed top bar: monogram plus an uppercase wordmark (HOLYS at 800 / width 118%, CREATOR at 400 in frost), centred frost links at 0.9rem that brighten to glacier on hover, and a small solid "Prenota una call" pill on the right. Transparent over the hero; after 40px of scroll it becomes ice-0 at 62% with an 18px backdrop blur and a hairline bottom border. Links hide below 1080px.

### HUD Readouts (signature)
- Fixed, non-interactive mono readouts in the stage corners: material and IOR top-left, rotation and dispersion bottom-left, scroll % bottom-right. Labels in dim frost, live values in frost with tabular figures. They fade out over solid sections and are hidden under 760px.

### Chapter Rail (signature)
- Four columns along the bottom of the pinned services stage, each a 2px hairline track whose glacier fill scales with chapter progress, with a 0.8125rem label beneath (dim frost, glacier when active). On mobile only the bars remain.

### Tags
- **Deliverable tag:** strong-hairline pill, 0.875rem glacier text, used for "what you get" lists and audience focus areas.
- **Demo tag:** small hairline pill in uppercase mono dim frost. It labels every placeholder project as a demo.

## Do's and Don'ts

### Do:
- **Do** keep the glass H as the only source of hue; let dispersion (glass dispersion 6, IOR 1.52) produce the colour.
- **Do** show selection and primary action by inverting to a glacier fill with ice-0 text.
- **Do** separate sections and groups with 1px hairlines (frost at 18% or 36%) instead of containers.
- **Do** set headlines in Archivo 800 to 900 with the width axis at 108 to 125% and negative tracking; keep body at normal width.
- **Do** reveal with opacity plus blur plus a small rise on cubic-bezier(0.16, 1, 0.3, 1), and switch off idle spin, float and drift under prefers-reduced-motion.
- **Do** mark every placeholder project or demo data point with the mono demo tag or note.
- **Do** keep text over the 3D stage legible with the ice-0 radial vignette or text-shadow halo.

### Don't:
- **Don't** wrap content in cards or tile grids; frosted panels are only for forms.
- **Don't** introduce decorative hues, gradients or a second accent in the interface; cyan is a signal for focus, caret and selection, never a fill.
- **Don't** reuse the Holys Team yellow and black palette or its logo; Holys Creator is a separate identity.
- **Don't** set headlines, buttons or paragraphs in JetBrains Mono.
- **Don't** give DOM elements hard, offset or bevelled shadows; depth belongs to the WebGL object.
- **Don't** square off controls; buttons, chips, tabs and tags are always full pills.
