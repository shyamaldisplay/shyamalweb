# ShyamalSign Admin Panel — Design Directions

Seven distinct UI design directions for the **ShyamalSign** (Shyamal Enterprise) Admin Panel, each anchored on a consistent desktop Dashboard screen (`Dashboard`, `Products`, `Categories`, `Banners`, `Inquiries`, `Customers`, `Billing`, `Reports`, `Settings`) so you can compare layout, typography, contrast, and sidebar personality side by side.

**How to choose:** Review each mockup below for daily comfort (bright office vs. dim showroom), billing speed (data density vs. whitespace), and brand fit (neutral corporate vs. bold red/gold identity), then pick the number that feels easiest to work in for hours every day.

---

## 1. Clean Light Pro

![Design 1](./01-clean-light-pro.png)

**Concept:** Crisp corporate SaaS light workspace with high legibility, soft slate borders, and a dependable royal blue brand accent.

- **Palette:**
  - Background: `#F8FAFC`
  - Surface: `#FFFFFF`
  - Border: `#E2E8F0`
  - Text Primary: `#0F172A`
  - Text Muted: `#64748B`
  - Primary Accent: `#2563EB`
  - Success: `#16A34A`
  - Warning: `#D97706`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `Plus Jakarta Sans` (600/700) — Title `24px`, Section `16px`
  - Body font: `Inter` (400/500/600) — Body `14px`, Small `12px`
- **Layout Notes:**
  - Left sidebar: Fixed white `#FFFFFF` panel with `#E2E8F0` right hairline border; `240px` expanded, `68px` collapsed (icon-only). Active item uses `#EFF6FF` pill with `#2563EB` icon and text.
  - Card radius: `8px` (`10px` on chart/table cards).
  - Spacing scale: `24px` page padding, `16px` grid gap, `20px` card padding.
  - Shadow style: Flat hairline border with ultra-light `0 1px 2px rgba(15, 23, 42, 0.04)`.
- **Component Style:**
  - Buttons: Solid `#2563EB` primary CTA (`8px` radius, `38px` height), crisp `#FFFFFF` outlined secondary buttons.
  - Inputs: `#FFFFFF` fill, `1px solid #CBD5E1`, `#2563EB` focus ring (`2px` soft halo).
  - Table rows: `48px` row height, `1px solid #F1F5F9` horizontal dividers, subtle `#F8FAFC` hover.
  - Status chips: Soft tinted pills (`#DCFCE7`/`#15803D` PAID, `#FEF3C7`/`#B45309` PARTIAL, `#FEE2E2`/`#B91C1C` UNPAID, `#DBEAFE`/`#1D4ED8` NEW).
  - Charts: Rounded-top vertical bars (`6px` top radius) in `#2563EB` over dashed `#E2E8F0` horizontal gridlines.
- **Mobile Behaviour:** Below `1024px`, the `240px` left sidebar hides off-canvas and opens as a `260px` left slide-in drawer with a dark backdrop via a hamburger button in the top bar; stat cards stack 2×2 on tablet and 1-column on mobile.
- **Best for:** Teams that want a familiar, zero-learning-curve corporate admin interface; trade-off is a standard SaaS feel with less visual personality than the brand-led themes.

---

## 2. Premium Dark

![Design 2](./02-premium-dark.png)

**Concept:** Sleek near-black graphite interface with razor-thin borders and a restrained brand-red glow on the active navigation item.

- **Palette:**
  - Background: `#0B0D12`
  - Surface: `#13161E`
  - Border: `#1F2430`
  - Text Primary: `#F3F4F6`
  - Text Muted: `#9CA3AF`
  - Primary Accent: `#EF4444`
  - Success: `#22C55E`
  - Warning: `#F59E0B`
  - Danger: `#F87171`
- **Typography (Google Fonts):**
  - Heading font: `Plus Jakarta Sans` (600/700) — Title `24px`, Section `16px`
  - Body font: `Inter` (400/500) — Body `14px`, Small `12px`
- **Layout Notes:**
  - Left sidebar: Fixed `#13161E` graphite panel with `#1F2430` right border; `240px` expanded, `68px` collapsed. Active `Dashboard` row has a `3px` `#EF4444` left bar and soft `rgba(239, 68, 68, 0.14)` glow.
  - Card radius: `10px`.
  - Spacing scale: `24px` outer padding, `16px` card gap, `20px` internal card padding.
  - Shadow style: Minimal elevation (`0 4px 16px rgba(0, 0, 0, 0.35)`), depth driven by surface contrast and `1px` borders.
