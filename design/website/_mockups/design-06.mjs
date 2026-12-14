import { BRAND, CATEGORIES, GAZEBO_DETAIL, PRODUCTS, PRODUCT_SVGS } from './shared-data.mjs';
import { menuSvg, renderDesignScreens, searchSvg, whatsappSvg, wrapHtml } from './render-common.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Nunito:wght@700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';

const CSS = `
  :root {
    --bg: #FFF9F5;
    --surface: #FFFFFF;
    --peach: #FFEDD5;
    --border: #FED7AA;
    --ink: #1F2937;
    --muted: #6B7280;
    --orange: #EA580C;
    --sky: #0EA5E9;
  }
  body { background: var(--bg); color: var(--ink); font-family: 'Plus Jakarta Sans', sans-serif; font-size: 14px; line-height: 1.55; }
  h1, h2, h3, .wordmark { font-family: 'Nunito', sans-serif; }
  .container { max-width: 1220px; margin: 0 auto; padding: 0 32px; }
  .wordmark { color: var(--orange); font-size: 24px; font-weight: 800; letter-spacing: -0.02em; }
  .card { background: var(--surface); border: 1.5px solid #F3E8DF; border-radius: 24px; box-shadow: 0 8px 24px rgba(234,88,12,0.06); }
  .btn-pill { height: 42px; padding: 0 22px; border-radius: 999px; background: var(--orange); color: #fff; font-weight: 700; font-size: 13.5px; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .btn-soft { height: 42px; padding: 0 20px; border-radius: 999px; background: var(--peach); color: #9A3412; font-weight: 700; font-size: 13.5px; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .footer { background: #1F2937; color: #E5E7EB; border-radius: 32px 32px 0 0; margin-top: 64px; }
  .wa-float { position: absolute; right: 24px; bottom: 24px; z-index: 30; background: #16A34A; color: #fff; height: 46px; padding: 0 20px; border-radius: 999px; display: inline-flex; align-items: center; gap: 8px; font-weight: 700; font-size: 13px; box-shadow: 0 10px 24px rgba(22,163,74,0.3); }
`;

function headerHtml(active = 'Home') {
  return `
  <header style="padding:16px 0 0;">
    <div class="container">
      <div style="background:#fff;border:1.5px solid #F3E8DF;border-radius:999px;height:66px;padding:0 24px;display:flex;align-items:center;justify-content:space-between;box-shadow:0 4px 16px rgba(234,88,12,0.05);">
        <span class="wordmark">${BRAND.name}</span>
        <nav style="display:flex;gap:8px;font-size:13.5px;font-weight:600;">
          ${['Home', 'Products', 'Categories', 'About', 'Contact'].map((n) => `<span style="padding:6px 14px;border-radius:999px;${n === active ? 'background:#FFEDD5;color:#EA580C;' : 'color:#4B5563;'}">${n}</span>`).join('')}
        </nav>
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="width:190px;height:38px;border-radius:999px;background:#FFF9F5;border:1px solid var(--border);display:flex;align-items:center;gap:8px;padding:0 14px;color:var(--muted);font-size:12.5px;">${searchSvg(14)}<span>Search...</span></div>
          <button class="btn-pill" style="height:38px;padding:0 18px;">Get Quote</button>
        </div>
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="footer">
    <div class="container" style="padding:48px 32px;display:grid;grid-template-columns:1.4fr 1fr 1.2fr;gap:36px;font-size:13px;">
      <div><span class="wordmark">${BRAND.name}</span><p style="margin-top:10px;color:#9CA3AF;">${BRAND.legalName} — Friendly wholesale display supply in Surat.</p></div>
      <div><h4 style="color:#fff;margin:0 0 10px;">Quick Links</h4><div style="display:flex;flex-direction:column;gap:6px;"><span>Home</span><span>Products</span><span>Categories</span><span>About &amp; Contact</span></div></div>
      <div><h4 style="color:#fff;margin:0 0 10px;">Say Hello</h4><div>${BRAND.address}</div><div>${BRAND.phone} · ${BRAND.email}</div><div>${BRAND.hours}</div></div>
    </div>
  </footer>
  <div class="wa-float">${whatsappSvg(17)}<span>WhatsApp</span></div>`;
}

