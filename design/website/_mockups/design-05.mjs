import { BRAND, CATEGORIES, GAZEBO_DETAIL, PRODUCTS, PRODUCT_SVGS } from './shared-data.mjs';
import { menuSvg, renderDesignScreens, searchSvg, whatsappSvg, wrapHtml } from './render-common.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

const CSS = `
  :root {
    --bg: #090A0F;
    --surface: #12141C;
    --border: #232736;
    --ink: #F8FAFC;
    --muted: #94A3B8;
    --orange: #EA580C;
    --sky: #38BDF8;
  }
  body { background: var(--bg); color: var(--ink); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; line-height: 1.5; }
  h1, h2, h3, h4, .wordmark { font-family: 'Outfit', sans-serif; }
  .container { max-width: 1260px; margin: 0 auto; padding: 0 32px; }
  .wordmark { color: var(--orange); font-size: 22px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; }
  .header { background: rgba(9,10,15,0.92); border-bottom: 1px solid var(--border); }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; }
  .spotlight { background: radial-gradient(circle at 50% 45%, rgba(234,88,12,0.22), rgba(18,20,28,0.95) 68%); border: 1px solid #2D3347; border-radius: 16px; }
  .btn-orange { height: 42px; padding: 0 20px; border-radius: 10px; background: var(--orange); color: #fff; font-weight: 600; font-size: 13.5px; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 6px 20px rgba(234,88,12,0.3); }
  .btn-outline { height: 42px; padding: 0 20px; border-radius: 10px; background: rgba(255,255,255,0.04); color: var(--ink); font-weight: 600; font-size: 13.5px; border: 1px solid #33394D; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .footer { background: #050608; color: #94A3B8; border-top: 1px solid var(--border); margin-top: 72px; }
  .wa-float { position: absolute; right: 24px; bottom: 24px; z-index: 30; background: #16A34A; color: #fff; height: 44px; padding: 0 18px; border-radius: 999px; display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13px; box-shadow: 0 8px 24px rgba(22,163,74,0.35); }
`;

function headerHtml(active = 'Home') {
  return `
  <header class="header">
    <div class="container" style="height:72px;display:flex;align-items:center;justify-content:space-between;">
      <span class="wordmark">${BRAND.name}</span>
      <nav style="display:flex;gap:26px;font-size:13.5px;font-weight:500;">
        ${['Home', 'Products', 'Categories', 'About', 'Contact'].map((n) => `<span style="color:${n === active ? '#EA580C' : '#CBD5E1'};">${n}</span>`).join('')}
      </nav>
      <div style="display:flex;align-items:center;gap:12px;">
        <div style="width:200px;height:36px;border-radius:8px;border:1px solid var(--border);background:#12141C;display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--muted);font-size:12.5px;">${searchSvg(14)}<span>Search showroom...</span></div>
        <button class="btn-orange" style="height:36px;padding:0 16px;">Get Quote</button>
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="footer">
    <div class="container" style="padding:48px 32px;display:grid;grid-template-columns:1.4fr 1fr 1.2fr;gap:40px;font-size:13px;">
      <div>
        <span class="wordmark">${BRAND.name}</span>
        <p style="margin-top:10px;max-width:320px;">${BRAND.legalName} — Illuminated displays, outdoor tents, and wholesale exhibition hardware.</p>
      </div>
      <div>
        <h4 style="color:#fff;margin:0 0 12px;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;">Navigation</h4>
        <div style="display:flex;flex-direction:column;gap:8px;"><span>Home</span><span>Products</span><span>Categories</span><span>About &amp; Contact</span></div>
      </div>
      <div>
        <h4 style="color:#fff;margin:0 0 12px;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;">Surat Showroom</h4>
        <div>${BRAND.address}</div>
        <div>${BRAND.phone} · ${BRAND.email}</div>
        <div>${BRAND.hours}</div>
      </div>
    </div>
  </footer>
  <div class="wa-float">${whatsappSvg(17)}<span>WhatsApp</span></div>`;
}

