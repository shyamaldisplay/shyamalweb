# ShyamalSign Public Website — Design Directions

Seven distinct, full-page design directions for the **ShyamalSign** (Shyamal Enterprise, Surat) public website. All 7 use the same unified brand orange **`#EA580C`** on a text-only **"ShyamalSign"** wordmark, the same persistent navigation/search/quote/footer/WhatsApp elements, and identical Surat display-product sample data so you can compare layout, hierarchy, and visual mood fairly.

**How to choose:** Decide first who your primary visitor is—walk-in retail buyers (1 or 6), bulk print/event agencies (3 or 7), or high-impact brand clients (2, 4, or 5)—and compare the desktop homepage and mobile layout side by side below.

---

## 1. Clean Retail

![Design 1 Home](./01-clean-retail/home.png)
![Design 1 Mobile Home](./01-clean-retail/mobile-home.png)

All screens: [Products](./01-clean-retail/products.png) · [Category](./01-clean-retail/category.png) · [Product Detail](./01-clean-retail/product-detail.png) · [About & Contact](./01-clean-retail/about-contact.png) · [Inquiry Modal](./01-clean-retail/inquiry-modal.png)

**Concept:** Conventional, friendly light storefront with a split product hero, icon-style category tiles, and crisp 4-column product cards.

- **Palette:**
  - Background: `#F8FAFC`
  - Surface: `#FFFFFF`
  - Border: `#E2E8F0`
  - Text Primary: `#0F172A`
  - Text Muted: `#64748B`
  - Brand Orange: `#EA580C`
  - Secondary Accent: `#1D4ED8`
  - Success: `#16A34A`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `Poppins` (600/700/800) — Hero Title `44px`, Section Title `24px`
  - Body font: `Inter` (400/500/600) — Body `14px`, Small `12px`
  - Wordmark styling: `ShyamalSign` in `Poppins` 800, `23px`, `-0.03em` tracking, `#EA580C` text with a solid `3px` orange underline.
- **Layout Notes:**
  - Header: `72px` white bar with wordmark left, 5-link nav center, `240px` search input + orange `Get Quote` CTA right.
  - Hero: Asymmetric `1.1fr / 0.9fr` split—headline & dual CTAs left, featured Gazebo Tent card with live price right.
  - Category section: 5-column horizontal row of centered square-ish tile cards with item counts.
  - Product card: `12px` radius card with `180px` image top, category label, title, short spec, GST-inclusive price, and dual `View Details` / `Get Quote` buttons.
  - Listing page: Top horizontal filter bar (category, price range, `Has published price only` toggle, sort) above a 4-column grid + pagination.
  - Product detail: Sticky 2-column split—main gallery + 4 thumbnails left, price box, Size/Colour chips, CTAs, and bordered spec table right.
  - Footer: Dark `#0F172A` 3-column grid (brand + GSTIN, quick links, Surat contact).
- **Component Style:**
  - Buttons: `8px` radius, `40px` height (`#EA580C` primary, `#FFFFFF` + `#CBD5E1` outline secondary, `#16A34A` WhatsApp).
  - Inputs: `38px`–`40px` height, `#F8FAFC`/`#FFFFFF` fill, `1px solid #CBD5E1`.
  - Chips: Pill badges (`999px`) for Featured tags and `8px` rounded chips for variant selectors.
  - Cards: `12px` radius, `1px solid #E2E8F0`, `0 2px 8px rgba(15,23,42,0.04)`.
  - Image treatment: Neutral `#F1F5F9` backdrop with subtle scale-on-hover inside `overflow: hidden`.
  - Hover & motion: `200ms` shadow elevation and image zoom (`1.04x`) on cards.
- **Mobile Behaviour (`390px`):** Hamburger drawer on left of wordmark, full-width search bar below header, 2×2 category grid, single-column stacked product cards, swipeable gallery on detail, floating bottom-right WhatsApp pill.
- **Best for:** General customers and first-time buyers who want an intuitive retail catalog; trade-off is a familiar e-commerce feel that relies on good product photography to stand out.

---

## 2. Bold Editorial

