import { BRAND, CATEGORIES, GAZEBO_DETAIL, PRODUCTS, PRODUCT_SVGS } from './shared-data.mjs';
import { menuSvg, renderDesignScreens, searchSvg, whatsappSvg, wrapHtml } from './render-common.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap';

const CSS = `
  :root {
    --bg: #FFFFFF;
    --surface: #F4F4F5;
    --border: #D4D4D8;
    --dark: #18181B;
    --ink: #09090B;
    --muted: #71717A;
    --orange: #EA580C;
  }
  body { background: var(--bg); color: var(--ink); font-family: 'Inter', sans-serif; font-size: 13.5px; line-height: 1.5; }
  h1, h2, h3, h4, .wordmark { font-family: 'Space Grotesk', sans-serif; }
  .mono { font-family: 'IBM Plex Mono', monospace; }
  .container { max-width: 1280px; margin: 0 auto; padding: 0 32px; }
  .wordmark { color: var(--orange); font-size: 18px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; }
  .header { border-bottom: 1px solid var(--dark); background: #fff; }
  .btn-orange { height: 38px; padding: 0 18px; background: var(--orange); color: #fff; font-weight: 600; font-size: 12.5px; border: none; border-radius: 2px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .btn-outline { height: 38px; padding: 0 18px; background: #fff; color: var(--ink); font-weight: 600; font-size: 12.5px; border: 1px solid var(--dark); border-radius: 2px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .grid-hairline { display: grid; border-top: 1px solid var(--border); border-left: 1px solid var(--border); }
  .grid-cell { border-right: 1px solid var(--border); border-bottom: 1px solid var(--border); padding: 18px; background: #fff; }
  .footer { border-top: 1px solid var(--dark); margin-top: 72px; background: #FAFAFA; }
  .wa-float { position: absolute; right: 24px; bottom: 24px; z-index: 30; background: #16A34A; color: #fff; height: 40px; padding: 0 16px; border-radius: 2px; display: inline-flex; align-items: center; gap: 7px; font-weight: 600; font-size: 12px; }
`;

function headerHtml(active = 'Home') {
  return `
  <header class="header">
    <div class="container" style="height:64px;display:grid;grid-template-columns:220px 1fr auto;align-items:center;gap:24px;">
      <span class="wordmark">${BRAND.name}</span>
      <nav style="display:flex;gap:28px;font-size:12.5px;font-weight:500;">
        ${['Home', 'Products', 'Categories', 'About', 'Contact'].map((n) => `<span style="${n === active ? 'color:#EA580C;font-weight:600;' : 'color:#52525B;'}">${n}</span>`).join('')}
      </nav>
      <div style="display:flex;align-items:center;gap:14px;">
        <div style="width:180px;height:34px;border-bottom:1px solid var(--dark);display:flex;align-items:center;gap:8px;color:var(--muted);font-size:12px;">${searchSvg(14)}<span>Search index</span></div>
        <button class="btn-orange" style="height:34px;padding:0 16px;">Get Quote</button>
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="footer">
    <div class="container" style="padding:44px 32px;display:grid;grid-template-columns:repeat(12,1fr);gap:24px;font-size:12.5px;">
      <div style="grid-column:span 5;"><span class="wordmark">${BRAND.name}</span><p style="margin-top:10px;color:var(--muted);max-width:300px;">${BRAND.legalName} — Architectural signage, tents &amp; display equipment.</p></div>
      <div style="grid-column:span 3;"><div class="mono" style="font-size:10.5px;color:var(--muted);margin-bottom:8px;">INDEX</div><div style="display:flex;flex-direction:column;gap:5px;"><span>Home</span><span>Products</span><span>Categories</span><span>About &amp; Contact</span></div></div>
      <div style="grid-column:span 4;"><div class="mono" style="font-size:10.5px;color:var(--muted);margin-bottom:8px;">SURAT OFFICE</div><div>${BRAND.address}</div><div>${BRAND.phone} · ${BRAND.email}</div><div>${BRAND.hours}</div></div>
    </div>
  </footer>
  <div class="wa-float">${whatsappSvg(15)}<span>WhatsApp</span></div>`;
}