function darkCardHtml(p, hovered = false) {
  return `
  <div class="card" style="overflow:hidden;display:flex;flex-direction:column;${hovered ? 'border-color:#EA580C;box-shadow:0 0 24px rgba(234,88,12,0.16);' : ''}">
    <div style="height:200px;background:radial-gradient(circle at center,rgba(234,88,12,0.14),#0E1017 75%);padding:16px;position:relative;">
      ${PRODUCT_SVGS[p.svgKey]('#EA580C', '#E2E8F0', '#0E1017')}
      ${p.featured ? `<span style="position:absolute;top:12px;left:12px;background:rgba(234,88,12,0.2);color:#FB923C;border:1px solid rgba(234,88,12,0.4);font-size:10.5px;font-weight:700;padding:3px 9px;border-radius:999px;">Spotlight</span>` : ''}
    </div>
    <div style="padding:18px;flex:1;display:flex;flex-direction:column;">
      <span style="font-size:11px;font-weight:600;color:var(--sky);text-transform:uppercase;">${p.category}</span>
      <h3 style="margin:4px 0 6px;font-size:16px;color:#fff;">${p.name}</h3>
      <p style="margin:0 0 14px;font-size:12px;color:var(--muted);">${p.shortSpec}</p>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--border);padding-top:12px;">
        <div>${p.hasPrice ? `<strong style="font-size:17px;color:#fff;">${p.priceText}</strong> <span style="font-size:10.5px;color:var(--muted);">Incl. GST</span>` : `<span style="font-size:13px;font-weight:600;color:#FB923C;">Price on request</span>`}</div>
        <button class="btn-orange" style="height:32px;padding:0 12px;font-size:12px;">${hovered ? 'Quick Quote' : 'View'}</button>
      </div>
    </div>
  </div>`;
}