![Design 2 Home](./02-bold-editorial/home.png)
![Design 2 Mobile Home](./02-bold-editorial/mobile-home.png)

All screens: [Products](./02-bold-editorial/products.png) · [Category](./02-bold-editorial/category.png) · [Product Detail](./02-bold-editorial/product-detail.png) · [About & Contact](./02-bold-editorial/about-contact.png) · [Inquiry Modal](./02-bold-editorial/inquiry-modal.png)

**Concept:** High-contrast black, white, and orange poster aesthetic with centered wordmark, oversized uppercase type, and numbered list rows.

- **Palette:**
  - Background: `#FFFFFF`
  - Surface: `#F4F4F5` (Hero/Footer: `#09090B`)
  - Border: `#18181B`
  - Text Primary: `#09090B`
  - Text Muted: `#52525B`
  - Brand Orange: `#EA580C`
  - Secondary Accent: `#F59E0B`
  - Success: `#16A34A`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `Space Grotesk` (600/700) — Hero Title `64px` uppercase, Section Title `32px` uppercase
  - Body font: `Inter` (400/500/600) — Body `14px`, Small `12px`
  - Wordmark styling: `SHYAMALSIGN.` in `Space Grotesk` 700 uppercase, `22px`, `0.06em` letter-spacing, `#EA580C` with trailing dot.
- **Layout Notes:**
  - Header: `74px` 3-column grid with split nav left/right and centered wordmark (`2px solid #09090B` bottom rule).
  - Hero: Full-bleed `#09090B` black band with `4px` orange bottom border, huge `64px` stacked uppercase display headline, and dark-framed hero illustration.
  - Category section: Full-width numbered horizontal list rows (`01`–`05`) with descriptions, counts, and arrows.
  - Product card: `340px` tall poster card with sharp `1.5px` black border and dark bottom gradient overlay holding uppercase title and price.
  - Listing page: Bold uppercase category pills bar + 4-column poster card grid.
  - Product detail: Full-width stacked layout—wide hero gallery + vertical thumbnail strip on top, 2-column specs & `#F4F4F5` purchase box below.
  - Footer: Stark `#09090B` block with `4px` `#EA580C` top accent stripe.
- **Component Style:**
  - Buttons: Sharp `0px` corners, `42px` height, uppercase `Space Grotesk` labels.
  - Inputs: `1.5px solid #09090B` rectangular fields.
  - Chips: Sharp bordered rectangular tags for sizes/colours and filters.
  - Cards: Sharp `0px` corners with `1.5px`–`2px` solid `#09090B` borders.
  - Image treatment: High-contrast `#F4F4F5` canvas behind dark gradient footer overlay.
  - Hover & motion: Snappy `150ms` border-color shift to `#EA580C` and subtle arrow translate.
- **Mobile Behaviour (`390px`):** Centered wordmark with left hamburger icon and compact `Quote` button, stacked dark hero, condensed numbered category rows, single-column poster cards.
- **Best for:** Standing out from typical industrial suppliers with strong agency appeal; trade-off is less room for dense multi-spec tables on small screens.

---

## 3. B2B Catalog

![Design 3 Home](./03-b2b-catalog/home.png)
![Design 3 Mobile Home](./03-b2b-catalog/mobile-home.png)

All screens: [Products](./03-b2b-catalog/products.png) · [Category](./03-b2b-catalog/category.png) · [Product Detail](./03-b2b-catalog/product-detail.png) · [About & Contact](./03-b2b-catalog/about-contact.png) · [Inquiry Modal](./03-b2b-catalog/inquiry-modal.png)

**Concept:** Dense, procurement-ready wholesale catalog with utility bar, mega-menu strip, SKU codes, left filter sidebar, and variant pricing matrix.

