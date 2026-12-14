import { BRAND, CATEGORIES, GAZEBO_DETAIL, PRODUCTS, PRODUCT_SVGS } from './shared-data.mjs';
import { menuSvg, renderDesignScreens, searchSvg, whatsappSvg, wrapHtml } from './render-common.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:ital,wght@0,600;0,700;1,600&display=swap';

const CSS = `
  :root {
    --bg: #FAF6F0;
    --surface: #FFFDF9;
    --sand: #F2EBE0;
    --border: #E5DBC9;
    --ink: #2C221E;
    --muted: #786B61;
    --orange: #EA580C;
  }
  body { background: var(--bg); color: var(--ink); font-family: 'DM Sans', sans-serif; font-size: 14px; line-height: 1.6; }
  h1, h2, h3, .serif, .wordmark { font-family: 'Playfair Display', serif; }
  .container { max-width: 1200px; margin: 0 auto; padding: 0 36px; }
  .wordmark { color: var(--orange); font-size: 25px; font-weight: 700; font-style: italic; letter-spacing: -0.01em; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 14px; }
  .btn-orange { height: 42px; padding: 0 22px; border-radius: 999px; background: var(--orange); color: #fff; font-weight: 600; font-size: 13.5px; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .btn-outline { height: 42px; padding: 0 22px; border-radius: 999px; background: transparent; color: var(--ink); font-weight: 600; font-size: 13.5px; border: 1px solid #CBBBA4; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .footer { background: #2C221E; color: #E5DBC9; margin-top: 80px; }
  .wa-float { position: absolute; right: 28px; bottom: 28px; z-index: 30; background: #16A34A; color: #fff; height: 44px; padding: 0 18px; border-radius: 999px; display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13px; }
`;

function headerHtml(transparent = false, active = 'Home') {
  return `
  <header style="${transparent ? 'position:absolute;top:0;left:0;right:0;z-index:20;background:linear-gradient(180deg,rgba(44,34,30,0.6),transparent);color:#FFFDF9;' : 'background:#FFFDF9;border-bottom:1px solid var(--border);'}">
    <div class="container" style="height:78px;display:flex;align-items:center;justify-content:space-between;">
      <span class="wordmark">${BRAND.name}</span>
      <nav style="display:flex;gap:28px;font-size:14px;font-weight:500;">
        ${['Home', 'Products', 'Categories', 'About', 'Contact'].map((n) => `<span style="${n === active ? 'color:#EA580C;font-weight:700;' : ''}">${n}</span>`).join('')}
      </nav>
      <div style="display:flex;align-items:center;gap:14px;">
        <span>${searchSvg(17)}</span>
        <button class="btn-orange" style="height:38px;padding:0 18px;">Get Quote</button>
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="footer">
    <div class="container" style="padding:56px 36px;display:grid;grid-template-columns:1.4fr 1fr 1.2fr;gap:40px;font-size:13.5px;">
      <div>
        <span class="wordmark">${BRAND.name}</span>
        <p style="margin-top:12px;color:#CBBBA4;max-width:320px;">${BRAND.legalName} — Crafted display hardware &amp; outdoor branding solutions from Surat.</p>
      </div>
      <div>
        <h4 style="color:#FFFDF9;margin:0 0 12px;font-family:'DM Sans';font-size:12px;text-transform:uppercase;letter-spacing:0.08em;">Explore</h4>
        <div style="display:flex;flex-direction:column;gap:8px;"><span>Home</span><span>Products</span><span>Categories</span><span>About &amp; Contact</span></div>
      </div>
      <div>
        <h4 style="color:#FFFDF9;margin:0 0 12px;font-family:'DM Sans';font-size:12px;text-transform:uppercase;letter-spacing:0.08em;">Visit Us</h4>
        <div>${BRAND.address}</div>
        <div>${BRAND.phone} · ${BRAND.email}</div>
        <div>${BRAND.hours}</div>
      </div>
    </div>
  </footer>
  <div class="wa-float">${whatsappSvg(17)}<span>WhatsApp</span></div>`;
}

