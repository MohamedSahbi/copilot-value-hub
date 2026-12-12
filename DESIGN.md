---
name: Copilot Value Hub
description: A coaching, growth and ROI board for GitHub Copilot that runs in the browser
colors:
  # Light theme (src/index.css :root). OKLCH is the source of truth.
  growth-green: "oklch(0.45 0.12 150)"
  on-growth-green: "oklch(0.99 0 0)"
  paper: "oklch(1 0 0)"
  ink: "oklch(0.145 0 0)"
  quiet-wash: "oklch(0.97 0 0)"
  ink-soft: "oklch(0.205 0 0)"
  pencil-grey: "oklch(0.53 0 0)"
  hairline: "oklch(0.922 0 0)"
  control-edge: "oklch(0.556 0 0)"
  alarm-red: "oklch(0.577 0.245 27.325)"
  viz-blue: "#257de0"
  viz-red: "#ec4647"
  viz-neutral: "#e3e3e3"
  # Dark theme (src/index.css .dark)
  growth-green-night: "oklch(0.64 0.13 150)"
  on-growth-green-night: "oklch(0.15 0.01 150)"
  night: "oklch(0.145 0 0)"
  night-card: "oklch(0.205 0 0)"
  night-wash: "oklch(0.269 0 0)"
  night-pencil: "oklch(0.708 0 0)"
  alarm-red-night: "oklch(0.704 0.191 22.216)"
  viz-blue-night: "#338ced"
  viz-red-night: "#eb6263"
  viz-neutral-night: "#4a4a4a"
typography:
  display:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 600
    lineHeight: 1.33
  title:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.43
  label:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.33
  button:
    fontFamily: "Geist Variable, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 500
    lineHeight: 1.43
rounded:
  sm: "0.3rem"
  md: "0.4rem"
  lg: "0.5rem"
  xl: "0.7rem"
  full: "9999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
components:
  button-primary:
    backgroundColor: "{colors.growth-green}"
    textColor: "{colors.on-growth-green}"
    typography: "{typography.button}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-outline:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "36px"
    padding: "8px 16px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "36px"
  button-destructive:
    backgroundColor: "{colors.alarm-red}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    height: "36px"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "16px"
  input:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    height: "36px"
  badge:
    backgroundColor: "{colors.growth-green}"
    textColor: "{colors.on-growth-green}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
  badge-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.full}"
    padding: "2px 8px"
---

# Design

<!-- Written with Impeccable's `document` reference (scan mode) from src/index.css, src/components/ui and the screens as they are on main. Names and the North Star are a first draft: Mohamed can rename anything. -->

## Overview

**Creative North Star: The Open Ledger.** Every number is written down where everyone can see it, with where it came from and how sure it is, next to what people said. Nothing is hidden behind a login and nothing ranks a person.

The look is calm and plain: white paper, near-black ink, one green for "go" and growth, and colour that means something only where a number needs it (score levels, the value chain charts). It should feel like a well-kept notebook a coach brings to a 1:1, not a sales dashboard. Text does most of the work; decoration does almost none.

Built on shadcn/ui (Radix) with Tailwind v4 tokens, so the shapes and spacing stay familiar and the brand lives in the green, the words and the restraint. Not an official GitHub product: no GitHub or Microsoft logos, colours or Octicons.

## Colors

One accent and a neutral scale. Light and dark themes share every role; dark swaps the values in `.dark` and under `prefers-color-scheme: dark`.