- **Palette:**
  - Background: `#F1F5F9`
  - Surface: `#FFFFFF`
  - Border: `#CBD5E1`
  - Text Primary: `#0F172A`
  - Text Muted: `#475569`
  - Brand Orange: `#EA580C`
  - Secondary Accent: `#0369A1`
  - Success: `#16A34A`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `IBM Plex Sans` (600/700) — Hero Title `32px`, Section Title `18px`
  - Body font: `IBM Plex Sans` (400/500/600) + `IBM Plex Mono` for SKUs/prices — Body `13px`, Small `11.5px`
  - Wordmark styling: `ShyamalSign` in `IBM Plex Sans` 700, `21px`, `#EA580C`, paired with a small bordered `B2B` tag.
- **Layout Notes:**
  - Header: Three-tier bar—`32px` dark utility bar (GSTIN, phone, email, hours), `64px` main bar with wide SKU/keyword search, and `36px` category mega-strip.
  - Hero: Compact trade portal card with quick KPI summary tiles (`86 SKUs`, `18% GST`, `Surat`, `Pan-India`).
  - Category section: Dense 5-column horizontal icon-and-count cards.
  - Product card: `6px` radius compact card showing monospace SKU badge, category tag, `140px` image, specs, and inline `Rs` + `Select`/`Get Quote`.
  - Listing page: Permanent `250px` left filter sidebar (categories with counts, rupee min/max inputs, priced-only checkbox) + 3-column grid.
  - Product detail: Left gallery + right variant/price matrix table + tabbed `Specifications / Description / Enquiry` panel.
  - Footer: Compact `#0F172A` 3-column trade directory.
- **Component Style:**
  - Buttons: `5px` radius, `36px` compact height (`#EA580C` primary, `#0369A1` secondary).
  - Inputs: `36px` crisp bordered inputs (`1px solid #CBD5E1`).
  - Chips: Monospace SKU badges (`#F1F5F9`) and inline stock indicator.
  - Cards: `6px` radius, flat `1px solid #CBD5E1` borders for scan speed.
  - Image treatment: Contained inside `1px` bordered boxes on `#F8FAFC`.
  - Hover & motion: Minimal `120ms` border highlight (`#0369A1` / `#EA580C`) with zero heavy animations.
- **Mobile Behaviour (`390px`):** Utility bar shows phone + GSTIN, collapsible hamburger menu holds the mega-menu categories, listing filters move into a slide-up "Filter" sheet, variant matrix scrolls horizontally.
- **Best for:** Print houses, repeat dealers, and bulk buyers comparing SKUs and GST rates quickly; trade-off is higher visual density that feels utilitarian rather than brand-storytelling.

---

## 4. Warm Showcase

![Design 4 Home](./04-warm-showcase/home.png)
![Design 4 Mobile Home](./04-warm-showcase/mobile-home.png)

All screens: [Products](./04-warm-showcase/products.png) · [Category](./04-warm-showcase/category.png) · [Product Detail](./04-warm-showcase/product-detail.png) · [About & Contact](./04-warm-showcase/about-contact.png) · [Inquiry Modal](./04-warm-showcase/inquiry-modal.png)

**Concept:** Warm cream and sand gallery pairing editorial serif headings and generous whitespace with a transparent hero header and masonry category cards.

- **Palette:**
  - Background: `#FAF6F0`
  - Surface: `#FFFDF9` (Secondary Sand: `#F2EBE0`)
  - Border: `#E5DBC9`
  - Text Primary: `#2C221E`
  - Text Muted: `#786B61`
  - Brand Orange: `#EA580C`
  - Secondary Accent: `#92400E`
  - Success: `#16A34A`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `Playfair Display` (600/700, italic accent) — Hero Title `50px`, Section Title `32px`
  - Body font: `DM Sans` (400/500/600) — Body `14px`, Small `12px`
  - Wordmark styling: `ShyamalSign` in `Playfair Display` 700 italic, `25px`, `#EA580C`.
- **Layout Notes:**
  - Header: `78px` transparent gradient bar overlaid onto the hero on Home; `#FFFDF9` bar on interior pages.
  - Hero: Full-width warm espresso-brown showcase banner with serif headline and framed tent preview.
  - Category section: Asymmetric masonry—2 large horizontal sand cards on row 1 + 3 balanced portrait cards on row 2.
  - Product card: Airy 3-column gallery cards (`14px` radius) with `#F2EBE0` image frame and pill `View`/`Get Quote` action.
  - Listing page: Centered serif title + floating pill filter bar + 3-column grid.
  - Product detail: Large `1.25fr` left gallery + narrow `0.75fr` editorial column with hairline-bordered spec rows.
  - Footer: Deep espresso `#2C221E` 3-column footer with warm sand typography.