function airyCardHtml(p) {
  return `
  <div class="card" style="padding:18px;display:flex;flex-direction:column;">
    <div style="height:210px;border-radius:10px;background:var(--sand);overflow:hidden;margin-bottom:16px;">
      ${PRODUCT_SVGS[p.svgKey]('#EA580C', '#2C221E', '#F2EBE0')}
    </div>
    <span style="font-size:11px;font-weight:600;text-transform:uppercase;letter-spacing:0.06em;color:var(--muted);">${p.category}</span>
    <h3 style="margin:6px 0 8px;font-size:19px;">${p.name}</h3>
    <p style="margin:0 0 16px;font-size:13px;color:var(--muted);">${p.shortSpec}</p>
    <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;padding-top:12px;border-top:1px solid var(--border);">
      ${p.hasPrice ? `<div><strong style="font-size:17px;">${p.priceText}</strong> <span style="font-size:11px;color:var(--muted);">Incl. GST</span></div>` : `<span style="font-size:14px;font-weight:600;">Price on request</span>`}
      <button class="btn-outline" style="height:34px;padding:0 14px;font-size:12px;">${p.hasPrice ? 'View' : 'Get Quote'}</button>
    </div>
  </div>`;
}

export async function buildDesign04() {
  const featured = PRODUCTS.filter((p) => p.featured);

  const homeBody = `
    <div style="position:relative;">
      ${headerHtml(true, 'Home')}
      <section style="background:linear-gradient(135deg,#3D2F28 0%,#2C221E 60%,#5C3A28 100%);color:#FFFDF9;padding:128px 0 88px;">
        <div class="container" style="display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;">
          <div>
            <span style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#FDBA74;">Shyamal Enterprise · Surat</span>
            <h1 style="font-size:50px;line-height:1.1;margin:14px 0 18px;">Elevated Displays for Memorable Spaces</h1>
            <p style="font-size:16px;color:#E5DBC9;margin:0 0 28px;max-width:500px;">Thoughtfully built gazebo tents, teak easels, backlit LED frames, and printed canopies — direct from our Surat studio.</p>
            <div style="display:flex;gap:14px;">
              <button class="btn-orange" style="height:46px;padding:0 26px;">Explore Collection</button>
              <button class="btn-outline" style="height:46px;padding:0 26px;color:#FFFDF9;border-color:rgba(255,253,249,0.4);">Get Quote</button>
            </div>
          </div>
          <div style="background:rgba(255,253,249,0.08);border:1px solid rgba(255,253,249,0.2);border-radius:16px;padding:24px;">
            <div style="height:280px;border-radius:10px;overflow:hidden;">${PRODUCT_SVGS.gazebo('#EA580C', '#2C221E', '#FAF6F0')}</div>
          </div>
        </div>
      </section>
    </div>

    <!-- Editorial Masonry Categories -->
    <section class="container" style="padding-top:72px;">
      <div style="text-align:center;margin-bottom:36px;">
        <span style="font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:#EA580C;font-weight:700;">Curated Collections</span>
        <h2 style="margin:6px 0 0;font-size:34px;">Browse by Category</h2>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-bottom:20px;">
        ${CATEGORIES.slice(0, 2)
          .map(
            (c, i) => `
          <div class="card" style="padding:26px;display:grid;grid-template-columns:1fr 160px;gap:20px;align-items:center;background:#F2EBE0;">
            <div><span style="font-size:12px;color:var(--muted);">${c.count} Products</span><h3 style="margin:6px 0 8px;font-size:24px;">${c.name}</h3><p style="margin:0;font-size:13px;color:var(--muted);">${c.description}</p></div>
            <div style="height:120px;border-radius:10px;overflow:hidden;">${PRODUCT_SVGS[['gazebo', 'standee'][i]]('#EA580C', '#2C221E', '#FFFDF9')}</div>
          </div>`
          )
          .join('')}
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        ${CATEGORIES.slice(2)
          .map(
            (c, i) => `
          <div class="card" style="padding:22px;">
            <div style="height:120px;border-radius:10px;overflow:hidden;margin-bottom:14px;">${PRODUCT_SVGS[['ledFrame', 'umbrella', 'ink'][i]]('#EA580C', '#2C221E', '#F2EBE0')}</div>
            <h3 style="margin:0 0 4px;font-size:20px;">${c.name}</h3>
            <span style="font-size:12px;color:var(--muted);">${c.count} Products →</span>
          </div>`
          )
          .join('')}
      </div>
    </section>

    <section class="container" style="padding-top:72px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:28px;">
        <h2 style="margin:0;font-size:32px;">Featured Showcase</h2>
        <span style="font-size:13px;font-weight:600;color:#EA580C;">View all 8 products →</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;">
        ${featured.slice(0, 3).map(airyCardHtml).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:64px;">
      <div style="background:var(--sand);border-radius:16px;padding:36px;display:grid;grid-template-columns:repeat(3,1fr);gap:28px;">
        <div><h3 style="margin:0 0 6px;font-size:20px;">Quality Printing</h3><p style="margin:0;font-size:13px;color:var(--muted);">Rich colour depth on weatherproof fabrics and backlit panels.</p></div>
        <div><h3 style="margin:0 0 6px;font-size:20px;">Bulk Orders</h3><p style="margin:0;font-size:13px;color:var(--muted);">Tailored production schedules for regional &amp; national rollouts.</p></div>
        <div><h3 style="margin:0 0 6px;font-size:20px;">Quick Delivery</h3><p style="margin:0;font-size:13px;color:var(--muted);">Dispatched carefully from Ring Road, Surat.</p></div>
      </div>
    </section>

    <section class="container" style="padding-top:64px;">
      <div class="card" style="padding:44px;text-align:center;">
        <span style="font-size:12px;text-transform:uppercase;letter-spacing:0.1em;color:#EA580C;font-weight:700;">Our Story</span>
        <h2 style="margin:8px auto 14px;font-size:32px;max-width:620px;">Craftsmanship Meets Commercial Scale in Surat</h2>
        <p style="margin:0 auto 24px;max-width:640px;color:var(--muted);">At ${BRAND.legalName}, we combine clean industrial engineering with warm personal service—helping brands present themselves effortlessly at every venue.</p>
        <button class="btn-orange">Request a Quote</button>
      </div>
    </section>
    ${footerHtml()}
  `;

  const productsBody = `
    ${headerHtml(false, 'Products')}
    <div class="container" style="padding-top:44px;">
      <div style="text-align:center;margin-bottom:36px;">
        <h1 style="margin:0 0 8px;font-size:40px;">The Catalog</h1>
        <p style="margin:0;color:var(--muted);">Transparent GST-inclusive pricing · Custom quotes on request</p>
      </div>
      <div style="display:flex;justify-content:center;gap:10px;margin-bottom:32px;flex-wrap:wrap;">
        <span style="padding:8px 18px;border-radius:999px;background:#2C221E;color:#fff;font-size:12.5px;">All</span>
        ${CATEGORIES.map((c) => `<span style="padding:8px 18px;border-radius:999px;border:1px solid var(--border);background:#FFFDF9;font-size:12.5px;">${c.name}</span>`).join('')}
        <span style="padding:8px 18px;border-radius:999px;border:1px solid #EA580C;color:#EA580C;font-size:12.5px;">Priced Only ✓</span>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;">
        ${PRODUCTS.slice(0, 6).map(airyCardHtml).join('')}
      </div>
      <div style="display:flex;justify-content:center;gap:10px;margin-top:40px;">
        <button class="btn-orange" style="height:36px;padding:0 16px;">1</button>
        <button class="btn-outline" style="height:36px;padding:0 16px;">2</button>
      </div>
    </div>
    ${footerHtml()}
  `;

  const cat = CATEGORIES[0];
  const categoryBody = `
    ${headerHtml(false, 'Categories')}
    <div class="container" style="padding-top:44px;">
      <div style="background:var(--sand);border-radius:16px;padding:40px;margin-bottom:32px;text-align:center;">
        <span style="font-size:12px;color:#EA580C;font-weight:700;text-transform:uppercase;">${cat.count} Products</span>
        <h1 style="margin:8px 0 10px;font-size:38px;">${cat.name}</h1>
        <p style="margin:0 auto;max-width:640px;color:var(--muted);">${cat.description}</p>
      </div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;">
        ${[PRODUCTS[0], PRODUCTS[1], PRODUCTS[4]].map(airyCardHtml).join('')}
      </div>
    </div>
    ${footerHtml()}
  `;

  const detailContent = `
    ${headerHtml(false, 'Products')}
    <div class="container" style="padding-top:36px;">
      <div style="font-size:12px;color:var(--muted);margin-bottom:24px;">Home / ${GAZEBO_DETAIL.category} / ${GAZEBO_DETAIL.title}</div>
      <div style="display:grid;grid-template-columns:1.25fr 0.75fr;gap:44px;align-items:start;">
        <div>
          <div class="card" style="height:460px;background:var(--sand);padding:24px;">${PRODUCT_SVGS.gazebo('#EA580C', '#2C221E', '#F2EBE0')}</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-top:14px;">
            <div class="card" style="height:90px;border:2px solid #EA580C;">${PRODUCT_SVGS.gazebo('#EA580C', '#2C221E', '#F2EBE0')}</div>
            <div class="card" style="height:90px;">${PRODUCT_SVGS.canopy('#EA580C', '#2C221E', '#F2EBE0')}</div>
            <div class="card" style="height:90px;">${PRODUCT_SVGS.umbrella('#EA580C', '#2C221E', '#F2EBE0')}</div>
            <div class="card" style="height:90px;">${PRODUCT_SVGS.easel('#EA580C', '#2C221E', '#F2EBE0')}</div>
          </div>
        </div>
        <div>
          <span style="font-size:12px;text-transform:uppercase;color:#EA580C;font-weight:700;">${GAZEBO_DETAIL.category}</span>
          <h1 style="margin:6px 0 12px;font-size:34px;line-height:1.15;">${GAZEBO_DETAIL.title}</h1>
          <div style="font-size:28px;font-weight:700;color:#2C221E;">${GAZEBO_DETAIL.price} <span style="font-size:13px;font-weight:400;color:var(--muted);">${GAZEBO_DETAIL.gstNote}</span></div>
          <p style="margin:16px 0 22px;color:var(--muted);">${GAZEBO_DETAIL.description}</p>
          <div style="margin-bottom:14px;font-size:12px;font-weight:700;text-transform:uppercase;">Size</div>
          <div style="display:flex;gap:8px;margin-bottom:18px;">
            ${GAZEBO_DETAIL.variants.sizes.map((s, i) => `<span style="padding:7px 14px;border-radius:999px;font-size:12.5px;border:1px solid ${i === 1 ? '#EA580C' : '#CBBBA4'};background:${i === 1 ? '#FFF7ED' : '#FFFDF9'};color:${i === 1 ? '#EA580C' : '#2C221E'};">${s}</span>`).join('')}
          </div>
          <div style="margin-bottom:20px;font-size:12px;font-weight:700;text-transform:uppercase;">Colour</div>
          <div style="display:flex;gap:8px;margin-bottom:24px;">
            ${GAZEBO_DETAIL.variants.colours.map((c, i) => `<span style="padding:7px 14px;border-radius:999px;font-size:12.5px;border:1px solid ${i === 0 ? '#EA580C' : '#CBBBA4'};background:${i === 0 ? '#2C221E' : '#FFFDF9'};color:${i === 0 ? '#fff' : '#2C221E'};">${c}</span>`).join('')}
          </div>
          <button class="btn-orange" style="width:100%;height:44px;margin-bottom:10px;">Get Quote</button>
          <button class="btn-outline" style="width:100%;height:42px;border-color:#16A34A;color:#16A34A;">${whatsappSvg(16)} WhatsApp Enquiry</button>
          <div style="margin-top:24px;border-top:1px solid var(--border);padding-top:16px;">
            ${GAZEBO_DETAIL.specs.map(([k, v]) => `<div style="display:flex;justify-content:space-between;padding:7px 0;border-bottom:1px solid #EFE8DC;font-size:12.5px;"><span style="color:var(--muted);">${k}</span><strong>${v}</strong></div>`).join('')}
          </div>
        </div>
      </div>
      <h2 style="margin:56px 0 20px;font-size:26px;">You May Also Like</h2>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:24px;">${[PRODUCTS[1], PRODUCTS[4], PRODUCTS[5]].map(airyCardHtml).join('')}</div>
    </div>
    ${footerHtml()}
  `;

  const inquiryModalBody = `
    <div style="position:relative;">
      ${detailContent}
      <div style="position:absolute;inset:0;background:rgba(44,34,30,0.55);display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:120px 24px;">
        <div class="card" style="width:100%;max-width:450px;padding:30px;">
          <h2 style="margin:0 0 6px;font-size:24px;">Request a Quote</h2>
          <p style="margin:0 0 18px;font-size:12.5px;color:var(--muted);">${GAZEBO_DETAIL.title} · 10x10 ft</p>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 12px;display:flex;align-items:center;">Krunal Mehta</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 12px;display:flex;align-items:center;">+91 98251 44556</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 12px;display:flex;align-items:center;">events@suratmedia.in</div>
            <div style="height:76px;border:1px solid var(--border);border-radius:10px;padding:10px 12px;">Need 10 pieces in Surat.</div>
            <button class="btn-orange" style="width:100%;">Submit Inquiry</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const aboutContactBody = `
    ${headerHtml(false, 'Contact')}
    <div class="container" style="padding-top:44px;">
      <div style="max-width:740px;margin:0 auto 44px;text-align:center;">
        <span style="font-size:12px;color:#EA580C;font-weight:700;text-transform:uppercase;">Our Story</span>
        <h1 style="margin:8px 0 14px;font-size:42px;">Rooted in Surat, Trusted Across India</h1>
        <p style="margin:0;color:var(--muted);font-size:16px;">${BRAND.legalName} has helped thousands of exhibitors, retail brands, and print agencies showcase their identity with reliable display products.</p>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;">
        <div class="card" style="padding:30px;background:var(--sand);">
          <h2 style="margin:0 0 14px;font-size:24px;">Showroom &amp; Office</h2>
          <p>${BRAND.address}</p>
          <p>${BRAND.phone} · ${BRAND.email}</p>
          <p>${BRAND.hours}</p>
          <div style="margin-top:18px;height:170px;border-radius:10px;background:#E5DBC9;display:flex;align-items:center;justify-content:center;font-weight:600;">Ring Road, Surat Location</div>
        </div>
        <div class="card" style="padding:30px;">
          <h2 style="margin:0 0 14px;font-size:24px;">Write to Us</h2>
          <div style="display:flex;flex-direction:column;gap:12px;">
            <div style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 12px;display:flex;align-items:center;color:var(--muted);">Your Name *</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 12px;display:flex;align-items:center;color:var(--muted);">Mobile Number *</div>
            <div style="height:40px;border:1px solid var(--border);border-radius:10px;padding:0 12px;display:flex;align-items:center;color:var(--muted);">Email</div>
            <div style="height:90px;border:1px solid var(--border);border-radius:10px;padding:12px;color:var(--muted);">How can we help?</div>
            <button class="btn-orange" style="width:100%;">Send Message</button>
          </div>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const mobileBody = `
    <div style="width:390px;background:var(--bg);">
      <div style="background:#2C221E;color:#FFFDF9;padding:14px 16px 28px;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:20px;">
          <span>${menuSvg(22)}</span>
          <span class="wordmark" style="font-size:20px;">${BRAND.name}</span>
          <button class="btn-orange" style="height:32px;padding:0 12px;font-size:11px;">Quote</button>
        </div>
        <h1 style="font-size:28px;line-height:1.15;margin:0 0 12px;">Elevated Displays for Memorable Spaces</h1>
        <div style="height:160px;border-radius:10px;overflow:hidden;margin-bottom:14px;">${PRODUCT_SVGS.gazebo('#EA580C', '#2C221E', '#FAF6F0')}</div>
        <button class="btn-orange" style="width:100%;">Explore Collection</button>
      </div>
      <div style="padding:20px 16px;">
        <h2 style="font-size:22px;margin:0 0 12px;">Collections</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:24px;">
          ${CATEGORIES.slice(0, 4).map((c) => `<div class="card" style="padding:14px;background:#F2EBE0;"><div class="serif" style="font-size:15px;font-weight:700;">${c.name}</div><div style="font-size:11px;color:var(--muted);">${c.count} items</div></div>`).join('')}
        </div>
        <h2 style="font-size:22px;margin:0 0 12px;">Featured</h2>
        <div style="display:flex;flex-direction:column;gap:16px;padding-bottom:76px;">
          ${featured.slice(0, 2).map(airyCardHtml).join('')}
        </div>
      </div>
      <div class="wa-float" style="right:14px;bottom:14px;">${whatsappSvg(16)}<span>WhatsApp</span></div>
    </div>
  `;

  await renderDesignScreens('04-warm-showcase', {
    home: { html: wrapHtml({ title: 'Warm Showcase - Home', fontsUrl: FONTS, css: CSS, body: homeBody }) },
    products: { html: wrapHtml({ title: 'Warm Showcase - Products', fontsUrl: FONTS, css: CSS, body: productsBody }) },
    category: { html: wrapHtml({ title: 'Warm Showcase - Category', fontsUrl: FONTS, css: CSS, body: categoryBody }) },
    'product-detail': { html: wrapHtml({ title: 'Warm Showcase - Product Detail', fontsUrl: FONTS, css: CSS, body: detailContent }) },
    'about-contact': { html: wrapHtml({ title: 'Warm Showcase - About & Contact', fontsUrl: FONTS, css: CSS, body: aboutContactBody }) },
    'inquiry-modal': { html: wrapHtml({ title: 'Warm Showcase - Inquiry Modal', fontsUrl: FONTS, css: CSS, body: inquiryModalBody }) },
    'mobile-home': { width: 390, height: 844, html: wrapHtml({ title: 'Warm Showcase - Mobile', fontsUrl: FONTS, css: CSS, body: mobileBody, width: 390 }) },
  });
}