- **Component Style:**
  - Buttons: `#EF4444` primary CTA with crisp white text; dark `#1C212C` secondary buttons with `#2A3140` border.
  - Inputs: `#0F1218` inset fill, `1px solid #262C3A`, subtle `#EF4444` focus border.
  - Table rows: `48px` height, `1px solid #1B202B` dividers, `#181C26` row hover.
  - Status chips: Translucent dark-mode pills (`rgba(34,197,94,0.14)` PAID, `rgba(245,158,11,0.14)` PARTIAL, `rgba(239,68,68,0.16)` UNPAID).
  - Charts: Vibrant `#EF4444` rounded vertical bars on subtle `#1D222D` horizontal rules.
- **Mobile Behaviour:** Hamburger button in the top bar slides out the `#13161E` drawer (`260px` wide) with a translucent `#000000/60` overlay; search input collapses behind an icon toggle on narrow viewports.
- **Best for:** Late-evening billing, showroom desks, or operators who prefer low-glare dark mode; trade-off is lower print/sunlight legibility in bright outdoor daylight.

---

## 3. Warm Neutral Luxe

![Design 3](./03-warm-neutral-luxe.png)

**Concept:** Boutique warm ivory and sand surfaces pairing editorial serif headings with a muted gold accent for a refined executive feel.

- **Palette:**
  - Background: `#FAF7F2`
  - Surface: `#FFFDF9` (Sidebar: `#F1ECE1`)
  - Border: `#E6DDD0`
  - Text Primary: `#1F1D1A`
  - Text Muted: `#78716C`
  - Primary Accent: `#B48A3E`
  - Success: `#4D7C4D`
  - Warning: `#C68B2C`
  - Danger: `#B84A39`
- **Typography (Google Fonts):**
  - Heading font: `Playfair Display` (600/700) — Title `28px`, Section `18px`, KPI numbers `26px`
  - Body font: `DM Sans` (400/500/600) — Body `14px`, Small `12px`
- **Layout Notes:**
  - Left sidebar: Slightly deeper sand `#F1ECE1` panel with `#E6DDD0` divider; `240px` expanded, `72px` collapsed. Active item uses a warm `#E7DEC9` pill with `#B48A3E` icon.
  - Card radius: `10px`.
  - Spacing scale: `28px` page padding, `18px` grid gap, `22px` card padding.
  - Shadow style: Whisper-soft warm shadow (`0 2px 8px rgba(31, 29, 26, 0.04)`).
- **Component Style:**
  - Buttons: Muted gold `#B48A3E` primary button (`#9E7732` hover), warm cream outlined secondary buttons.
  - Inputs: `#FFFDF9` fill, `1px solid #DFD5C5`, `#B48A3E` focus border.
  - Table rows: `50px` generous row height, `1px solid #EFE8DC` dividers, subtle `#FAF6EE` hover.
  - Status chips: Desaturated earthy pills (`#E6EFE4`/`#3F6A3F` PAID, `#FBF0D9`/`#9A6818` PARTIAL, `#F9E3DF`/`#9E3828` UNPAID).
  - Charts: Warm `#B48A3E` vertical bars on `#EDE6DA` gridlines.
- **Mobile Behaviour:** Hamburger toggle opens the `#F1ECE1` warm sand drawer (`260px`) from the left; serif titles scale down cleanly (`22px`) to preserve breathing room on phones.
- **Best for:** Business owners who want the admin panel to feel bespoke, calm, and high-trust when showing quotes/invoices alongside clients; trade-off is slightly larger vertical rhythm for heavy data entry.

---

## 4. Soft Glass

![Design 4](./04-soft-glass.png)

**Concept:** Modern, airy pastel canvas with a floating translucent frosted-glass sidebar, rounded corners, and soft blue-violet accents.

- **Palette:**
  - Background: `#EEF4FF` (gradient to `#F3EEFF`)
  - Surface: `rgba(255, 255, 255, 0.72)` (`backdrop-filter: blur(16px)`)
  - Border: `rgba(255, 255, 255, 0.85)`
  - Text Primary: `#1E293B`
  - Text Muted: `#64748B`
  - Primary Accent: `#6366F1`
  - Success: `#10B981`
  - Warning: `#F59E0B`
  - Danger: `#EF4444`
- **Typography (Google Fonts):**
  - Heading font: `Outfit` (600/700) — Title `24px`, Section `16px`
  - Body font: `Plus Jakarta Sans` (400/500/600) — Body `14px`, Small `12px`
- **Layout Notes:**
  - Left sidebar: Floating translucent frosted panel detached `16px` from top/left/bottom edges (`24px` border radius, `236px` expanded, `72px` collapsed). Active item is a solid/gradient `#6366F1` pill with white text and soft glow.
  - Card radius: `20px`.
  - Spacing scale: `24px` canvas padding, `18px` grid gap, `20px` card padding.
  - Shadow style: Diffused ambient glass shadow (`0 10px 30px rgba(99, 102, 241, 0.08)`).