- **Component Style:**
  - Buttons: Full-pill (`999px`), `42px` height (`#EA580C` primary, `#CBBBA4` outline).
  - Inputs: `10px` radius `#FFFDF9` inputs with `#E5DBC9` borders.
  - Chips: Soft pill variant selectors (`#FFF7ED` active).
  - Cards: `14px` radius, `1px solid #E5DBC9`, shadowless warm minimalism.
  - Image treatment: Muted sand `#F2EBE0` backdrop harmonizing with the orange brand accents.
  - Hover & motion: Smooth `300ms` ease-out lift (`-2px`) on cards.
- **Mobile Behaviour (`390px`):** Espresso header blends cleanly into stacked hero, masonry categories collapse into 2-column sand tiles, single-column airy product cards with wide touch pills.
- **Best for:** Positioning Shyamal Enterprise as a premium, design-forward partner for corporate events and boutiques; trade-off is more scrolling per product compared to compact grids.

---

## 5. Dark Showroom

![Design 5 Home](./05-dark-showroom/home.png)
![Design 5 Mobile Home](./05-dark-showroom/mobile-home.png)

All screens: [Products](./05-dark-showroom/products.png) · [Category](./05-dark-showroom/category.png) · [Product Detail](./05-dark-showroom/product-detail.png) · [About & Contact](./05-dark-showroom/about-contact.png) · [Inquiry Modal](./05-dark-showroom/inquiry-modal.png)

**Concept:** Charcoal and black backlit showroom with warm orange spotlight glows, horizontal category strip, and floating product detail panel.

- **Palette:**
  - Background: `#090A0F`
  - Surface: `#12141C`
  - Border: `#232736`
  - Text Primary: `#F8FAFC`
  - Text Muted: `#94A3B8`
  - Brand Orange: `#EA580C`
  - Secondary Accent: `#38BDF8`
  - Success: `#22C55E`
  - Danger: `#EF4444`
- **Typography (Google Fonts):**
  - Heading font: `Outfit` (600/700/800) — Hero Title `48px`, Section Title `24px`
  - Body font: `Plus Jakarta Sans` (400/500/600) — Body `14px`, Small `12px`
  - Wordmark styling: `SHYAMALSIGN` in `Outfit` 800 uppercase, `22px`, `0.08em` tracking, `#EA580C`.
- **Layout Notes:**
  - Header: Translucent dark `#090A0F` bar with `#232736` bottom border, dark pill search, and glowing orange `Get Quote`.
  - Hero: Asymmetric split with a radial orange spotlight stage showcasing the Gazebo Tent (`360° View` indicator).
  - Category section: Horizontal scroll-row of 5 dark illuminated cards (`12 models` / `24 models`).
  - Product card: 3-column dark cards (`14px` radius) with subtle spotlight gradient behind images and orange border/glow on hover.
  - Listing page: Dark header strip with compact dropdown pills + 3-column showroom grid.
  - Product detail: Centered spotlight product stage paired with a floating dark translucent info panel (`rgba(18,20,28,0.88)`), specs card below.
  - Footer: Deep `#050608` footer with crisp white headings.
- **Component Style:**
  - Buttons: `10px` radius `#EA580C` primary with ambient orange shadow (`0 6px 20px rgba(234,88,12,0.3)`).
  - Inputs: `#090A0F` dark inset inputs (`1px solid #232736`).
  - Chips: Translucent glowing chips (`rgba(234,88,12,0.18)` active).
  - Cards: `14px` radius `#12141C` with `#232736` border.
  - Image treatment: Centered radial backlight (`rgba(234,88,12,0.14)`) making LED frames and tents pop.
  - Hover & motion: Border illumination to `#EA580C` and subtle glow expansion (`220ms`).
