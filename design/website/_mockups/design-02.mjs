import { BRAND, CATEGORIES, GAZEBO_DETAIL, PRODUCTS, PRODUCT_SVGS } from './shared-data.mjs';
import { menuSvg, renderDesignScreens, searchSvg, whatsappSvg, wrapHtml } from './render-common.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Space+Grotesk:wght@600;700&display=swap';

const CSS = `
  :root {
    --bg: #FFFFFF;
    --surface: #F4F4F5;
    --dark: #09090B;
    --border: #18181B;
    --ink: #09090B;
    --muted: #52525B;
    --orange: #EA580C;
  }
  body { background: var(--bg); color: var(--ink); font-family: 'Inter', sans-serif; font-size: 14px; line-height: 1.5; }
  h1, h2, h3, h4, .wordmark { font-family: 'Space Grotesk', sans-serif; }
  .container { max-width: 1280px; margin: 0 auto; padding: 0 32px; }
  .wordmark { color: var(--orange); font-size: 22px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; }
  .header { background: #FFFFFF; border-bottom: 2px solid var(--dark); }
  .header-inner { height: 74px; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 20px; }
  .nav-group { display: flex; gap: 24px; font-size: 13px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.05em; }
  .nav-group .active { color: var(--orange); }
  .btn-orange { height: 42px; padding: 0 20px; background: var(--orange); color: #fff; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .btn-black { height: 42px; padding: 0 20px; background: var(--dark); color: #fff; font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .btn-outline { height: 42px; padding: 0 20px; background: transparent; color: var(--dark); font-weight: 700; font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; border: 2px solid var(--dark); display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .poster-card { position: relative; height: 340px; border: 1.5px solid var(--dark); overflow: hidden; background: #18181B; display: flex; flex-direction: column; justify-content: flex-end; }
  .poster-overlay { position: relative; z-index: 2; padding: 18px; background: linear-gradient(180deg, rgba(9,9,11,0) 0%, rgba(9,9,11,0.92) 45%); color: #fff; }
  .footer { background: var(--dark); color: #A1A1AA; margin-top: 72px; border-top: 4px solid var(--orange); }
  .wa-float { position: absolute; right: 24px; bottom: 24px; z-index: 30; background: #16A34A; color: #fff; height: 44px; padding: 0 18px; display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 12px; text-transform: uppercase; letter-spacing: 0.05em; }
`;

function headerHtml(active = 'Home') {
  return `
  <header class="header">
    <div class="container header-inner">
      <nav class="nav-group">
        <span class="${active === 'Home' ? 'active' : ''}">Home</span>
        <span class="${active === 'Products' ? 'active' : ''}">Products</span>
        <span class="${active === 'Categories' ? 'active' : ''}">Categories</span>
      </nav>
      <span class="wordmark">${BRAND.name}.</span>
      <div class="nav-group" style="justify-content:flex-end;align-items:center;">
        <span class="${active === 'About' ? 'active' : ''}">About</span>
        <span class="${active === 'Contact' ? 'active' : ''}">Contact</span>
        <span>${searchSvg(17)}</span>
        <button class="btn-orange" style="height:36px;padding:0 16px;">Get Quote</button>
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="footer">
    <div class="container" style="padding:52px 32px;">
      <div style="display:grid;grid-template-columns:1.5fr 1fr 1.2fr;gap:40px;">
        <div>
          <span class="wordmark" style="font-size:26px;">${BRAND.name}.</span>
          <p style="margin-top:12px;font-size:13px;max-width:340px;">${BRAND.legalName} · ${BRAND.tagline}</p>
        </div>
        <div>
          <h4 style="color:#fff;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 12px;">Directory</h4>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
            <span>Home</span><span>Products</span><span>Categories</span><span>About &amp; Contact</span>
          </div>
        </div>
        <div>
          <h4 style="color:#fff;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;margin:0 0 12px;">Surat HQ</h4>
          <div style="display:flex;flex-direction:column;gap:6px;font-size:13px;">
            <span>${BRAND.address}</span>
            <span>${BRAND.phone} · ${BRAND.email}</span>
            <span>${BRAND.hours}</span>
          </div>
        </div>
      </div>
    </div>
  </footer>
  <div class="wa-float">${whatsappSvg(17)}<span>WhatsApp</span></div>`;
}