- **Component Style:**
  - Buttons: Pill-rounded (`12px`–`999px`) `#6366F1` primary button, frosted white secondary buttons.
  - Inputs: Full pill search input (`rgba(255,255,255,0.8)`), soft `#C7D2FE` focus ring.
  - Table rows: `48px` rows with `1px solid rgba(226, 232, 240, 0.7)` separators and translucent white hover.
  - Status chips: Rounded pastel pills (`#D1FAE5`/`#047857` PAID, `#FEF3C7`/`#B45309` PARTIAL, `#FEE2E2`/`#B91C1C` UNPAID).
  - Charts: Soft `#818CF8` rounded-top bars (`8px` radius) over faint `#E2E8F0` lines.
- **Mobile Behaviour:** On mobile/tablet, the floating sidebar converts into a rounded frosted slide-in drawer (`12px` inset margin) triggered by a hamburger icon, and `backdrop-filter` strength reduces slightly on low-power devices for smooth scrolling.
- **Best for:** A fresh, contemporary agency/tech look that feels light and inviting; trade-off is slightly lower contrast on low-quality TN monitors and higher GPU blur cost on older office PCs.

---

## 5. Bold Brand Red

![Design 5](./05-bold-brand-red.png)

**Concept:** High-contrast identity pairing a bold crimson left sidebar and oversized KPI figures with a crisp white workspace matching the Shyamal Enterprise catalog look.

- **Palette:**
  - Background: `#F9FAFB`
  - Surface: `#FFFFFF` (Sidebar: `#C81E1E`)
  - Border: `#E5E7EB`
  - Text Primary: `#111827`
  - Text Muted: `#6B7280`
  - Primary Accent: `#C81E1E` (Secondary chart accent: `#1D4ED8`)
  - Success: `#16A34A`
  - Warning: `#D97706`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `Montserrat` (700/800) — Title `24px`, KPI numbers `32px`
  - Body font: `Inter` (400/500/600) — Body `14px`, Small `12px`
- **Layout Notes:**
  - Left sidebar: Full-height bold `#C81E1E` crimson panel with white icons/labels; `240px` expanded, `68px` collapsed. Active `Dashboard` item uses an inverted high-contrast `#FFFFFF` pill with `#C81E1E` text.
  - Card radius: `8px`.
  - Spacing scale: `24px` page padding, `16px` grid gap, `20px` card padding.
  - Shadow style: Clean crisp border + subtle `0 1px 3px rgba(17, 24, 39, 0.06)`.
- **Component Style:**
  - Buttons: Bold `#C81E1E` primary button (`#991B1B` hover), crisp `#111827` outlined secondary buttons.
  - Inputs: `#FFFFFF` fill, `1px solid #D1D5DB`, `#C81E1E` focus ring.
  - Table rows: `48px` rows with clear `#E5E7EB` dividers and strong tabular figures.
  - Status chips: High-saturation solid/semi-solid badges (`#16A34A` PAID, `#F59E0B` PARTIAL, `#DC2626` UNPAID, `#1D4ED8` NEW).
  - Charts: Bold `#DC2626` bars overlaid with a `#1D4ED8` trend line echoing the red-and-blue signage identity.
- **Mobile Behaviour:** Tapping the hamburger menu slides in the full `#C81E1E` branded drawer from the left with a crisp white close button; KPI cards collapse into 2 columns on tablet and 1 column on mobile.
- **Best for:** Strong brand ownership and unmistakable visual energy tied directly to Shyamal Enterprise's red/blue catalog branding; trade-off is that the saturated red sidebar can feel intense during multi-hour accounting sessions.

---

## 6. Minimal Mono

![Design 6](./06-minimal-mono.png)

**Concept:** Calm Swiss editorial monochrome workspace with generous whitespace, ultra-thin `1px` dividers, a slim text-first sidebar, and one tiny cobalt accent.

- **Palette:**
  - Background: `#FFFFFF`
  - Surface: `#FAFAFA`
  - Border: `#E5E5E5`
  - Text Primary: `#0A0A0A`
  - Text Muted: `#737373`
  - Primary Accent: `#1D4ED8`
  - Success: `#15803D`
  - Warning: `#A16207`
  - Danger: `#B91C1C`
- **Typography (Google Fonts):**
  - Heading font: `IBM Plex Sans` (500/600) — Title `22px`, KPI numbers `28px`
  - Body font: `IBM Plex Sans` (400/500) + `IBM Plex Mono` for invoice numbers — Body `14px`, Small `12px`