- **Mobile Behaviour (`390px`):** Dark top bar with hamburger drawer, full-width spotlight hero card, horizontal-scrollable or 2×2 category cards, stacked dark product cards.
- **Best for:** Showcasing LED clip-on frames, illuminated signage, and modern event hardware; trade-off is that white-background product photos uploaded later need clean cutouts or dark-friendly framing.

---

## 6. Friendly Rounded

![Design 6 Home](./06-friendly-rounded/home.png)
![Design 6 Mobile Home](./06-friendly-rounded/mobile-home.png)

All screens: [Products](./06-friendly-rounded/products.png) · [Category](./06-friendly-rounded/category.png) · [Product Detail](./06-friendly-rounded/product-detail.png) · [About & Contact](./06-friendly-rounded/about-contact.png) · [Inquiry Modal](./06-friendly-rounded/inquiry-modal.png)

**Concept:** Warm peach-tinted off-white layout with large rounded corners, organic blob hero, pastel category cards, and pill controls.

- **Palette:**
  - Background: `#FFF9F5`
  - Surface: `#FFFFFF` (Peach Surface: `#FFEDD5`)
  - Border: `#FED7AA`
  - Text Primary: `#1F2937`
  - Text Muted: `#6B7280`
  - Brand Orange: `#EA580C`
  - Secondary Accent: `#0EA5E9`
  - Success: `#16A34A`
  - Danger: `#EF4444`
- **Typography (Google Fonts):**
  - Heading font: `Nunito` (700/800) — Hero Title `44px`, Section Title `26px`
  - Body font: `Plus Jakarta Sans` (400/500/600) — Body `14px`, Small `12px`
  - Wordmark styling: `ShyamalSign` in `Nunito` 800, `24px`, `-0.02em` tracking, `#EA580C`.
- **Layout Notes:**
  - Header: Floating full-pill white header (`border-radius: 999px`) inside `16px` top margin with pill active nav highlight.
  - Hero: Soft peach gradient card containing headline, stat pill chips (`500+ Surat Clients`, `18% GST Included`, `Fast Dispatch`), and an organic rounded blob frame on the right.
  - Category section: 5 pastel-tinted `24px`-rounded cards (peach, sky, mint, butter, rose).
  - Product card: 3-column `24px`-radius cards with `18px`-rounded image frames, sky-blue category pills, and full-pill CTA buttons.
  - Listing page: Top rounded category/has-price pill bar + 3-column grid.
  - Product detail: Rounded gallery left, rounded specs right, plus a full-width sticky bottom action bar summarizing selected variant, price, `Get Quote`, and `WhatsApp`.
  - Footer: Charcoal `#1F2937` footer with large `32px` rounded top corners.
- **Component Style:**
  - Buttons: Full-pill (`999px`), `42px` height (`#EA580C` primary, `#FFEDD5` soft secondary).
  - Inputs: Full-pill (`999px`) text fields (`18px` radius on textareas).
  - Chips: Pastel pills for categories, trust stats, and variant options.
  - Cards: `24px` radius with soft warm shadow (`0 8px 24px rgba(234,88,12,0.06)`).
  - Image treatment: Rounded `18px`–`20px` containers over warm `#FFF3EA` tint.
  - Hover & motion: Playful gentle scale (`1.02x`) on pill buttons and cards (`200ms` springy ease).
- **Mobile Behaviour (`390px`):** Floating pill top bar with hamburger + compact `Get Quote`, soft peach hero card, 2×2 pastel category tiles, sticky bottom bar on product detail pages.
- **Best for:** Approachable retail & local Surat business owners who want a welcoming, modern storefront; trade-off is that heavy multi-column B2B data feels less suited to ultra-round containers.

---

## 7. Swiss Magazine

![Design 7 Home](./07-swiss-magazine/home.png)
![Design 7 Mobile Home](./07-swiss-magazine/mobile-home.png)

All screens: [Products](./07-swiss-magazine/products.png) · [Category](./07-swiss-magazine/category.png) · [Product Detail](./07-swiss-magazine/product-detail.png) · [About & Contact](./07-swiss-magazine/about-contact.png) · [Inquiry Modal](./07-swiss-magazine/inquiry-modal.png)