function posterCardHtml(p) {
  return `
  <div class="poster-card">
    <div style="position:absolute;inset:0;padding:18px 18px 96px;background:#F4F4F5;">
      ${PRODUCT_SVGS[p.svgKey]('#EA580C', '#09090B', '#F4F4F5')}
    </div>
    <div class="poster-overlay">
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#FB923C;">${p.category}</div>
      <h3 style="margin:4px 0 8px;font-size:16px;text-transform:uppercase;line-height:1.2;">${p.name}</h3>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span style="font-weight:700;font-size:15px;">${p.hasPrice ? `${p.priceText} <small style="font-weight:400;opacity:0.75;font-size:11px;">Incl. GST</small>` : 'Price on request'}</span>
        <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#EA580C;">${p.hasPrice ? 'Details →' : 'Get Quote →'}</span>
      </div>
    </div>
  </div>`;
}

export async function buildDesign02() {
  const featured = PRODUCTS.filter((p) => p.featured);

  const homeBody = `
    ${headerHtml('Home')}
    <section style="background:#09090B;color:#FFFFFF;padding:72px 0;border-bottom:4px solid #EA580C;">
      <div class="container" style="display:grid;grid-template-columns:1.25fr 0.75fr;gap:40px;align-items:center;">
        <div>
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.16em;color:#EA580C;">Shyamal Enterprise · Surat</div>
          <h1 style="font-size:64px;line-height:0.96;text-transform:uppercase;margin:16px 0 22px;letter-spacing:-0.03em;">DISPLAY HARDWARE<br/>BUILT TO STAND OUT.</h1>
          <p style="color:#A1A1AA;font-size:16px;max-width:520px;margin:0 0 30px;">Commercial gazebo tents, roll-up standees, backlit LED frames, and wide-format media supplied direct across India.</p>
          <div style="display:flex;gap:14px;">
            <button class="btn-orange" style="height:48px;padding:0 26px;">Explore Catalog</button>
            <button class="btn-outline" style="height:48px;padding:0 26px;color:#fff;border-color:#52525B;">Get Quote</button>
          </div>
        </div>
        <div style="border:2px solid #27272A;background:#18181B;padding:24px;">
          <div style="height:260px;">${PRODUCT_SVGS.gazebo('#EA580C', '#FFFFFF', '#18181B')}</div>
          <div style="margin-top:14px;display:flex;justify-content:space-between;font-size:13px;border-top:1px solid #27272A;padding-top:12px;">
            <span style="text-transform:uppercase;font-weight:700;">10x10 Gazebo Tent</span>
            <span style="color:#EA580C;font-weight:700;">Rs 7,500 Incl. GST</span>
          </div>
        </div>
      </div>
    </section>

    <section class="container" style="padding-top:64px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:24px;">
        <h2 style="margin:0;font-size:32px;text-transform:uppercase;letter-spacing:-0.02em;">01 / Categories</h2>
        <span style="font-size:12px;font-weight:700;text-transform:uppercase;color:#EA580C;">View All Ranges →</span>
      </div>
      <div style="border-top:2px solid var(--dark);">
        ${CATEGORIES.map(
          (c, i) => `
          <div style="display:grid;grid-template-columns:70px 1fr 180px 90px;align-items:center;padding:20px 0;border-bottom:1px solid #E4E4E7;">
            <span style="font-family:'Space Grotesk';font-size:22px;font-weight:700;color:#EA580C;">0${i + 1}</span>
            <div>
              <div style="font-family:'Space Grotesk';font-size:22px;font-weight:700;text-transform:uppercase;">${c.name}</div>
              <div style="font-size:13px;color:var(--muted);margin-top:2px;">${c.description}</div>
            </div>
            <span style="font-size:12px;font-weight:700;text-transform:uppercase;text-align:right;color:var(--muted);">${c.count} Products</span>
            <span style="font-size:20px;font-weight:700;text-align:right;">→</span>
          </div>`
        ).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:64px;">
      <h2 style="margin:0 0 24px;font-size:32px;text-transform:uppercase;">02 / Featured Hardware</h2>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;">
        ${featured.map(posterCardHtml).join('')}
      </div>
    </section>

    <section style="background:#09090B;color:#fff;margin-top:64px;padding:36px 0;">
      <div class="container" style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;">
        <div><div style="color:#EA580C;font-weight:700;font-size:12px;text-transform:uppercase;">01 · Quality Printing</div><div style="margin-top:6px;font-size:15px;font-weight:600;">Sharp outdoor-durable sublimation &amp; UV media.</div></div>
        <div><div style="color:#EA580C;font-weight:700;font-size:12px;text-transform:uppercase;">02 · Bulk Orders</div><div style="margin-top:6px;font-size:15px;font-weight:600;">Wholesale tier pricing for event agencies &amp; brands.</div></div>
        <div><div style="color:#EA580C;font-weight:700;font-size:12px;text-transform:uppercase;">03 · Quick Delivery</div><div style="margin-top:6px;font-size:15px;font-weight:600;">Rapid dispatch from our Ring Road, Surat hub.</div></div>
      </div>
    </section>

    <section class="container" style="padding-top:56px;">
      <div style="border:2px solid var(--dark);padding:36px;display:grid;grid-template-columns:1.3fr 0.7fr;gap:32px;align-items:center;">
        <div>
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:#EA580C;">About Shyamal Enterprise</div>
          <h2 style="margin:8px 0 10px;font-size:28px;text-transform:uppercase;">Engineered for Retail &amp; Roadshows</h2>
          <p style="margin:0;color:var(--muted);">Serving Gujarat and pan-India display fabricators with dependable hardware and GST-compliant invoicing.</p>
        </div>
        <div style="background:#F4F4F5;padding:24px;border-left:4px solid #EA580C;">
          <div style="font-size:18px;font-weight:700;text-transform:uppercase;margin-bottom:12px;">Need Bulk Pricing?</div>
          <button class="btn-orange" style="width:100%;">Request Custom Quote</button>
        </div>
      </div>
    </section>
    ${footerHtml()}
  `;

  const productsBody = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:40px;">
      <div style="border-bottom:2px solid var(--dark);padding-bottom:20px;margin-bottom:24px;display:flex;justify-content:space-between;align-items:flex-end;">
        <h1 style="margin:0;font-size:48px;text-transform:uppercase;line-height:1;">Catalog Index</h1>
        <span style="font-size:13px;font-weight:600;color:var(--muted);">8 Items · Prices Incl. GST</span>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:28px;gap:12px;flex-wrap:wrap;">
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <span style="padding:8px 14px;background:var(--dark);color:#fff;font-size:12px;font-weight:700;text-transform:uppercase;">All</span>
          ${CATEGORIES.map((c) => `<span style="padding:8px 14px;border:1.5px solid var(--dark);font-size:12px;font-weight:700;text-transform:uppercase;">${c.name}</span>`).join('')}
        </div>
        <div style="display:flex;gap:10px;">
          <span style="padding:8px 12px;border:1.5px solid var(--dark);font-size:12px;font-weight:600;">Priced Only ✓</span>
          <span style="padding:8px 12px;border:1.5px solid var(--dark);font-size:12px;font-weight:600;">Sort: Price ↓</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;">
        ${PRODUCTS.map(posterCardHtml).join('')}
      </div>
      <div style="display:flex;justify-content:center;gap:8px;margin-top:40px;">
        <button class="btn-black" style="height:38px;">01</button>
        <button class="btn-outline" style="height:38px;">02</button>
      </div>
    </div>
    ${footerHtml()}
  `;

  const cat = CATEGORIES[0];
  const categoryBody = `
    ${headerHtml('Categories')}
    <section style="background:#09090B;color:#fff;padding:48px 0;">
      <div class="container">
        <div style="font-size:11px;text-transform:uppercase;color:#EA580C;font-weight:700;">Category / 01</div>
        <h1 style="margin:8px 0 10px;font-size:46px;text-transform:uppercase;">${cat.name}</h1>
        <p style="margin:0;color:#A1A1AA;max-width:680px;">${cat.description}</p>
      </div>
    </section>
    <div class="container" style="padding-top:36px;">
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;">
        ${[PRODUCTS[0], PRODUCTS[1], PRODUCTS[4], PRODUCTS[2]].map(posterCardHtml).join('')}
      </div>
    </div>
    ${footerHtml()}
  `;

  const detailContent = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:32px;">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.06em;color:var(--muted);margin-bottom:14px;">Home / ${GAZEBO_DETAIL.category} / ${GAZEBO_DETAIL.title}</div>
      <!-- Full-width stacked hero gallery on top -->
      <div style="border:2px solid var(--dark);background:#F4F4F5;padding:32px;display:grid;grid-template-columns:1.6fr 0.4fr;gap:20px;margin-bottom:32px;">
        <div style="height:360px;">${PRODUCT_SVGS.gazebo('#EA580C', '#09090B', '#F4F4F5')}</div>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="height:112px;border:2px solid #EA580C;background:#fff;">${PRODUCT_SVGS.gazebo('#EA580C', '#09090B', '#FFFFFF')}</div>
          <div style="height:112px;border:1px solid #D4D4D8;background:#fff;">${PRODUCT_SVGS.canopy('#EA580C', '#09090B', '#FFFFFF')}</div>
          <div style="height:112px;border:1px solid #D4D4D8;background:#fff;">${PRODUCT_SVGS.umbrella('#EA580C', '#09090B', '#FFFFFF')}</div>
        </div>
      </div>

      <div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:40px;align-items:start;">
        <div>
          <h1 style="margin:0 0 12px;font-size:38px;text-transform:uppercase;line-height:1.05;">${GAZEBO_DETAIL.title}</h1>
          <p style="font-size:15px;color:#3F3F46;margin:0 0 24px;">${GAZEBO_DETAIL.description}</p>
          <h3 style="text-transform:uppercase;font-size:14px;border-bottom:2px solid var(--dark);padding-bottom:8px;">Specifications</h3>
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            ${GAZEBO_DETAIL.specs
              .map(([k, v]) => `<tr style="border-bottom:1px solid #E4E4E7;"><td style="padding:10px 0;color:var(--muted);width:40%;">${k}</td><td style="padding:10px 0;font-weight:700;">${v}</td></tr>`)
              .join('')}
          </table>
        </div>
        <div style="border:2px solid var(--dark);padding:28px;background:#F4F4F5;">
          <div style="font-size:34px;font-weight:700;font-family:'Space Grotesk';color:#EA580C;">${GAZEBO_DETAIL.price}</div>
          <div style="font-size:12px;font-weight:600;color:var(--muted);margin-bottom:20px;">${GAZEBO_DETAIL.gstNote}</div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:8px;">Size</div>
          <div style="display:flex;gap:8px;margin-bottom:16px;">
            ${GAZEBO_DETAIL.variants.sizes.map((s, i) => `<span style="padding:8px 14px;font-size:12px;font-weight:700;border:2px solid ${i === 1 ? '#EA580C' : '#18181B'};background:${i === 1 ? '#EA580C' : '#fff'};color:${i === 1 ? '#fff' : '#09090B'};">${s}</span>`).join('')}
          </div>
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:8px;">Colour</div>
          <div style="display:flex;gap:8px;margin-bottom:24px;">
            ${GAZEBO_DETAIL.variants.colours.map((c, i) => `<span style="padding:8px 12px;font-size:12px;font-weight:700;border:2px solid ${i === 0 ? '#EA580C' : '#18181B'};background:${i === 0 ? '#09090B' : '#fff'};color:${i === 0 ? '#fff' : '#09090B'};">${c}</span>`).join('')}
          </div>
          <button class="btn-orange" style="width:100%;height:46px;margin-bottom:10px;">Get Quote</button>
          <button class="btn-black" style="width:100%;height:44px;background:#16A34A;">${whatsappSvg(16)}<span>WhatsApp Enquiry</span></button>
        </div>
      </div>

      <h2 style="margin:52px 0 18px;font-size:24px;text-transform:uppercase;">Related Hardware</h2>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:18px;">${[PRODUCTS[1], PRODUCTS[4], PRODUCTS[2], PRODUCTS[3]].map(posterCardHtml).join('')}</div>
    </div>
    ${footerHtml()}
  `;

  const inquiryModalBody = `
    <div style="position:relative;">
      ${detailContent}
      <div style="position:absolute;inset:0;background:rgba(9,9,11,0.72);display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:120px 24px;">
        <div style="width:100%;max-width:460px;background:#fff;border:3px solid #09090B;padding:28px;">
          <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #09090B;padding-bottom:12px;margin-bottom:18px;">
            <h2 style="margin:0;font-size:20px;text-transform:uppercase;">Get Quote</h2>
            <span>✕</span>
          </div>
          <p style="font-size:12px;font-weight:600;color:#EA580C;margin:0 0 16px;">${GAZEBO_DETAIL.title} · 10x10 ft</p>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="height:40px;border:1.5px solid #09090B;padding:0 12px;display:flex;align-items:center;">Krunal Mehta</div>
            <div style="height:40px;border:1.5px solid #09090B;padding:0 12px;display:flex;align-items:center;">+91 98251 44556</div>
            <div style="height:40px;border:1.5px solid #09090B;padding:0 12px;display:flex;align-items:center;color:var(--muted);">events@suratmedia.in</div>
            <div style="height:76px;border:1.5px solid #09090B;padding:10px 12px;">Need 10 pieces delivered in Surat.</div>
            <button class="btn-orange" style="width:100%;height:44px;">Submit Inquiry</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const aboutContactBody = `
    ${headerHtml('Contact')}
    <section style="background:#09090B;color:#fff;padding:56px 0;">
      <div class="container">
        <span style="color:#EA580C;font-size:12px;font-weight:700;text-transform:uppercase;">Surat · Gujarat</span>
        <h1 style="margin:10px 0 12px;font-size:48px;text-transform:uppercase;">BUILT FOR BOLD BRANDING.</h1>
        <p style="margin:0;color:#A1A1AA;max-width:720px;font-size:16px;">${BRAND.legalName} supplies advertising tents, standees, LED boards, and digital media from Ring Road, Surat.</p>
      </div>
    </section>
    <div class="container" style="padding-top:40px;display:grid;grid-template-columns:1fr 1fr;gap:32px;">
      <div style="border:2px solid var(--dark);padding:28px;">
        <h2 style="margin:0 0 16px;font-size:22px;text-transform:uppercase;">Office &amp; Dispatch</h2>
        <p><strong>Address:</strong> ${BRAND.address}</p>
        <p><strong>Phone:</strong> ${BRAND.phone}</p>
        <p><strong>Email:</strong> ${BRAND.email}</p>
        <p><strong>Hours:</strong> ${BRAND.hours}</p>
        <div style="margin-top:20px;height:180px;background:#F4F4F5;border:1.5px solid var(--dark);display:flex;align-items:center;justify-content:center;font-weight:700;">RING ROAD SURAT · MAP VIEW</div>
      </div>
      <div style="border:2px solid var(--dark);padding:28px;background:#F4F4F5;">
        <h2 style="margin:0 0 16px;font-size:22px;text-transform:uppercase;">Direct Inquiry</h2>
        <div style="display:flex;flex-direction:column;gap:12px;">
          <div style="height:40px;background:#fff;border:1.5px solid var(--dark);padding:0 12px;display:flex;align-items:center;">Name *</div>
          <div style="height:40px;background:#fff;border:1.5px solid var(--dark);padding:0 12px;display:flex;align-items:center;">Phone *</div>
          <div style="height:40px;background:#fff;border:1.5px solid var(--dark);padding:0 12px;display:flex;align-items:center;">Email</div>
          <div style="height:96px;background:#fff;border:1.5px solid var(--dark);padding:12px;">Requirement details...</div>
          <button class="btn-orange" style="width:100%;height:44px;">Send Inquiry</button>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const mobileBody = `
    <div style="width:390px;background:#fff;">
      <header class="header">
        <div style="height:58px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;">
          <span>${menuSvg(22)}</span>
          <span class="wordmark" style="font-size:18px;">${BRAND.name}.</span>
          <button class="btn-orange" style="height:32px;padding:0 10px;font-size:11px;">Quote</button>
        </div>
      </header>
      <div style="background:#09090B;color:#fff;padding:28px 16px;border-bottom:4px solid #EA580C;">
        <div style="font-size:11px;font-weight:700;color:#EA580C;text-transform:uppercase;">Shyamal Enterprise · Surat</div>
        <h1 style="font-size:32px;line-height:1;text-transform:uppercase;margin:10px 0 14px;">DISPLAY HARDWARE BUILT TO STAND OUT.</h1>
        <div style="height:170px;margin-bottom:14px;">${PRODUCT_SVGS.gazebo('#EA580C', '#FFFFFF', '#18181B')}</div>
        <button class="btn-orange" style="width:100%;">Explore Catalog</button>
      </div>
      <div style="padding:20px 16px;">
        <h2 style="font-size:20px;text-transform:uppercase;margin:0 0 12px;">01 / Categories</h2>
        ${CATEGORIES.slice(0, 4)
          .map(
            (c, i) => `<div style="display:flex;justify-content:space-between;padding:12px 0;border-bottom:1px solid #E4E4E7;font-weight:700;font-size:13px;"><span><span style="color:#EA580C;">0${i + 1}</span> ${c.name}</span><span>${c.count} →</span></div>`
          )
          .join('')}
        <h2 style="font-size:20px;text-transform:uppercase;margin:24px 0 12px;">02 / Featured</h2>
        <div style="display:flex;flex-direction:column;gap:14px;padding-bottom:76px;">
          ${featured.slice(0, 3).map(posterCardHtml).join('')}
        </div>
      </div>
      <div class="wa-float" style="right:14px;bottom:14px;">${whatsappSvg(16)}<span>WhatsApp</span></div>
    </div>
  `;

  await renderDesignScreens('02-bold-editorial', {
    home: { html: wrapHtml({ title: 'Bold Editorial - Home', fontsUrl: FONTS, css: CSS, body: homeBody }) },
    products: { html: wrapHtml({ title: 'Bold Editorial - Products', fontsUrl: FONTS, css: CSS, body: productsBody }) },
    category: { html: wrapHtml({ title: 'Bold Editorial - Category', fontsUrl: FONTS, css: CSS, body: categoryBody }) },
    'product-detail': { html: wrapHtml({ title: 'Bold Editorial - Product Detail', fontsUrl: FONTS, css: CSS, body: detailContent }) },
    'about-contact': { html: wrapHtml({ title: 'Bold Editorial - About & Contact', fontsUrl: FONTS, css: CSS, body: aboutContactBody }) },
    'inquiry-modal': { html: wrapHtml({ title: 'Bold Editorial - Inquiry Modal', fontsUrl: FONTS, css: CSS, body: inquiryModalBody }) },
    'mobile-home': { width: 390, height: 844, html: wrapHtml({ title: 'Bold Editorial - Mobile', fontsUrl: FONTS, css: CSS, body: mobileBody, width: 390 }) },
  });
}