function swissCellHtml(p) {
  return `
  <div class="grid-cell" style="display:flex;flex-direction:column;">
    <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted);margin-bottom:12px;">
      <span class="mono">${p.sku}</span>
      <span>${p.category}</span>
    </div>
    <div style="height:165px;background:#FAFAFA;border:1px solid #E4E4E7;margin-bottom:14px;">
      ${PRODUCT_SVGS[p.svgKey]('#EA580C', '#09090B', '#FAFAFA')}
    </div>
    <h3 style="margin:0 0 4px;font-size:15px;font-weight:600;">${p.name}</h3>
    <p style="margin:0 0 14px;font-size:12px;color:var(--muted);">${p.shortSpec}</p>
    <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:baseline;border-top:1px solid #E4E4E7;padding-top:10px;">
      <span class="mono" style="font-size:14px;font-weight:600;">${p.hasPrice ? p.priceText : 'On Request'}</span>
      <span style="font-size:11.5px;font-weight:600;color:#EA580C;">${p.hasPrice ? 'Incl. GST →' : 'Get Quote →'}</span>
    </div>
  </div>`;
}

export async function buildDesign07() {
  const featured = PRODUCTS.filter((p) => p.featured);

  const homeBody = `
    ${headerHtml('Home')}
    <!-- 12-col Asymmetric Swiss Split Hero -->
    <section class="container" style="padding-top:44px;">
      <div style="display:grid;grid-template-columns:repeat(12,1fr);gap:24px;border-bottom:1px solid var(--dark);padding-bottom:44px;align-items:start;">
        <div style="grid-column:span 5;">
          <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:14px;">ISSUE 01 · SURAT DISPLAY ARCHIVE</div>
          <h1 style="font-size:44px;line-height:1.06;margin:0 0 18px;letter-spacing:-0.025em;">Modular Advertising Hardware &amp; Signage</h1>
          <p style="color:var(--muted);margin:0 0 26px;font-size:14px;">${BRAND.legalName} delivers precision-built gazebo tents, aluminium standees, and slim LED frames across India with GST-inclusive pricing.</p>
          <div style="display:flex;gap:10px;">
            <button class="btn-orange">View Catalog</button>
            <button class="btn-outline">Get Quote</button>
          </div>
        </div>
        <div style="grid-column:span 7;display:grid;grid-template-columns:1.2fr 0.8fr;border:1px solid var(--border);">
          <div style="height:310px;border-right:1px solid var(--border);padding:16px;background:#FAFAFA;">${PRODUCT_SVGS.gazebo('#EA580C', '#09090B', '#FAFAFA')}</div>
          <div style="display:grid;grid-template-rows:1fr 1fr;">
            <div style="border-bottom:1px solid var(--border);padding:10px;">${PRODUCT_SVGS.standee('#EA580C', '#09090B', '#FFFFFF')}</div>
            <div style="padding:10px;">${PRODUCT_SVGS.ledFrame('#EA580C', '#09090B', '#FFFFFF')}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Plain-Text Category Index + Hover Preview -->
    <section class="container" style="padding-top:48px;">
      <div style="display:grid;grid-template-columns:repeat(12,1fr);gap:24px;align-items:start;">
        <div style="grid-column:span 8;">
          <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:12px;">01 / CATEGORY INDEX</div>
          <div style="border-top:1px solid var(--dark);">
            ${CATEGORIES.map(
              (c, i) => `
              <div style="display:grid;grid-template-columns:56px 1fr 110px 40px;align-items:center;padding:14px 0;border-bottom:1px solid var(--border);${i === 0 ? 'color:#EA580C;' : ''}">
                <span class="mono" style="font-size:12px;">0${i + 1}</span>
                <span style="font-weight:600;font-size:16px;">${c.name}</span>
                <span class="mono" style="font-size:12px;color:var(--muted);text-align:right;">${c.count} SKUS</span>
                <span style="text-align:right;">→</span>
              </div>`
            ).join('')}
          </div>
        </div>
        <div style="grid-column:span 4;">
          <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:12px;">PREVIEW · 01</div>
          <div style="border:1px solid var(--border);padding:14px;background:#FAFAFA;">
            <div style="height:175px;">${PRODUCT_SVGS.gazebo('#EA580C', '#09090B', '#FAFAFA')}</div>
            <div style="font-size:12px;color:var(--muted);margin-top:8px;">${CATEGORIES[0].description}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Tight 4-column Hairline Grid -->
    <section class="container" style="padding-top:52px;">
      <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:14px;">
        <div class="mono" style="font-size:11px;color:var(--muted);">02 / FEATURED OBJECTS</div>
        <span style="font-size:12px;font-weight:600;color:#EA580C;">Full Index →</span>
      </div>
      <div class="grid-hairline" style="grid-template-columns:repeat(4,1fr);">
        ${featured.map(swissCellHtml).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:44px;">
      <div class="grid-hairline" style="grid-template-columns:repeat(3,1fr);">
        <div class="grid-cell"><div class="mono" style="font-size:11px;color:#EA580C;">A.</div><strong style="display:block;margin:4px 0;">Quality Printing</strong><span style="font-size:12.5px;color:var(--muted);">Calibrated wide-format dye sublimation &amp; UV inks.</span></div>
        <div class="grid-cell"><div class="mono" style="font-size:11px;color:#EA580C;">B.</div><strong style="display:block;margin:4px 0;">Bulk Orders</strong><span style="font-size:12.5px;color:var(--muted);">Consistent inventory for enterprise campaigns.</span></div>
        <div class="grid-cell"><div class="mono" style="font-size:11px;color:#EA580C;">C.</div><strong style="display:block;margin:4px 0;">Quick Delivery</strong><span style="font-size:12.5px;color:var(--muted);">Direct dispatch from Ring Road, Surat.</span></div>
      </div>
    </section>

    <section class="container" style="padding-top:40px;">
      <div style="border:1px solid var(--dark);padding:28px;display:grid;grid-template-columns:8fr 4fr;gap:24px;align-items:center;">
        <div><h2 style="margin:0 0 6px;font-size:20px;">${BRAND.legalName} · Surat</h2><p style="margin:0;color:var(--muted);">Transparent GST-inclusive rates and custom print specifications upon request.</p></div>
        <div style="text-align:right;"><button class="btn-orange">Request Quotation</button></div>
      </div>
    </section>
    ${footerHtml()}
  `;

  const productsBody = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:32px;">
      <div style="display:grid;grid-template-columns:repeat(12,1fr);gap:24px;border-bottom:1px solid var(--dark);padding-bottom:16px;margin-bottom:20px;align-items:end;">
        <div style="grid-column:span 6;"><h1 style="margin:0;font-size:32px;">Catalog Index</h1></div>
        <div style="grid-column:span 6;display:flex;justify-content:flex-end;gap:10px;font-size:12px;">
          <span style="border:1px solid var(--border);padding:6px 12px;">Category: All ▾</span>
          <span style="border:1px solid var(--border);padding:6px 12px;">Priced Only ✓</span>
          <span style="border:1px solid var(--border);padding:6px 12px;">Sort: Manual ▾</span>
        </div>
      </div>
      <div class="grid-hairline" style="grid-template-columns:repeat(4,1fr);">
        ${PRODUCTS.map(swissCellHtml).join('')}
      </div>
      <div style="display:flex;justify-content:space-between;margin-top:20px;font-size:12px;" class="mono">
        <span>PAGE 01 / 02</span>
        <div style="display:flex;gap:8px;"><button class="btn-orange" style="height:30px;">01</button><button class="btn-outline" style="height:30px;">02</button></div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const cat = CATEGORIES[0];
  const categoryBody = `
    ${headerHtml('Categories')}
    <div class="container" style="padding-top:32px;">
      <div style="border-bottom:1px solid var(--dark);padding-bottom:20px;margin-bottom:24px;display:grid;grid-template-columns:repeat(12,1fr);gap:24px;">
        <div style="grid-column:span 8;">
          <div class="mono" style="font-size:11px;color:#EA580C;">CATEGORY 01 · ${cat.count} SKUS</div>
          <h1 style="margin:6px 0 8px;font-size:32px;">${cat.name}</h1>
          <p style="margin:0;color:var(--muted);">${cat.description}</p>
        </div>
      </div>
      <div class="grid-hairline" style="grid-template-columns:repeat(4,1fr);">
        ${[PRODUCTS[0], PRODUCTS[1], PRODUCTS[4], PRODUCTS[2]].map(swissCellHtml).join('')}
      </div>
    </div>
    ${footerHtml()}
  `;

  const detailContent = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:28px;">
      <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:16px;">HOME / ${GAZEBO_DETAIL.category.toUpperCase()} / ${GAZEBO_DETAIL.sku}</div>
      <!-- Horizontal image strip -->
      <div class="grid-hairline" style="grid-template-columns:repeat(4,1fr);margin-bottom:32px;">
        <div class="grid-cell" style="height:220px;background:#FAFAFA;">${PRODUCT_SVGS.gazebo('#EA580C', '#09090B', '#FAFAFA')}</div>
        <div class="grid-cell" style="height:220px;background:#FAFAFA;">${PRODUCT_SVGS.canopy('#EA580C', '#09090B', '#FAFAFA')}</div>
        <div class="grid-cell" style="height:220px;background:#FAFAFA;">${PRODUCT_SVGS.gazebo('#18181B', '#09090B', '#FAFAFA')}</div>
        <div class="grid-cell" style="height:220px;background:#FAFAFA;">${PRODUCT_SVGS.umbrella('#EA580C', '#09090B', '#FAFAFA')}</div>
      </div>

      <!-- Two-column spec & purchase layout -->
      <div style="display:grid;grid-template-columns:repeat(12,1fr);gap:32px;align-items:start;">
        <div style="grid-column:span 7;">
          <h1 style="margin:0 0 12px;font-size:32px;">${GAZEBO_DETAIL.title}</h1>
          <p style="color:var(--muted);margin:0 0 24px;">${GAZEBO_DETAIL.description}</p>
          <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:8px;">SPECIFICATION MATRIX</div>
          <div class="grid-hairline" style="grid-template-columns:1fr 1fr;">
            ${GAZEBO_DETAIL.specs.map(([k, v]) => `<div class="grid-cell" style="padding:10px 14px;"><div style="font-size:11px;color:var(--muted);">${k}</div><div style="font-weight:600;margin-top:2px;">${v}</div></div>`).join('')}
          </div>
        </div>
        <div style="grid-column:span 5;border:1px solid var(--dark);padding:24px;">
          <div class="mono" style="font-size:28px;font-weight:600;color:#EA580C;">${GAZEBO_DETAIL.price}</div>
          <div style="font-size:12px;color:var(--muted);margin-bottom:18px;">${GAZEBO_DETAIL.gstNote}</div>
          <div style="margin-bottom:14px;">
            <div class="mono" style="font-size:10.5px;color:var(--muted);margin-bottom:6px;">SIZE</div>
            <div style="display:flex;gap:6px;">
              ${GAZEBO_DETAIL.variants.sizes.map((s, i) => `<span style="padding:6px 12px;border:1px solid ${i === 1 ? '#EA580C' : '#D4D4D8'};font-size:12px;font-weight:600;${i === 1 ? 'color:#EA580C;' : ''}">${s}</span>`).join('')}
            </div>
          </div>
          <div style="margin-bottom:20px;">
            <div class="mono" style="font-size:10.5px;color:var(--muted);margin-bottom:6px;">COLOUR</div>
            <div style="display:flex;gap:6px;">
              ${GAZEBO_DETAIL.variants.colours.map((c, i) => `<span style="padding:6px 12px;border:1px solid ${i === 0 ? '#09090B' : '#D4D4D8'};font-size:12px;${i === 0 ? 'background:#09090B;color:#fff;' : ''}">${c}</span>`).join('')}
            </div>
          </div>
          <button class="btn-orange" style="width:100%;margin-bottom:8px;">Get Quote</button>
          <button class="btn-outline" style="width:100%;border-color:#16A34A;color:#16A34A;">${whatsappSvg(15)} WhatsApp Enquiry</button>
        </div>
      </div>

      <div class="mono" style="font-size:11px;color:var(--muted);margin:48px 0 12px;">RELATED OBJECTS</div>
      <div class="grid-hairline" style="grid-template-columns:repeat(4,1fr);">
        ${[PRODUCTS[1], PRODUCTS[4], PRODUCTS[2], PRODUCTS[3]].map(swissCellHtml).join('')}
      </div>
    </div>
    ${footerHtml()}
  `;

  const inquiryModalBody = `
    <div style="position:relative;">
      ${detailContent}
      <div style="position:absolute;inset:0;background:rgba(9,9,11,0.58);display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:120px 24px;">
        <div style="width:100%;max-width:440px;background:#fff;border:1px solid #09090B;padding:24px;">
          <div class="mono" style="font-size:10.5px;color:#EA580C;">QUOTATION INQUIRY</div>
          <h2 style="margin:4px 0 14px;font-size:20px;">${GAZEBO_DETAIL.title}</h2>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="height:36px;border:1px solid var(--border);padding:0 10px;display:flex;align-items:center;">Krunal Mehta</div>
            <div style="height:36px;border:1px solid var(--border);padding:0 10px;display:flex;align-items:center;">+91 98251 44556</div>
            <div style="height:36px;border:1px solid var(--border);padding:0 10px;display:flex;align-items:center;">events@suratmedia.in</div>
            <div style="height:72px;border:1px solid var(--border);padding:8px 10px;">Need 10 pieces in Surat.</div>
            <button class="btn-orange" style="width:100%;">Submit Inquiry</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const aboutContactBody = `
    ${headerHtml('Contact')}
    <div class="container" style="padding-top:36px;">
      <div style="display:grid;grid-template-columns:repeat(12,1fr);gap:24px;border-bottom:1px solid var(--dark);padding-bottom:28px;margin-bottom:28px;">
        <div style="grid-column:span 4;"><div class="mono" style="font-size:11px;color:#EA580C;">ABOUT</div><h1 style="margin:6px 0 0;font-size:28px;">${BRAND.legalName}</h1></div>
        <div style="grid-column:span 8;color:var(--muted);">Wholesale display hardware and exhibition structures supplied from Ring Road, Surat. Built for clarity, durability, and fast GST billing.</div>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;">
        <div style="border:1px solid var(--border);padding:24px;">
          <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:12px;">CONTACT SPECIFICATIONS</div>
          <p><strong>Address:</strong> ${BRAND.address}</p>
          <p><strong>Phone:</strong> ${BRAND.phone}</p>
          <p><strong>Email:</strong> ${BRAND.email}</p>
          <p><strong>Hours:</strong> ${BRAND.hours}</p>
          <div style="margin-top:14px;height:150px;background:#FAFAFA;border:1px solid var(--border);display:flex;align-items:center;justify-content:center;" class="mono">SURAT · 21.1888° N, 72.8311° E</div>
        </div>
        <div style="border:1px solid var(--dark);padding:24px;">
          <div class="mono" style="font-size:11px;color:var(--muted);margin-bottom:12px;">INQUIRY FORM</div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="height:36px;border:1px solid var(--border);padding:0 10px;display:flex;align-items:center;color:var(--muted);">Name *</div>
            <div style="height:36px;border:1px solid var(--border);padding:0 10px;display:flex;align-items:center;color:var(--muted);">Phone *</div>
            <div style="height:36px;border:1px solid var(--border);padding:0 10px;display:flex;align-items:center;color:var(--muted);">Email</div>
            <div style="height:86px;border:1px solid var(--border);padding:10px;color:var(--muted);">Specification / Message...</div>
            <button class="btn-orange" style="width:100%;">Submit</button>
          </div>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const mobileBody = `
    <div style="width:390px;background:#fff;">
      <header class="header" style="padding:12px 16px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:8px;"><span>${menuSvg(20)}</span><span class="wordmark" style="font-size:15px;">${BRAND.name}</span></div>
        <button class="btn-orange" style="height:30px;padding:0 10px;font-size:11px;">Get Quote</button>
      </header>
      <div style="padding:18px 16px;border-bottom:1px solid var(--dark);">
        <div class="mono" style="font-size:10px;color:var(--muted);">ISSUE 01 · SURAT</div>
        <h1 style="font-size:26px;line-height:1.1;margin:8px 0 12px;">Modular Advertising Hardware &amp; Signage</h1>
        <div style="height:160px;border:1px solid var(--border);margin-bottom:12px;">${PRODUCT_SVGS.gazebo('#EA580C', '#09090B', '#FAFAFA')}</div>
        <button class="btn-orange" style="width:100%;">View Catalog</button>
      </div>
      <div style="padding:18px 16px 76px;">
        <div class="mono" style="font-size:10.5px;color:var(--muted);margin-bottom:8px;">01 / CATEGORIES</div>
        ${CATEGORIES.slice(0, 4).map((c, i) => `<div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid var(--border);font-size:13px;"><span><span class="mono" style="color:#EA580C;">0${i + 1}</span> ${c.name}</span><span class="mono">${c.count}</span></div>`).join('')}
        <div class="mono" style="font-size:10.5px;color:var(--muted);margin:20px 0 8px;">02 / FEATURED</div>
        <div class="grid-hairline" style="grid-template-columns:1fr;">
          ${featured.slice(0, 2).map(swissCellHtml).join('')}
        </div>
      </div>
      <div class="wa-float" style="right:14px;bottom:14px;">${whatsappSvg(15)}<span>WhatsApp</span></div>
    </div>
  `;

  await renderDesignScreens('07-swiss-magazine', {
    home: { html: wrapHtml({ title: 'Swiss Magazine - Home', fontsUrl: FONTS, css: CSS, body: homeBody }) },
    products: { html: wrapHtml({ title: 'Swiss Magazine - Products', fontsUrl: FONTS, css: CSS, body: productsBody }) },
    category: { html: wrapHtml({ title: 'Swiss Magazine - Category', fontsUrl: FONTS, css: CSS, body: categoryBody }) },
    'product-detail': { html: wrapHtml({ title: 'Swiss Magazine - Product Detail', fontsUrl: FONTS, css: CSS, body: detailContent }) },
    'about-contact': { html: wrapHtml({ title: 'Swiss Magazine - About & Contact', fontsUrl: FONTS, css: CSS, body: aboutContactBody }) },
    'inquiry-modal': { html: wrapHtml({ title: 'Swiss Magazine - Inquiry Modal', fontsUrl: FONTS, css: CSS, body: inquiryModalBody }) },
    'mobile-home': { width: 390, height: 844, html: wrapHtml({ title: 'Swiss Magazine - Mobile', fontsUrl: FONTS, css: CSS, body: mobileBody, width: 390 }) },
  });
}
