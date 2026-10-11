# Jifuno — Design Brief

Version 1.0 · 11 Oct 2026
(Doc 4 of 6. Read with `03-APP-FLOW.md`.)

Goal: an **easy-to-operate, Duolingo-style** experience for a 9-year-old on a phone, that feels unmistakably Kenyan and stays the same on every screen.

Where a value is already in the code it is marked **(in code)**. Everything else is a proposal Gardison can change.

---

## 1. Brand

- **Name:** Jifuno (from *jifunza*, "to learn"). Tagline: *Learn. Play. Level Up.* / *Jifunze. Cheza. Shinda.*
- **Personality:** warm, encouraging, playful, proud of Kenya. Like a good older cousin who is also a great teacher.
- **Voice:** short sentences, active verbs, light Kiswahili cheers (Hongera! Vizuri sana! Twende kazi!). Never sarcastic, never shaming.
- **Mascot:** Rafiki (friend), the tutor. Appears on Welcome, in the tutor modal, on empty states and celebrations. One consistent character; art lives in `src/components/welcome/RafikiWavingMascot.tsx` and `src/utils/avatars.ts` today and can be swapped for Lottie/Rive later.
- **Learner avatars:** animals (default `cheetah`), unlockable with level.
- **Level titles (in code):** Safari Scout, Savanna Explorer, Mara Pathfinder, Rift Valley Scholar, Kilimanjaro Trailblazer, Simba Champion, Taifa Master, CBE Innovator, Distinguished Scholar, Grand CBE Legend.

## 2. Colour

Primary palette is emerald green (Kenyan green, fresh, high contrast on dark) with gold for rewards and a Kenyan red used sparingly.

### Core tokens

| Token | Hex | Use |
|---|---|---|
| `--color-primary` | `#10B981` (in code) | Primary buttons, active states, correct answers |
| `--color-primary-hover` | `#059669` (in code) | Hover/pressed |
| `--color-dark-accent` | `#065F46` (in code) | Deep green accents, borders on light |
| `--color-light-tint` | `#ECFDF5` (in code) | Light-mode surfaces, text on dark |
| `--color-bg` | `#06140F` (in code) | Dark-mode page background |
| `--color-card-bg` | `#0B241B` (in code) | Cards on dark |
| `--color-card-hover` | `#0F2F23` (in code) | Card hover |
| `--color-border` | `#134E39` (in code) | Card borders on dark |
| `--color-text` | `#111827` (in code) | Body text on light |
| `--color-text-muted` | `#6B7280` (in code) | Secondary text on light |
| `--color-gold` | `#FBBF24` (proposed; matches `amber-400` already used for coins/XP) | Coins, XP, stars, streak accents |
| `--color-gold-deep` | `#D97706` (proposed) | Gold pressed/borders |
| `--color-red` | `#DC2626` (proposed; flag red) | Errors only, hearts, never large fills |
| `--color-heart` | `#EF4444` (proposed) | Hearts |
| `--color-blue` | `#38BDF8` (proposed) | Info, Science world, links |
| `--color-purple` | `#A78BFA` (proposed; Parent role already purple in code) | Parent area accents |

### Feedback colours (kind, not harsh)

| State | Surface | Border | Text |
|---|---|---|---|
| Correct | `#064E3B` on dark / `#D1FAE5` on light | `#10B981` | `#ECFDF5` / `#065F46` |
| Try again (wrong) | `#431407` / `#FFEDD5` | `#FB923C` | `#FED7AA` / `#9A3412` |
| Info | `#082F49` / `#E0F2FE` | `#38BDF8` | `#BAE6FD` / `#075985` |

Wrong answers use **soft orange, not red**.

### Theme
- Dark theme is the current default **(in code)**. Add a light theme ("Daylight") for classrooms and bright outdoor phone use; default follows the system setting, switchable in `/me`.
- Every colour is a CSS variable (Tailwind 4 `@theme`), never a hardcoded hex in a component.
- **Rename** the Jarvis-era tokens in `src/index.css` (`--color-jarvis-bubble`, `--color-jarvis-text`, etc.) to neutral names (`--color-bubble-bot`, `--color-text-on-dark`).
- Contrast: body text ≥ 4.5:1, large text and UI ≥ 3:1. Check every pair before shipping. Never rely on colour alone (add icons/labels for correct/wrong).