export async function buildDesign05() {
  const featured = PRODUCTS.filter((p) => p.featured);

  const homeBody = `
    ${headerHtml('Home')}
    <section style="padding:60px 0 48px;background:radial-gradient(ellipse at 70% 40%, rgba(234,88,12,0.16), transparent 60%);">
      <div class="container" style="display:grid;grid-template-columns:1fr 1.05fr;gap:44px;align-items:center;">
        <div>
          <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(234,88,12,0.14);border:1px solid rgba(234,88,12,0.35);color:#FB923C;font-size:12px;font-weight:600;">Showroom Edition · Surat</span>
          <h1 style="font-size:48px;line-height:1.08;margin:16px 0 16px;">Precision LED Frames &amp; Outdoor Displays</h1>
          <p style="font-size:15px;color:var(--muted);margin:0 0 28px;max-width:480px;">High-visibility backlit boards, foldable gazebo tents, and retractable standees engineered by ${BRAND.legalName}.</p>
          <div style="display:flex;gap:12px;">
            <button class="btn-orange" style="height:46px;padding:0 24px;">Browse Showroom</button>
            <button class="btn-outline" style="height:46px;padding:0 24px;">Get Quote</button>
          </div>
        </div>
        <div class="spotlight" style="padding:28px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
            <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#FB923C;">Featured Spotlight · 360° View</span>
            <span style="font-size:12px;color:var(--muted);">10x10 ft · Orange</span>
          </div>
          <div style="height:260px;">${PRODUCT_SVGS.gazebo('#EA580C', '#E2E8F0', 'transparent')}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid rgba(255,255,255,0.1);padding-top:14px;margin-top:8px;">
            <div><div style="font-weight:700;">10x10 ft Promotional Gazebo Tent</div><div style="font-size:12px;color:var(--muted);">600D Waterproof Canopy</div></div>
            <div style="text-align:right;"><strong style="font-size:20px;color:#EA580C;">Rs 7,500</strong><div style="font-size:11px;color:var(--muted);">Incl. GST</div></div>
          </div>
        </div>
      </div>
    </section>

    <!-- Horizontal scroll strip categories -->
    <section class="container" style="padding-top:32px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
        <h2 style="margin:0;font-size:22px;">Categories</h2>
        <span style="font-size:12px;color:var(--muted);">Scroll strip →</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px;">
        ${CATEGORIES.map(
          (c, i) => `
          <div class="card" style="padding:16px;${i === 0 ? 'border-color:#EA580C;background:linear-gradient(180deg,#1B1514,#12141C);' : ''}">
            <div style="height:82px;border-radius:8px;overflow:hidden;margin-bottom:10px;">${PRODUCT_SVGS[['gazebo', 'standee', 'ledFrame', 'umbrella', 'ink'][i]]('#EA580C', '#E2E8F0', '#090A0F')}</div>
            <div style="font-weight:700;font-size:13.5px;">${c.name}</div>
            <div style="font-size:11.5px;color:var(--muted);margin-top:2px;">${c.count} models</div>
          </div>`
        ).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:52px;">
      <h2 style="margin:0 0 20px;font-size:24px;">Featured Lineup</h2>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        ${featured.slice(0, 3).map((p, idx) => darkCardHtml(p, idx === 0)).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:52px;">
      <div class="card" style="padding:28px;display:grid;grid-template-columns:repeat(3,1fr);gap:24px;">
        <div><strong style="color:#FB923C;">Quality Printing</strong><p style="margin:6px 0 0;font-size:13px;color:var(--muted);">High-contrast illuminated &amp; outdoor prints.</p></div>
        <div><strong style="color:#38BDF8;">Bulk Orders</strong><p style="margin:6px 0 0;font-size:13px;color:var(--muted);">Ready stock for agencies &amp; exhibitions.</p></div>
        <div><strong style="color:#22C55E;">Quick Delivery</strong><p style="margin:6px 0 0;font-size:13px;color:var(--muted);">Fast transport dispatch from Surat.</p></div>
      </div>
    </section>

    <section class="container" style="padding-top:36px;">
      <div class="spotlight" style="padding:32px;display:flex;justify-content:space-between;align-items:center;">
        <div><h2 style="margin:0 0 6px;font-size:24px;">About ${BRAND.legalName}</h2><p style="margin:0;color:var(--muted);max-width:660px;">Surat's dedicated supplier of illuminated signage frames, promotional tents, standees, and digital printing supplies.</p></div>
        <button class="btn-orange">Get Quote</button>
      </div>
    </section>
    ${footerHtml()}
  `;

  const productsBody = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:36px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <div><h1 style="margin:0;font-size:32px;">Showroom Catalog</h1><p style="margin:4px 0 0;color:var(--muted);">All prices inclusive of GST</p></div>
        <div style="display:flex;gap:10px;">
          <span class="card" style="padding:8px 14px;font-size:12.5px;">Category: All ▾</span>
          <span class="card" style="padding:8px 14px;font-size:12.5px;">Has Price ✓</span>
          <span class="card" style="padding:8px 14px;font-size:12.5px;">Sort: Newest ▾</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        ${PRODUCTS.slice(0, 6).map((p, idx) => darkCardHtml(p, idx === 0)).join('')}
      </div>
      <div style="display:flex;justify-content:center;gap:8px;margin-top:36px;">
        <button class="btn-orange" style="height:36px;">1</button>
        <button class="btn-outline" style="height:36px;">2</button>
      </div>
    </div>
    ${footerHtml()}
  `;

  const cat = CATEGORIES[0];
  const categoryBody = `
    ${headerHtml('Categories')}
    <div class="container" style="padding-top:36px;">
      <div class="spotlight" style="padding:32px;margin-bottom:28px;">
        <span style="font-size:11px;font-weight:700;color:#FB923C;text-transform:uppercase;">${cat.count} Products</span>
        <h1 style="margin:6px 0 8px;font-size:32px;">${cat.name}</h1>
        <p style="margin:0;color:var(--muted);max-width:720px;">${cat.description}</p>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        ${[PRODUCTS[0], PRODUCTS[1], PRODUCTS[4]].map((p, i) => darkCardHtml(p, i === 0)).join('')}
      </div>
    </div>
    ${footerHtml()}
  `;

  const detailContent = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:32px;">
      <div style="font-size:12px;color:var(--muted);margin-bottom:20px;">Home / ${GAZEBO_DETAIL.category} / <strong style="color:#fff;">${GAZEBO_DETAIL.title}</strong></div>
      <!-- Centered big product + floating dark info panel -->
      <div class="spotlight" style="padding:36px;display:grid;grid-template-columns:1.15fr 0.85fr;gap:32px;align-items:center;">
        <div>
          <div style="height:360px;">${PRODUCT_SVGS.gazebo('#EA580C', '#E2E8F0', 'transparent')}</div>
          <div style="display:flex;justify-content:center;gap:12px;margin-top:16px;">
            <div class="card" style="width:72px;height:56px;border-color:#EA580C;">${PRODUCT_SVGS.gazebo('#EA580C', '#E2E8F0', '#090A0F')}</div>
            <div class="card" style="width:72px;height:56px;">${PRODUCT_SVGS.canopy('#EA580C', '#E2E8F0', '#090A0F')}</div>
            <div class="card" style="width:72px;height:56px;">${PRODUCT_SVGS.umbrella('#EA580C', '#E2E8F0', '#090A0F')}</div>
          </div>
        </div>
        <div style="background:rgba(18,20,28,0.88);border:1px solid #33394D;border-radius:14px;padding:28px;box-shadow:0 20px 40px rgba(0,0,0,0.45);">
          <span style="font-size:11px;font-weight:700;color:var(--sky);text-transform:uppercase;">${GAZEBO_DETAIL.category}</span>
          <h1 style="margin:6px 0 12px;font-size:26px;">${GAZEBO_DETAIL.title}</h1>
          <div style="font-size:30px;font-weight:800;color:#EA580C;">${GAZEBO_DETAIL.price} <span style="font-size:12px;font-weight:500;color:var(--muted);">${GAZEBO_DETAIL.gstNote}</span></div>
          <p style="font-size:13px;color:var(--muted);margin:14px 0 18px;">${GAZEBO_DETAIL.description}</p>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:8px;">Size &amp; Colour</div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:18px;">
            ${GAZEBO_DETAIL.variants.sizes.map((s, i) => `<span style="padding:6px 12px;border-radius:8px;font-size:12px;border:1px solid ${i === 1 ? '#EA580C' : '#33394D'};background:${i === 1 ? 'rgba(234,88,12,0.18)' : 'transparent'};">${s}</span>`).join('')}
            ${GAZEBO_DETAIL.variants.colours.map((c, i) => `<span style="padding:6px 12px;border-radius:8px;font-size:12px;border:1px solid ${i === 0 ? '#38BDF8' : '#33394D'};">${c}</span>`).join('')}
          </div>
          <div style="display:flex;gap:10px;">
            <button class="btn-orange" style="flex:1;">Get Quote</button>
            <button class="btn-outline" style="border-color:#16A34A;color:#4ADE80;">${whatsappSvg(16)} WhatsApp</button>
          </div>
        </div>
      </div>

      <div class="card" style="margin-top:28px;padding:24px;">
        <h3 style="margin:0 0 12px;font-size:16px;">Specifications</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;">
          ${GAZEBO_DETAIL.specs.map(([k, v]) => `<tr style="border-bottom:1px solid var(--border);"><td style="padding:10px 0;color:var(--muted);width:35%;">${k}</td><td style="padding:10px 0;font-weight:600;">${v}</td></tr>`).join('')}
        </table>
      </div>

      <h2 style="margin:44px 0 18px;font-size:22px;">Related Showroom Items</h2>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">${[PRODUCTS[1], PRODUCTS[4], PRODUCTS[3]].map((p) => darkCardHtml(p)).join('')}</div>
    </div>
    ${footerHtml()}
  `;

  const inquiryModalBody = `
    <div style="position:relative;">
      ${detailContent}
      <div style="position:absolute;inset:0;background:rgba(0,0,0,0.72);display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:120px 24px;">
        <div class="card" style="width:100%;max-width:450px;padding:28px;border-color:#EA580C;">
          <h2 style="margin:0 0 4px;font-size:20px;">Request Showroom Quote</h2>
          <p style="margin:0 0 16px;font-size:12px;color:var(--muted);">${GAZEBO_DETAIL.title}</p>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="height:40px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:0 12px;display:flex;align-items:center;">Krunal Mehta</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:0 12px;display:flex;align-items:center;">+91 98251 44556</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:0 12px;display:flex;align-items:center;">events@suratmedia.in</div>
            <div style="height:76px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:10px 12px;">Need 10 pieces in Surat.</div>
            <button class="btn-orange" style="width:100%;">Submit Inquiry</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const aboutContactBody = `
    ${headerHtml('Contact')}
    <div class="container" style="padding-top:36px;display:grid;grid-template-columns:1fr 1fr;gap:28px;">
      <div class="spotlight" style="padding:30px;">
        <span style="font-size:11px;font-weight:700;color:#FB923C;text-transform:uppercase;">Surat Showroom</span>
        <h1 style="margin:8px 0 12px;font-size:30px;">${BRAND.legalName}</h1>
        <p style="color:var(--muted);">Supplying backlit LED displays, promotional gazebos, and exhibition stands from Ring Road, Surat.</p>
        <div style="margin-top:16px;font-size:13px;display:flex;flex-direction:column;gap:6px;">
          <span>${BRAND.address}</span>
          <span>${BRAND.phone} · ${BRAND.email}</span>
          <span>${BRAND.hours}</span>
        </div>
        <div style="margin-top:18px;height:160px;border-radius:10px;border:1px solid var(--border);background:#090A0F;display:flex;align-items:center;justify-content:center;color:var(--muted);">Surat Map Embed</div>
      </div>
      <div class="card" style="padding:30px;">
        <h2 style="margin:0 0 16px;font-size:20px;">Send Inquiry</h2>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="height:40px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:0 12px;display:flex;align-items:center;color:var(--muted);">Name *</div>
          <div style="height:40px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:0 12px;display:flex;align-items:center;color:var(--muted);">Phone *</div>
          <div style="height:40px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:0 12px;display:flex;align-items:center;color:var(--muted);">Email</div>
          <div style="height:92px;border:1px solid var(--border);border-radius:8px;background:#090A0F;padding:12px;color:var(--muted);">Message...</div>
          <button class="btn-orange" style="width:100%;">Submit</button>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const mobileBody = `
    <div style="width:390px;background:var(--bg);color:var(--ink);">
      <header class="header" style="padding:14px 16px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:10px;"><span>${menuSvg(20)}</span><span class="wordmark" style="font-size:17px;">${BRAND.name}</span></div>
        <button class="btn-orange" style="height:32px;padding:0 12px;font-size:11.5px;">Quote</button>
      </header>
      <div style="padding:16px;">
        <div class="spotlight" style="padding:20px;margin-bottom:20px;">
          <span style="font-size:10.5px;font-weight:700;color:#FB923C;">SHOWROOM EDITION</span>
          <h1 style="font-size:25px;margin:6px 0 12px;">Precision LED Frames &amp; Displays</h1>
          <div style="height:170px;margin-bottom:14px;">${PRODUCT_SVGS.gazebo('#EA580C', '#E2E8F0', 'transparent')}</div>
          <button class="btn-orange" style="width:100%;">Browse Showroom</button>
        </div>
        <h2 style="font-size:17px;margin:0 0 10px;">Categories</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:20px;">
          ${CATEGORIES.slice(0, 4).map((c) => `<div class="card" style="padding:12px;"><div style="font-weight:700;font-size:12.5px;">${c.name}</div><div style="font-size:11px;color:var(--muted);">${c.count} items</div></div>`).join('')}
        </div>
        <h2 style="font-size:17px;margin:0 0 10px;">Featured</h2>
        <div style="display:flex;flex-direction:column;gap:14px;padding-bottom:76px;">
          ${featured.slice(0, 2).map((p, i) => darkCardHtml(p, i === 0)).join('')}
        </div>
      </div>
      <div class="wa-float" style="right:14px;bottom:14px;">${whatsappSvg(16)}<span>WhatsApp</span></div>
    </div>
  `;

  await renderDesignScreens('05-dark-showroom', {
    home: { html: wrapHtml({ title: 'Dark Showroom - Home', fontsUrl: FONTS, css: CSS, body: homeBody }) },
    products: { html: wrapHtml({ title: 'Dark Showroom - Products', fontsUrl: FONTS, css: CSS, body: productsBody }) },
    category: { html: wrapHtml({ title: 'Dark Showroom - Category', fontsUrl: FONTS, css: CSS, body: categoryBody }) },
    'product-detail': { html: wrapHtml({ title: 'Dark Showroom - Product Detail', fontsUrl: FONTS, css: CSS, body: detailContent }) },
    'about-contact': { html: wrapHtml({ title: 'Dark Showroom - About & Contact', fontsUrl: FONTS, css: CSS, body: aboutContactBody }) },
    'inquiry-modal': { html: wrapHtml({ title: 'Dark Showroom - Inquiry Modal', fontsUrl: FONTS, css: CSS, body: inquiryModalBody }) },
    'mobile-home': { width: 390, height: 844, html: wrapHtml({ title: 'Dark Showroom - Mobile', fontsUrl: FONTS, css: CSS, body: mobileBody, width: 390 }) },
  });
}