**Concept:** Strict 12-column monochrome Neo-Grotesk grid with shared hairline borders, plain-text index navigation, and orange reserved strictly for key actions.

- **Palette:**
  - Background: `#FFFFFF`
  - Surface: `#F4F4F5`
  - Border: `#D4D4D8` (Structural Hairlines: `#18181B`)
  - Text Primary: `#09090B`
  - Text Muted: `#71717A`
  - Brand Orange: `#EA580C`
  - Secondary Accent: `#18181B`
  - Success: `#16A34A`
  - Danger: `#DC2626`
- **Typography (Google Fonts):**
  - Heading font: `Space Grotesk` (500/600/700) — Hero Title `44px`, Section Title `20px`
  - Body font: `Inter` (400/500/600) + `IBM Plex Mono` for indices/SKUs/prices — Body `13.5px`, Small `11.5px`
  - Wordmark styling: `SHYAMALSIGN` in `Space Grotesk` 700 uppercase, `18px`, `0.14em` wide tracking, `#EA580C`.
- **Layout Notes:**
  - Header: `64px` hairline-bordered grid (`1px solid #18181B`) with wordmark left, 5-item nav center, underlined search input + crisp `2px`-radius orange `Get Quote` button right.
  - Hero: 12-column asymmetric split—5-col editorial intro left, 7-col thin-grid 3-image mosaic right.
  - Category section: 8-col plain-text numbered index (`01`–`05`) paired with a 4-col live preview card on the right.
  - Product card: Tight 4-column hairline grid (`grid-hairline` shared `1px` borders, zero box shadows, monospace SKU + category top, price + orange `Incl. GST →` link bottom).
  - Listing page: Header filter strip + 4-column hairline grid across all 8 products + monospace pagination.
  - Product detail: Full-width 4-panel horizontal image filmstrip on top, followed by 7-col spec matrix left + 5-col sharp-bordered purchase panel right.
  - Footer: `#FAFAFA` 12-column grid with `1px solid #18181B` top border.
- **Component Style:**
  - Buttons: Architectural `2px` radius, `38px` height (`#EA580C` primary, `1px solid #09090B` outline).
  - Inputs: `1px solid #D4D4D8` rectangular inputs (underlined search in header).
  - Chips: Sharp `0px`–`2px` bordered selectors (`#09090B` or `#EA580C` active).
  - Cards: Border-shared grid cells (`0px` radius, `0` shadow).
  - Image treatment: Framed on `#FAFAFA` inside `1px solid #E4E4E7` cells.
  - Hover & motion: Instantaneous `100ms` text/border shift to `#EA580C` with zero decorative bounce.
- **Mobile Behaviour (`390px`):** Hairline top bar with hamburger + `Get Quote`, stacked hero + single preview, clean hairline index rows, 1-column hairline product list.
- **Best for:** Design-conscious buyers and architects/agencies who value precision, speed, and zero visual clutter; trade-off is a restrained editorial feel that looks starker than traditional retail stores.

---

## Comparison Summary

- **Best for Readability:** **1. Clean Retail** (classic light cards, familiar hierarchy) and **7. Swiss Magazine** (crisp `1px` grid and clear contrast).
- **Best for Premium Feel:** **4. Warm Showcase** (editorial serif + warm sand minimalism) and **5. Dark Showroom** (spotlight illumination for LED frames).
- **Best for Bulk Buyers & Catalog Browsing:** **3. B2B Catalog** (utility bar with GSTIN, SKU badges, permanent left filter sidebar, and variant price matrix).
- **Best for Mobile Friendliness:** **1. Clean Retail** and **6. Friendly Rounded** (large pill touch targets, clean 2×2 category tiles, sticky action bar on detail).
- **Best for Ease of Building (with existing Design 1 Admin):** **1. Clean Retail** (shares the same `#F8FAFC`/`#FFFFFF`/`#E2E8F0` Tailwind mental model and `Inter` font family) and **3. B2B Catalog**.

**Reply with the design number you want, plus any tweaks.**