function roundedCardHtml(p) {
  return `
  <div class="card" style="padding:16px;display:flex;flex-direction:column;">
    <div style="height:195px;border-radius:18px;background:#FFF3EA;overflow:hidden;margin-bottom:14px;">
      ${PRODUCT_SVGS[p.svgKey]('#EA580C', '#1F2937', '#FFF3EA')}
    </div>
    <span style="align-self:flex-start;background:#E0F2FE;color:#0284C7;font-size:11px;font-weight:700;padding:3px 10px;border-radius:999px;">${p.category}</span>
    <h3 style="margin:8px 0 4px;font-size:17px;">${p.name}</h3>
    <p style="margin:0 0 14px;font-size:12.5px;color:var(--muted);">${p.shortSpec}</p>
    <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
      <div>${p.hasPrice ? `<strong style="font-size:18px;">${p.priceText}</strong> <span style="font-size:11px;color:var(--muted);">Incl. GST</span>` : `<span style="font-size:13px;font-weight:700;color:#EA580C;">Price on request</span>`}</div>
      <button class="btn-pill" style="height:34px;padding:0 16px;font-size:12px;">${p.hasPrice ? 'Details' : 'Get Quote'}</button>
    </div>
  </div>`;
}

export async function buildDesign06() {
  const featured = PRODUCTS.filter((p) => p.featured);
  const pastelTints = ['#FFEDD5', '#E0F2FE', '#DCFCE7', '#FEF3C7', '#FCE7F3'];

  const homeBody = `
    ${headerHtml('Home')}
    <section class="container" style="padding-top:40px;">
      <div class="card" style="padding:44px;display:grid;grid-template-columns:1.1fr 0.9fr;gap:36px;align-items:center;background:linear-gradient(135deg,#FFFFFF 0%,#FFF3EA 100%);">
        <div>
          <span style="display:inline-block;background:#FFEDD5;color:#EA580C;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:700;">✨ Direct from Shyamal Enterprise, Surat</span>
          <h1 style="font-size:44px;line-height:1.12;margin:14px 0;">Display Products Made Easy &amp; Affordable</h1>
          <p style="font-size:15.5px;color:var(--muted);margin:0 0 24px;">Order printed gazebos, roll-up standees, LED frames, and umbrellas with clear GST-inclusive rates.</p>
          <div style="display:flex;gap:12px;margin-bottom:24px;">
            <button class="btn-pill" style="height:46px;padding:0 26px;">Browse Products</button>
            <button class="btn-soft" style="height:46px;padding:0 24px;">Get Quote</button>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <span style="background:#fff;border:1px solid var(--border);border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700;">500+ Surat Clients</span>
            <span style="background:#fff;border:1px solid var(--border);border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700;">18% GST Included</span>
            <span style="background:#fff;border:1px solid var(--border);border-radius:999px;padding:6px 14px;font-size:12px;font-weight:700;">Fast Dispatch</span>
          </div>
        </div>
        <div style="display:flex;justify-content:center;">
          <div style="width:360px;height:300px;background:#FFEDD5;border-radius:42% 58% 48% 52% / 46% 42% 58% 54%;padding:28px;border:3px solid #FDBA74;">
            ${PRODUCT_SVGS.gazebo('#EA580C', '#1F2937', 'transparent')}
          </div>
        </div>
      </div>
    </section>

    <section class="container" style="padding-top:48px;">
      <h2 style="margin:0 0 18px;font-size:26px;">Browse Categories</h2>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:14px;">
        ${CATEGORIES.map(
          (c, i) => `
          <div style="background:${pastelTints[i]};border-radius:24px;padding:20px;text-align:center;">
            <div style="height:82px;border-radius:16px;background:rgba(255,255,255,0.75);overflow:hidden;margin-bottom:10px;">
              ${PRODUCT_SVGS[['gazebo', 'standee', 'ledFrame', 'umbrella', 'ink'][i]]('#EA580C', '#1F2937', '#FFFFFF')}
            </div>
            <div style="font-weight:800;font-size:14px;">${c.name}</div>
            <div style="font-size:12px;color:#4B5563;margin-top:2px;">${c.count} items</div>
          </div>`
        ).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:52px;">
      <h2 style="margin:0 0 18px;font-size:26px;">Popular Displays</h2>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        ${featured.slice(0, 3).map(roundedCardHtml).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:48px;">
      <div class="card" style="padding:28px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px;background:#FFEDD5;border-color:#FDBA74;">
        <div><h3 style="margin:0 0 4px;">🎨 Quality Printing</h3><p style="margin:0;font-size:13px;">Bright, long-lasting branding for indoors &amp; outdoors.</p></div>
        <div><h3 style="margin:0 0 4px;">📦 Bulk Orders</h3><p style="margin:0;font-size:13px;">Great dealer rates for agencies &amp; event teams.</p></div>
        <div><h3 style="margin:0 0 4px;">🚚 Quick Delivery</h3><p style="margin:0;font-size:13px;">Speedy dispatch from Ring Road, Surat.</p></div>
      </div>
    </section>

    <section class="container" style="padding-top:36px;">
      <div class="card" style="padding:32px;display:flex;justify-content:space-between;align-items:center;">
        <div><h2 style="margin:0 0 6px;font-size:24px;">Need help picking the right size?</h2><p style="margin:0;color:var(--muted);">Chat with our Surat team for fast pricing and artwork guidance.</p></div>
        <button class="btn-pill" style="height:46px;padding:0 26px;">Get Quote</button>
      </div>
    </section>
    ${footerHtml()}
  `;

  const productsBody = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:36px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:20px;">
        <h1 style="margin:0;font-size:32px;">All Products</h1>
        <div style="display:flex;gap:8px;">
          <span style="padding:8px 16px;border-radius:999px;background:#EA580C;color:#fff;font-size:12.5px;font-weight:700;">All</span>
          ${CATEGORIES.slice(0, 3).map((c) => `<span style="padding:8px 16px;border-radius:999px;background:#fff;border:1px solid var(--border);font-size:12.5px;font-weight:600;">${c.name}</span>`).join('')}
          <span style="padding:8px 16px;border-radius:999px;background:#FFEDD5;color:#9A3412;font-size:12.5px;font-weight:700;">Has Price ✓</span>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        ${PRODUCTS.slice(0, 6).map(roundedCardHtml).join('')}
      </div>
      <div style="display:flex;justify-content:center;gap:8px;margin-top:36px;">
        <button class="btn-pill" style="height:36px;padding:0 16px;">1</button>
        <button class="btn-soft" style="height:36px;padding:0 16px;">2</button>
      </div>
    </div>
    ${footerHtml()}
  `;

  const cat = CATEGORIES[0];
  const categoryBody = `
    ${headerHtml('Categories')}
    <div class="container" style="padding-top:36px;">
      <div class="card" style="padding:32px;background:#FFEDD5;border-color:#FDBA74;margin-bottom:28px;">
        <span style="background:#fff;padding:4px 12px;border-radius:999px;font-size:11.5px;font-weight:700;color:#EA580C;">${cat.count} Products</span>
        <h1 style="margin:10px 0 8px;font-size:32px;">${cat.name}</h1>
        <p style="margin:0;max-width:680px;color:#4B5563;">${cat.description}</p>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        ${[PRODUCTS[0], PRODUCTS[1], PRODUCTS[4]].map(roundedCardHtml).join('')}
      </div>
    </div>
    ${footerHtml()}
  `;

  const detailContent = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:28px;">
      <div style="font-size:12px;color:var(--muted);margin-bottom:16px;">Home / ${GAZEBO_DETAIL.category} / <strong>${GAZEBO_DETAIL.title}</strong></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:32px;align-items:start;">
        <div class="card" style="padding:20px;">
          <div style="height:350px;border-radius:18px;background:#FFF3EA;">${PRODUCT_SVGS.gazebo('#EA580C', '#1F2937', '#FFF3EA')}</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px;">
            <div style="height:70px;border-radius:14px;border:2px solid #EA580C;overflow:hidden;">${PRODUCT_SVGS.gazebo('#EA580C', '#1F2937', '#FFF3EA')}</div>
            <div style="height:70px;border-radius:14px;border:1px solid #F3E8DF;overflow:hidden;">${PRODUCT_SVGS.canopy('#EA580C', '#1F2937', '#FFF3EA')}</div>
            <div style="height:70px;border-radius:14px;border:1px solid #F3E8DF;overflow:hidden;">${PRODUCT_SVGS.umbrella('#EA580C', '#1F2937', '#FFF3EA')}</div>
            <div style="height:70px;border-radius:14px;border:1px solid #F3E8DF;overflow:hidden;">${PRODUCT_SVGS.easel('#EA580C', '#1F2937', '#FFF3EA')}</div>
          </div>
        </div>
        <div class="card" style="padding:28px;">
          <span style="background:#E0F2FE;color:#0284C7;font-size:11px;font-weight:700;padding:4px 12px;border-radius:999px;">${GAZEBO_DETAIL.category}</span>
          <h1 style="margin:10px 0 12px;font-size:28px;">${GAZEBO_DETAIL.title}</h1>
          <div style="font-size:28px;font-weight:800;color:#EA580C;margin-bottom:14px;">${GAZEBO_DETAIL.price} <span style="font-size:13px;font-weight:500;color:var(--muted);">${GAZEBO_DETAIL.gstNote}</span></div>
          <p style="color:var(--muted);margin:0 0 18px;">${GAZEBO_DETAIL.description}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px;">
            ${GAZEBO_DETAIL.variants.sizes.map((s, i) => `<span style="padding:7px 16px;border-radius:999px;font-size:12.5px;font-weight:700;background:${i === 1 ? '#EA580C' : '#FFF9F5'};color:${i === 1 ? '#fff' : '#1F2937'};border:1px solid var(--border);">${s}</span>`).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:20px;">
            ${GAZEBO_DETAIL.variants.colours.map((c, i) => `<span style="padding:7px 16px;border-radius:999px;font-size:12.5px;font-weight:700;background:${i === 0 ? '#FFEDD5' : '#FFF9F5'};color:${i === 0 ? '#9A3412' : '#1F2937'};border:1px solid var(--border);">${c}</span>`).join('')}
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
            ${GAZEBO_DETAIL.specs.map(([k, v]) => `<tr style="border-bottom:1px solid #F3E8DF;"><td style="padding:8px 0;color:var(--muted);">${k}</td><td style="padding:8px 0;font-weight:700;">${v}</td></tr>`).join('')}
          </table>
        </div>
      </div>

      <!-- Sticky Bottom Action Bar -->
      <div class="card" style="margin-top:24px;padding:14px 24px;display:flex;justify-content:space-between;align-items:center;border:2px solid #FDBA74;background:#FFFDFB;">
        <div>
          <strong>${GAZEBO_DETAIL.title} (10x10 ft · Brand Orange)</strong>
          <div style="font-size:12px;color:var(--muted);">${GAZEBO_DETAIL.price} ${GAZEBO_DETAIL.gstNote}</div>
        </div>
        <div style="display:flex;gap:10px;">
          <button class="btn-pill">Get Quote</button>
          <button class="btn-pill" style="background:#16A34A;">${whatsappSvg(16)} WhatsApp</button>
        </div>
      </div>

      <h2 style="margin:44px 0 18px;font-size:24px;">Related Displays</h2>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">${[PRODUCTS[1], PRODUCTS[4], PRODUCTS[2]].map(roundedCardHtml).join('')}</div>
    </div>
    ${footerHtml()}
  `;

  const inquiryModalBody = `
    <div style="position:relative;">
      ${detailContent}
      <div style="position:absolute;inset:0;background:rgba(31,41,55,0.55);display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:120px 24px;">
        <div class="card" style="width:100%;max-width:440px;padding:28px;">
          <h2 style="margin:0 0 4px;font-size:22px;">Get a Quick Quote</h2>
          <p style="margin:0 0 16px;font-size:12.5px;color:var(--muted);">${GAZEBO_DETAIL.title}</p>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="height:40px;border:1px solid var(--border);border-radius:999px;padding:0 16px;display:flex;align-items:center;">Krunal Mehta</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:999px;padding:0 16px;display:flex;align-items:center;">+91 98251 44556</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:999px;padding:0 16px;display:flex;align-items:center;">events@suratmedia.in</div>
            <div style="height:76px;border:1px solid var(--border);border-radius:18px;padding:12px 16px;">Need 10 pieces in Surat.</div>
            <button class="btn-pill" style="width:100%;">Send Quote Request</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const aboutContactBody = `
    ${headerHtml('Contact')}
    <div class="container" style="padding-top:36px;">
      <div class="card" style="padding:36px;background:#FFEDD5;border-color:#FDBA74;margin-bottom:28px;">
        <h1 style="margin:0 0 8px;font-size:34px;">Hey! Let's talk displays.</h1>
        <p style="margin:0;color:#4B5563;max-width:680px;">${BRAND.legalName} has been helping Surat and pan-India businesses stand out with dependable gazebos, standees, and LED boards.</p>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:24px;">
        <div class="card" style="padding:28px;">
          <h2 style="margin:0 0 14px;">Visit or Call Us</h2>
          <p><strong>Address:</strong> ${BRAND.address}</p>
          <p><strong>Phone:</strong> ${BRAND.phone}</p>
          <p><strong>Email:</strong> ${BRAND.email}</p>
          <p><strong>Hours:</strong> ${BRAND.hours}</p>
          <div style="margin-top:16px;height:160px;border-radius:18px;background:#FFF3EA;display:flex;align-items:center;justify-content:center;font-weight:700;">Ring Road, Surat Map</div>
        </div>
        <div class="card" style="padding:28px;">
          <h2 style="margin:0 0 14px;">Drop Us a Note</h2>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="height:40px;border:1px solid var(--border);border-radius:999px;padding:0 16px;display:flex;align-items:center;color:var(--muted);">Your Name *</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:999px;padding:0 16px;display:flex;align-items:center;color:var(--muted);">Phone / WhatsApp *</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:999px;padding:0 16px;display:flex;align-items:center;color:var(--muted);">Email</div>
            <div style="height:90px;border:1px solid var(--border);border-radius:18px;padding:12px 16px;color:var(--muted);">Tell us what you are planning...</div>
            <button class="btn-pill" style="width:100%;">Send Message</button>
          </div>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const mobileBody = `
    <div style="width:390px;background:var(--bg);padding:12px 14px 76px;">
      <header style="background:#fff;border-radius:999px;height:56px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;border:1.5px solid #F3E8DF;margin-bottom:14px;">
        <div style="display:flex;align-items:center;gap:8px;"><span>${menuSvg(20)}</span><span class="wordmark" style="font-size:19px;">${BRAND.name}</span></div>
        <button class="btn-pill" style="height:32px;padding:0 12px;font-size:11.5px;">Get Quote</button>
      </header>
      <div class="card" style="padding:20px;background:linear-gradient(135deg,#fff,#FFF3EA);margin-bottom:20px;">
        <h1 style="font-size:24px;line-height:1.2;margin:0 0 10px;">Display Products Made Easy</h1>
        <div style="height:160px;border-radius:20px;background:#FFEDD5;overflow:hidden;margin-bottom:12px;">${PRODUCT_SVGS.gazebo('#EA580C', '#1F2937', '#FFEDD5')}</div>
        <button class="btn-pill" style="width:100%;">Browse Products</button>
      </div>
      <h2 style="font-size:19px;margin:0 0 10px;">Categories</h2>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:20px;">
        ${CATEGORIES.slice(0, 4).map((c, i) => `<div style="background:${pastelTints[i]};border-radius:20px;padding:12px;"><div style="font-weight:800;font-size:12.5px;">${c.name}</div><div style="font-size:11px;color:#4B5563;">${c.count} items</div></div>`).join('')}
      </div>
      <h2 style="font-size:19px;margin:0 0 10px;">Popular</h2>
      <div style="display:flex;flex-direction:column;gap:14px;">
        ${featured.slice(0, 2).map(roundedCardHtml).join('')}
      </div>
      <div class="wa-float" style="right:14px;bottom:14px;">${whatsappSvg(16)}<span>WhatsApp</span></div>
    </div>
  `;

  await renderDesignScreens('06-friendly-rounded', {
    home: { html: wrapHtml({ title: 'Friendly Rounded - Home', fontsUrl: FONTS, css: CSS, body: homeBody }) },
    products: { html: wrapHtml({ title: 'Friendly Rounded - Products', fontsUrl: FONTS, css: CSS, body: productsBody }) },
    category: { html: wrapHtml({ title: 'Friendly Rounded - Category', fontsUrl: FONTS, css: CSS, body: categoryBody }) },
    'product-detail': { html: wrapHtml({ title: 'Friendly Rounded - Product Detail', fontsUrl: FONTS, css: CSS, body: detailContent }) },
    'about-contact': { html: wrapHtml({ title: 'Friendly Rounded - About & Contact', fontsUrl: FONTS, css: CSS, body: aboutContactBody }) },
    'inquiry-modal': { html: wrapHtml({ title: 'Friendly Rounded - Inquiry Modal', fontsUrl: FONTS, css: CSS, body: inquiryModalBody }) },
    'mobile-home': { width: 390, height: 844, html: wrapHtml({ title: 'Friendly Rounded - Mobile', fontsUrl: FONTS, css: CSS, body: mobileBody, width: 390 }) },
  });
}