- **Growth Green** (`growth-green`, dark `growth-green-night`): primary buttons, the selected tab, focus rings, the logo tile and the first chart series. It means "do this" or "this is you", never "good score".
- **Paper and Ink** (`paper`, `ink`, `night`, `night-card`): page and text. Body text stays at ink, never grey, for reading on a shared screen.
- **Quiet Wash** (`quiet-wash`, `night-wash`): muted panels such as "Who sees your answers", hover fills, secondary buttons.
- **Pencil Grey** (`pencil-grey`, `night-pencil`): helper text, sources, head counts. Checked for AA contrast on paper and on the wash.
- **Hairline** (`hairline`): card and table borders. **Control Edge** (`control-edge`) is darker so inputs, checkboxes and switches meet the 3:1 non-text contrast rule.
- **Alarm Red** (`alarm-red`): destructive actions and errors only.
- **Value chain colours** (`viz-blue`, `viz-red`, `viz-neutral`): diverging scale for the value chain charts, validated with the dataviz skill for each theme. Kept apart from Growth Green so a chart never reads as a button.
- **Status tints** (Tailwind amber, red and green): `-700` borders; badges and notes use `-900` text in light mode and `-200` in dark; inline red text (errors, hints) and the check and cross icons use `-800` / `-300`. Amber is caution (an Estimated number, a low head count, "Not in your Circle", a note about the loaded files); red is "Needs review", a choice the reader should undo (profiles shared for team level shown per person) or a wrong answer in "Before you read this board"; green marks the recommended answer there and a feature that is generally available. A note is a tinted border with no fill (`data-view.tsx`, `split-metrics.tsx`); an answer is a tinted border with a check or cross icon (`leader-check.tsx`). They mark a state, not a brand, so they are not a second accent.
- **Score levels** (`LEVEL_TONE` in `src/data/assessment.ts`): Needs support (red tint), Developing (amber), Good (sky), Great (green), each as a pale fill with dark text plus a coloured dot. The level name is always written or read out too.

### Named Rules

- **Colour never carries meaning alone.** Every coloured score, badge or bar has its words beside it (or in its accessible name).
- **One green.** No second accent. A new feature that "needs" a brand colour uses Growth Green or none. Status tints and score levels are states, not accents.

## Typography

One family, Geist Variable, for everything; tabular figures (`tabular-nums`) wherever numbers line up. The scale is small and dense on purpose: the board is read on a laptop or a projected screen in a retro.

- **Display** (1.875rem / 600, slightly tight): the landing page question, once per app.
- **Headline** (1.5rem / 600): other page titles and big single numbers (counts in a stat tile).
- **Title** (1rem / 600): section headings (`h2`), card titles.
- **Body** (0.875rem / 400): almost all text, form labels, table cells.
- **Label** (0.75rem / 500): badges, table headers, sources, confidence labels, head counts.

Headings are short sentences in sentence case. Small eyebrow labels (label size, uppercase, wide tracking) appear only as group headers inside a panel, such as "On this page" and the value chain step names; never for page or section headings or buttons. The one small heading that uses it is "Try this week" inside a tip card.

## Layout