### Kenyan-flag accent
Green, gold (in place of the flag's yellow) and red appear together **only** in celebration confetti and the Welcome hero stripe. Not as UI fill.

## 3. Typography

| Role | Font | Weight | Size (mobile / desktop) |
|---|---|---|---|
| Display (Welcome hero, level-up) | Nunito | 900 | 32 / 48 px |
| H1 screen title | Nunito | 800 | 24 / 32 |
| H2 section | Nunito | 800 | 20 / 24 |
| Body | Nunito | 600 | 16 / 18 |
| Question prompt | Nunito | 700 | 20 / 22 |
| Button label | Nunito | 900 | 16, uppercase optional |
| Caption / helper | Nunito | 600 | 13 / 14 |
| Numbers (XP, coins, timers) | Nunito, tabular numerals | 900 | 16–20 |

- Fallback: `ui-rounded, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif` (the current stack is the system-only version of this).
- Self-host a Latin subset of Nunito (variable font, ≈ 30–40 KB). No Google Fonts request on child screens.
- Minimum body size 16 px. Line height 1.5. Lesson text in short paragraphs (max ~60 characters per line on desktop).
- Support Kiswahili diacritics and long words without clipping; allow text to wrap, never truncate teach-card text.

## 4. Layout, spacing and shape

- **Grid:** 4 px base. Spacing scale 4, 8, 12, 16, 24, 32, 48.
- **Mobile-first**, design at 360 × 780. Content max width 640 px on lesson screens, 1100 px on dashboards.
- **Page gutters:** 16 px mobile, 24 px tablet, 32 px desktop.
- **Radius:** cards `rounded-2xl` (16 px), buttons `rounded-2xl`, chips `rounded-full`, modals 24 px.
- **Borders:** chunky 2 px borders on interactive cards and buttons give the Duolingo "pressable" feel (**in code**: `border-2` with emerald-900/400/500).
- **Depth:** a solid darker "bottom edge" (4 px) on primary buttons that shrinks on press, instead of blurry shadows.
- **Touch targets:** ≥ 48 × 48 px. Space between tappable items ≥ 8 px.
- **Navigation:** mobile bottom tab bar (4 tabs); desktop (≥ 768 px) left sidebar 256–288 px **(in code)**.
- **Safe areas:** respect device notches and the on-screen keyboard (inputs must not be hidden).

## 5. Components

### Buttons
| Type | Look | Use |
|---|---|---|
| Primary | Solid `--color-primary`, white text, 4 px dark bottom edge | Start, Check, Continue |
| Secondary | Transparent, 2 px primary border, primary text | Back, alternatives |
| Reward | Gold fill, dark text | Claim, Shop buy |
| Danger (rare) | Outline red | Delete data, leave quest |
| Disabled | 40% opacity, no edge, `aria-disabled`, reason text below | Not enough coins etc. |
States: default, hover, pressed (edge collapses, 2 px down), focus (3 px ring in `--color-primary`), loading (dots, width stays the same).

### Top HUD
Hearts (❤ x/5 with refill countdown), streak flame (5 visual tiers: 1–2, 3–6, 7–29, 30–99, 100+ days), coins (gold), XP/level. All numbers use `AnimatedCounter`. Always visible on student screens. Existing components: `TopGameHUD`, `HeartHUD`, `StreakFlame`, `AnimatedCounter`.

### Cards
- **Hero quest card:** illustrated Kenyan open-air market scene (canopy stalls, mango and sukuma baskets, Mount Kenya skyline), "Step X of Y", progress bar, "⏱ About 5 min", pulsing Start button. **(in code: `HeroQuestCard`)**
- **Subject/world card:** gradient banner by world theme, icon, mastery ring, locked state with level requirement.
- **Path node:** circle 64 px; states done (gold stars), current (glow + bounce), locked (grey 🔒), boss (crown, larger).
- **Badge:** square tile, coloured when earned, silhouette when locked.
- **Dashboard stat tile:** big number, label, tiny trend arrow.

### Question UIs (all 12 types)
Each type uses the same frame: scenario → prompt → answer area → hint → check bar fixed to the bottom.
| Type | Interaction |
|---|---|
| Multiple choice / Scenario | Large option cards, one selectable, check bar enables on selection |
| True/False | Two big buttons |
| Matching | Tap left item then right item; matched pairs share a colour and a line |
| Ordering | Drag handles with tap-to-move alternative (accessibility) |
| Fill blank | Inline input inside the sentence |
| Number entry | Numeric keypad, unit label (KES, kg, cm, litres) |
| Image label | Image with tappable numbered hotspots |
| Listen & choose | 🔊 button replays audio; options below |
| Reading comprehension | Passage on top (scrollable), question below, passage stays visible |
| Word builder | Word tiles to tap into a sentence bar |
| Kenyan money | Drag/tap notes and coins (KES 5, 10, 20, 50, 100, 200, 500, 1000) to a total |
Feedback bar slides up from the bottom: green (correct) or soft orange (try again), with explanation and [Continue].

### Modals and sheets
Use bottom sheets on mobile, centred dialogs on desktop. Always: a clear close [✕], focus trapped, Esc closes, no dark patterns. **Out of Hearts** modal is warm and offers three equal options (practise, refill with coins, rest). Existing: `OutOfHeartsModal`, `CelebrationModal`.

### Forms
Labels above fields (never placeholder-only), 56 px tall inputs, inline errors in friendly words, password show/hide, large [Continue].

### Empty, loading and error states
- Loading: shimmer skeletons shaped like the final content (`SkeletonLoader`).
- Empty: Rafiki illustration + one sentence + one action.
- Error: short human sentence + [Try again]. Never show stack traces or raw error codes.

## 6. Screen-by-screen look

| Screen | Look and feel |
|---|---|
| Welcome | Savanna sunset background, acacia silhouettes, Rafiki waving, three role cards (green learner, purple parent, blue teacher), Kenyan stripe divider |
| Learn | HUD on top, hero quest card, subject cards in a 2-column grid (1 column on 360 px) |
| Path | Single winding vertical trail, subject colour on nodes, strand headers as banners |
| Lesson player | Almost empty screen: top progress bar, one idea at a time, big bottom button. No bottom tabs while playing |
| Result | Full-screen celebration, count-up numbers, Rafiki cheering |
| Dukani | Market-stall styling: striped canopy header, items as shelf cards with coin prices |
| Me | Large avatar, level ring, badge wall |
| Parent | Calmer, lighter, purple accents, charts and plain-language summaries, little animation |
| Teacher | Dense, table/heat-map oriented, blue accents, desktop-friendly |
| Admin | Utility styling, tables and forms, no mascot |

## 7. Motion and sound

- Durations: micro 120 ms, standard 200–250 ms, celebration up to 1.2 s. Springs for pop-ins, ease-out for exits.
- Allowed properties: `transform`, `opacity` only (GPU-friendly **(in code)**).
- Moments that animate: heart crack, XP/coin count-up with floating `+n`, streak flame flicker, level-up banner, confetti burst, path node unlock.
- Reduced motion: respect the OS setting and the in-app toggle (`jifuno_reduce_motion`); collapse to `{ duration: 0 }`.
- Sound (synthesised, 0 KB): correct, incorrect, level-up, coin, click. Muted with one tap; off by default in classrooms if the teacher sets it.

## 8. Imagery and iconography

- Illustration style: flat, rounded shapes, bold outlines, bright but not neon. Kenyan scenes: market stalls, matatus, shamba rows, Rift Valley, Mount Kenya, Lake Nakuru flamingos, Maasai Mara, acacia trees.
- People are shown with a range of Kenyan skin tones and everyday clothing (school uniforms). Character names: Amina, Juma, Wanjiku, Mwangi, Mwalimu.
- Subject icons are emoji or simple SVG (`CurriculumIcon`). Keep icons consistent within a world.
- Images are optimised SVG or WebP, < 40 KB each, lazy-loaded; every informative image has alt text in both languages.
- No stock photos of real children.

## 9. Accessibility and child-friendliness checklist

- Reading level: Grade-appropriate words; Kiswahili checked by a native speaker.
- Everything usable with touch, keyboard and screen reader; focus visible; `aria-live="polite"` for feedback.
- Text can zoom to 200% without breaking.
- Avoid flashing > 3 times per second.
- Optional **read aloud** on teach cards and questions.
- No timers that punish slow readers; the only timer is heart refill, shown calmly.
- No ads, no external links from learner screens, no purchase prompts that a child can complete alone (parental gate for any future payment).

## 10. Do and don't

| Do | Don't |
|---|---|
| Use one primary action per screen | Put two equal-weight primary buttons side by side |
| Celebrate effort and streaks | Use "wrong", "failed", skull or sad-face shaming |
| Show Kenyan prices, places and names | Use dollars, snow, or generic stock content |
| Keep teach cards to one idea | Fill a card with a wall of text |
| Use tokens from this brief | Invent new colours per screen |
| Test on a 360 px Android | Design only on a desktop monitor |

## 11. Handoff checklist for design work

1. Tokens added to `src/index.css` and used everywhere.
2. Nunito self-hosted and loaded with `font-display: swap`.
3. All 12 question types styled in one visual family.
4. Light and dark themes pass contrast.
5. Reduced-motion and sound toggles verified.
6. Screenshots of Welcome, Learn, Path, Lesson (each question type), Result, Dukani, Me, Parent, Teacher at 360 px and 1280 px attached to the PR.