- **Layout Notes:**
  - Left sidebar: Slim `200px` pure `#FFFFFF` panel (`60px` collapsed), no heavy background blocks, separated by a single `1px solid #E5E5E5` vertical line. Active item is indicated by bold `#0A0A0A` text and a `5px` `#1D4ED8` dot.
  - Card radius: `6px`.
  - Spacing scale: `32px` outer padding, `20px` grid gap, `24px` card padding.
  - Shadow style: None — purely flat Swiss hairline geometry.
- **Component Style:**
  - Buttons: `#1D4ED8` primary CTA (or `#0A0A0A` secondary actions), crisp `6px` radius.
  - Inputs: `#FFFFFF` fill, `1px solid #E5E5E5`, `#0A0A0A` focus border.
  - Table rows: `44px` calm borderless-side rows with `1px solid #F0F0F0` bottom rules.
  - Status chips: Outlined monochrome-first pills (`1px solid #D4D4D4`) with subtle tinted text.
  - Charts: Solid `#171717` matte black bars on whisper-light `#F0F0F0` horizontal rules.
- **Mobile Behaviour:** Hamburger button opens a clean `#FFFFFF` slide-over drawer (`220px`) with a `1px` right border; extra horizontal padding compresses from `32px` to `16px` on phones while keeping table columns horizontally scrollable.
- **Best for:** Distraction-free reading, clean typography lovers, and operators who dislike visual noise; trade-off is that fewer colour cues mean status scanning relies more on reading text badges.

---

## 7. Compact Data Dense

![Design 7](./07-compact-data-dense.png)

**Concept:** Speed-first billing workspace with a collapsed `64px` icon-only left sidebar (expands on hover), tight spacing, structured tables, and an emerald green accent.

- **Palette:**
  - Background: `#F4F6F8`
  - Surface: `#FFFFFF`
  - Border: `#CBD5E1`
  - Text Primary: `#0F172A`
  - Text Muted: `#475569`
  - Primary Accent: `#059669`
  - Success: `#059669`
  - Warning: `#D97706`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `Inter` (600/700) — Title `20px`, Section `14px`
  - Body font: `Inter` (400/500/600, `tabular-nums`) — Body `13px`, Small `11.5px`
- **Layout Notes:**
  - Left sidebar: `64px` collapsed icon-only rail showing the `"SS"` emerald mark and 9 crisp icons (active `Dashboard` in a `40px` `#059669` rounded square); smoothly expands on hover (or pin toggle) to `220px` showing text labels.
  - Card radius: `6px`.
  - Spacing scale: `16px` outer padding, `12px` grid gap, `14px` card padding.
  - Shadow style: Crisp `1px solid #CBD5E1` borders with zero heavy shadows for maximum horizontal table width.
- **Component Style:**
  - Buttons: Compact `34px` height `#059669` primary CTA, tight `6px` radius, keyboard-shortcut friendly.
  - Inputs: Compact `34px` height `#FFFFFF` inputs with `1px solid #CBD5E1`.
  - Table rows: `38px` high-density rows with `#F8FAFC` alternating zebra tint and `tabular-nums` alignment for rupee amounts.
  - Status chips: High-contrast solid compact pills (`#059669` PAID, `#D97706` PARTIAL, `#DC2626` UNPAID).
  - Charts: Crisp `#059669` bars with compact axis labels (`0`, `50k`, `100k`, `150k`).
- **Mobile Behaviour:** Because touch devices lack hover, the `64px` rail hides on mobile and opens via a top-bar hamburger button directly into the full `220px` labeled slide-in drawer; tables keep sticky first columns with smooth horizontal swipe.
- **Best for:** Heavy daily GST invoicing, rapid inventory price updates, and smaller laptop screens (`1280px`–`1366px`); trade-off is a tighter, utilitarian look that feels less spacious than the boutique themes.

---

## Comparison Summary

- **Best for Readability:** **1. Clean Light Pro** (classic `#FFFFFF`/`#F8FAFC` contrast and generous `14px` Inter spacing) and **6. Minimal Mono** (zero visual clutter).
- **Best for Premium Feel:** **3. Warm Neutral Luxe** (editorial serif headings + warm sand/gold restraint) and **2. Premium Dark** (refined graphite + subtle red glow).
- **Best for Heavy Billing Use:** **7. Compact Data Dense** (`64px` icon rail frees up ~176px of extra table width, `38px` zebra-striped rows, `tabular-nums`).
- **Best for Mobile Friendliness:** **1. Clean Light Pro** and **5. Bold Brand Red** (high-contrast solid drawer backgrounds, predictable `8px` cards, clear touch targets without heavy blur effects).

**Reply with the design number you want, plus any tweaks.**