- Content sits in a centred column with 16 px side padding (24 px from `sm`). Two widths, chosen on purpose (Q2, F19):
  - **Menu pages** (the boards, Reference, Files & data and Settings): `max-w-5xl`, 976 px of content. Wide enough for two cards side by side, and the same for every page in the menu, so the column doesn't jump when you switch.
  - **Reading pages** (Start and What's new): `max-w-4xl`, 848 px, centred, for one question or a list of releases. Paragraphs inside any page stay at `max-w-prose`.
  - The header and footer span `max-w-7xl`.
- A sticky 56 px header holds the name on the left and page controls ("On this page", theme switch) on the right: the top right is where the eye goes after the name (Z pattern).
- A page where you go to do one thing among several (Files & data, decision 227) shows a side list, like a settings page: one kind of thing at a time, so nothing is lost down a long page. Scroll is for reading, not for finding a control. Below `md` the list sits above the content.
- Long tables show 10 rows a page, with a choice of 20, and a search box above them (`table-pager.tsx`). The line under the table says which rows show, or how many match the search.
- **One hero per board** (Mohamed, 9 Dec, decision 181): a board opens with one full-width hero card, the only card with a Quiet Wash fill, giving the answer in Headline size with its number, its words and its source. Supporting cards sit two across from `md`. Cards that still wait for a setting come after the answer; a board that takes files names them all in one "Your files" card after the answer, in the same place in every state, and that card is the only place that loads or removes them (`/me`, ADR-0056). One green button per screen: the hero's step. A card with nothing to show yet is not drawn: the hero says in one line what will fill it. Never more than three plain full-width cards in a row.
- Tables fit the screen without sideways scrolling down to 1024 px: fixed columns, wrapping headers. Only phones scroll a table.
- Side panels ("Where to invest", the open "On this page" box) sit beside the main column only on very wide screens (1536 px and 1700 px); below that they stack or fold into a button.

## Elevation & Depth

Flat, with tonal layers. Cards are separated by a hairline border and a white (or `night-card`) fill, not by shadow. Shadows stay small: `shadow-xs` gives outline buttons and inputs a slight lift, `shadow-sm` marks the open "On this page" box, and `shadow-md` to `shadow-lg` are for what floats over the page (popovers, menus, dialogs).

## Shapes

Soft but not round: `--radius` is 0.5rem. Buttons and inputs use `md` (0.4rem), cards and panels `lg` (0.5rem), small chips `sm`. `full` is for badges (pills), dots and the theme switch. No pill-shaped buttons.

## Components

- **Buttons**: 36 px high (`sm` 32 px, `lg` 40 px), medium weight, `md` corners. Primary is Growth Green; outline, secondary and ghost carry the rest; destructive only for removing data. Focus shows a 2 px outline in the ring colour, offset 2 px. One primary button per card. When a card offers your own next step and the demo, your step comes first as the primary button and **Try the demo** sits next to it as secondary, in that order everywhere.
- **Cards and panels**: hairline border, `lg` corners, 16 px padding, a title (`h2`) and, under it, a one-line pencil-grey explanation of what the card shows and which file unlocks it. On a board card (`Tile`), the top right corner says how sure the number is ("How sure: [Measured]"), and the card ends with "Definition in Reference: Merged PRs per active developer", each KPI's name linking to its entry on Reference. KPI codes (DEP-01) appear only on Reference. Nothing sits between the intro and the number (owner's pick, 11 Dec: option E).
- **How sure** (Q2, F12): confidence is the words "How sure:" followed by an outline badge (Solid, Measured or Estimated), once per card in its top right corner, and again under a number only where that number differs from the card (PR size is Solid on a Measured card) or where a hero holds numbers from several cards (`/value`'s "Since the start"). Never a badge without its words. "Low confidence · 3 people" stays an amber badge: it is a warning, not a grade.
- **Inputs**: 36 px high, Control Edge border, labels above, help text below in pencil grey.
- **Badges**: label size, pill-shaped (`full`). The component's default is the green fill; on screens they are almost always `outline`, or carry a status tint or score level. The low head count warning and score levels use them; Solid, Measured and Estimated always follow the words "How sure:" (see How sure).
- **Score cell**: the level's pale fill and dark text; the overall score gets an inset outline instead of a different shape.
- **Demo bar** (`DemoBar` in `board-frame.tsx`): a strip with a green edge under the board's heading while the demo is on. It says what the demo invents and offers "Leave the demo". The same bar on every page.
- **Change since the start** (`/value`, decision 204): a change says what it means in words, and an arrow shows only which way the number moved ("▼ 11% faster", "▲ 12% more", "1 point fewer"). Never red or green for better or worse. Usage and phases get counts and plain changes ("+3"), never arrows: they are signals, not targets.
- **Empty states**: say what is missing, which file or step fills it, and offer the next action as a button (often "Try the demo").

## Do's and Don'ts

- Do put the source and confidence next to every number, and people's words next to numbers.
- Do write plain, kind, short sentences; explain, never blame.
- Do keep every interactive control reachable and visible by keyboard, with the ring colour.
- Do check new colours in both themes against WCAG 2.1 AA.
- Don't rank or highlight individual people; no leaderboards, no "top performer" colours.
- Don't add a second accent colour, gradients, or decorative illustrations.
- Don't use GitHub or Microsoft logos, colours or icon sets.
- Don't hide content behind hover only; hover adds detail, it never holds the only copy.
