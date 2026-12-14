import { BRAND, CATEGORIES, GAZEBO_DETAIL, PRODUCTS, PRODUCT_SVGS } from './shared-data.mjs';
import { menuSvg, renderDesignScreens, searchSvg, whatsappSvg, wrapHtml } from './render-common.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@600;700;800&display=swap';

const CSS = `
  :root {
    --bg: #F8FAFC;
    --surface: #FFFFFF;
    --border: #E2E8F0;
    --ink: #0F172A;
    --muted: #64748B;
    --orange: #EA580C;
    --orange-hover: #C2410C;
    --secondary: #1D4ED8;
  }
  body { background: var(--bg); color: var(--ink); font-family: 'Inter', sans-serif; font-size: 14px; line-height: 1.5; }
  h1, h2, h3, h4, .wordmark { font-family: 'Poppins', sans-serif; }
  .container { max-width: 1240px; margin: 0 auto; padding: 0 32px; }
  .wordmark { color: var(--orange); font-size: 23px; font-weight: 800; letter-spacing: -0.03em; display: inline-block; border-bottom: 3px solid var(--orange); line-height: 1.05; padding-bottom: 1px; }
  .header { background: var(--surface); border-bottom: 1px solid var(--border); position: relative; z-index: 20; }
  .header-inner { height: 72px; display: flex; align-items: center; justify-content: space-between; gap: 24px; }
  .nav { display: flex; gap: 26px; font-weight: 500; font-size: 14px; color: #334155; }
  .nav .active { color: var(--orange); font-weight: 600; }
  .header-right { display: flex; align-items: center; gap: 12px; }
  .search-box { width: 240px; height: 38px; border: 1px solid #CBD5E1; border-radius: 8px; background: #F8FAFC; display: flex; align-items: center; gap: 8px; padding: 0 12px; color: var(--muted); font-size: 13px; }
  .btn-orange { height: 40px; padding: 0 18px; border-radius: 8px; background: var(--orange); color: #fff; font-weight: 600; font-size: 14px; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .btn-outline { height: 40px; padding: 0 18px; border-radius: 8px; background: #fff; color: var(--ink); font-weight: 600; font-size: 14px; border: 1px solid #CBD5E1; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .btn-wa { height: 42px; padding: 0 18px; border-radius: 8px; background: #16A34A; color: #fff; font-weight: 600; font-size: 14px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04); overflow: hidden; }
  .grid-4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
  .grid-5 { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; }
  .grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
  .price { font-size: 18px; font-weight: 700; color: var(--ink); }
  .gst-tag { font-size: 11px; color: var(--muted); font-weight: 500; }
  .footer { background: #0F172A; color: #CBD5E1; margin-top: 64px; }
  .footer-grid { display: grid; grid-template-columns: 1.4fr 1fr 1.2fr; gap: 40px; padding: 48px 0; }
  .wa-float { position: absolute; right: 24px; bottom: 24px; z-index: 30; background: #16A34A; color: #fff; height: 44px; padding: 0 18px; border-radius: 999px; display: inline-flex; align-items: center; gap: 8px; font-weight: 600; font-size: 13px; box-shadow: 0 8px 20px rgba(22, 163, 74, 0.35); }
`;

function headerHtml(active = 'Home') {
  const nav = ['Home', 'Products', 'Categories', 'About', 'Contact']
    .map((n) => `<span class="${n === active ? 'active' : ''}">${n}</span>`)
    .join('');
  return `
  <header class="header">
    <div class="container header-inner">
      <span class="wordmark">${BRAND.name}</span>
      <nav class="nav">${nav}</nav>
      <div class="header-right">
        <div class="search-box">${searchSvg(15)}<span>Search displays, tents...</span></div>
        <button class="btn-orange">Get Quote</button>
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <span class="wordmark" style="border-color:#EA580C">${BRAND.name}</span>
          <p style="margin-top:12px;font-size:13px;color:#94A3B8;max-width:340px;">${BRAND.legalName} — ${BRAND.tagline}</p>
          <p style="margin-top:10px;font-size:12px;color:#64748B;">GSTIN: ${BRAND.gstin}</p>
        </div>
        <div>
          <h4 style="color:#fff;font-size:13px;text-transform:uppercase;letter-spacing:0.06em;margin:0 0 12px;">Quick Links</h4>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
            <span>Home</span><span>All Products</span><span>Categories</span><span>About Us</span><span>Contact &amp; Quote</span>
          </div>
        </div>
        <div>
          <h4 style="color:#fff;font-size:13px;text-transform:uppercase;letter-spacing:0.06em;margin:0 0 12px;">Contact Surat Office</h4>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;">
            <span>${BRAND.address}</span>
            <span>Phone: ${BRAND.phone}</span>
            <span>Email: ${BRAND.email}</span>
            <span>Hours: ${BRAND.hours}</span>
          </div>
        </div>
      </div>
      <div style="border-top:1px solid #1E293B;padding:16px 0;text-align:center;font-size:12px;color:#64748B;">
        © 2026 ${BRAND.legalName}. All rights reserved.
      </div>
    </div>
  </footer>
  <div class="wa-float">${whatsappSvg(18)}<span>WhatsApp</span></div>`;
}

function productCardHtml(p) {
  return `
  <div class="card" style="display:flex;flex-direction:column;">
    <div style="height:180px;background:#F1F5F9;position:relative;">
      ${PRODUCT_SVGS[p.svgKey]('#EA580C', '#0F172A', '#F1F5F9')}
      ${p.featured ? `<span style="position:absolute;top:10px;left:10px;background:#EA580C;color:#fff;font-size:11px;font-weight:600;padding:3px 10px;border-radius:999px;">Featured</span>` : ''}
    </div>
    <div style="padding:16px;flex:1;display:flex;flex-direction:column;">
      <span style="font-size:11px;font-weight:600;color:#1D4ED8;text-transform:uppercase;">${p.category}</span>
      <h3 style="margin:4px 0 6px;font-size:15px;font-weight:600;">${p.name}</h3>
      <p style="margin:0 0 14px;font-size:12px;color:var(--muted);">${p.shortSpec}</p>
      <div style="margin-top:auto;">
        ${
          p.hasPrice
            ? `<div class="price">${p.priceText} <span class="gst-tag">Incl. GST</span></div>`
            : `<div style="font-size:14px;font-weight:600;color:#334155;">Price on request</div>`
        }
        <div style="display:flex;gap:8px;margin-top:12px;">
          <button class="btn-outline" style="flex:1;height:36px;font-size:12px;">View Details</button>
          <button class="btn-orange" style="height:36px;padding:0 14px;font-size:12px;">Get Quote</button>
        </div>
      </div>
    </div>
  </div>`;
}

export async function buildDesign01() {
  const featured = PRODUCTS.filter((p) => p.featured);

  const homeBody = `
    ${headerHtml('Home')}
    <section style="background:#FFFFFF;border-bottom:1px solid var(--border);padding:52px 0;">
      <div class="container" style="display:grid;grid-template-columns:1.1fr 0.9fr;gap:48px;align-items:center;">
        <div>
          <span style="display:inline-block;background:#FFF7ED;color:#EA580C;border:1px solid #FDBA74;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:600;">Surat's Advertising &amp; Display Supplier</span>
          <h1 style="font-size:44px;line-height:1.15;margin:16px 0 14px;font-weight:800;">Promotional Tents, Standees &amp; LED Frames</h1>
          <p style="font-size:16px;color:var(--muted);margin:0 0 28px;max-width:520px;">Direct wholesale supply from ${BRAND.legalName}, Surat. GST-inclusive transparent rates and custom branding for events, retail, and exhibitions.</p>
          <div style="display:flex;gap:12px;">
            <button class="btn-orange" style="height:46px;padding:0 24px;">Browse Products</button>
            <button class="btn-outline" style="height:46px;padding:0 24px;">Get Quote</button>
          </div>
        </div>
        <div class="card" style="padding:16px;background:#F8FAFC;">
          <div style="height:300px;border-radius:8px;overflow:hidden;">${PRODUCT_SVGS.gazebo('#EA580C', '#0F172A', '#FFFFFF')}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;padding-top:14px;">
            <div>
              <div style="font-weight:700;font-size:15px;">10x10 ft Promotional Gazebo Tent</div>
              <div style="font-size:12px;color:var(--muted);">Custom full-colour canopy · Ready stock</div>
            </div>
            <div style="text-align:right;">
              <div class="price" style="color:#EA580C;">Rs 7,500</div>
              <div class="gst-tag">Incl. GST</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="container" style="padding-top:48px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:20px;">
        <div>
          <h2 style="margin:0;font-size:24px;">Shop by Category</h2>
          <p style="margin:4px 0 0;color:var(--muted);">5 core display &amp; signage ranges</p>
        </div>
        <span style="color:var(--secondary);font-weight:600;font-size:13px;">View all categories →</span>
      </div>
      <div class="grid-5">
        ${CATEGORIES.map(
          (c, i) => `
          <div class="card" style="padding:18px;text-align:center;">
            <div style="height:96px;border-radius:8px;overflow:hidden;margin-bottom:12px;">
              ${PRODUCT_SVGS[['gazebo', 'standee', 'ledFrame', 'umbrella', 'ink'][i]]('#EA580C', '#0F172A', '#F8FAFC')}
            </div>
            <div style="font-weight:600;font-size:14px;">${c.name}</div>
            <div style="font-size:12px;color:var(--muted);margin-top:4px;">${c.count} products</div>
          </div>`
        ).join('')}
      </div>
    </section>

    <section class="container" style="padding-top:52px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;margin-bottom:20px;">
        <div>
          <h2 style="margin:0;font-size:24px;">Featured Products</h2>
          <p style="margin:4px 0 0;color:var(--muted);">Fast-moving hardware with transparent GST pricing</p>
        </div>
        <span style="color:var(--secondary);font-weight:600;font-size:13px;">Browse catalog →</span>
      </div>
      <div class="grid-4">${featured.map(productCardHtml).join('')}</div>
    </section>

    <section style="background:#FFFFFF;border-top:1px solid var(--border);border-bottom:1px solid var(--border);margin-top:52px;padding:34px 0;">
      <div class="container grid-3">
        <div style="display:flex;gap:14px;align-items:flex-start;">
          <div style="width:42px;height:42px;border-radius:10px;background:#FFF7ED;color:#EA580C;display:flex;align-items:center;justify-content:center;font-weight:700;">01</div>
          <div><h3 style="margin:0 0 4px;font-size:15px;">Quality Printing</h3><p style="margin:0;font-size:13px;color:var(--muted);">Sharp colour reproduction and outdoor-grade fabrics.</p></div>
        </div>
        <div style="display:flex;gap:14px;align-items:flex-start;">
          <div style="width:42px;height:42px;border-radius:10px;background:#EFF6FF;color:#1D4ED8;display:flex;align-items:center;justify-content:center;font-weight:700;">02</div>
          <div><h3 style="margin:0 0 4px;font-size:15px;">Bulk Orders</h3><p style="margin:0;font-size:13px;color:var(--muted);">Dedicated wholesale supply for agencies and dealers.</p></div>
        </div>
        <div style="display:flex;gap:14px;align-items:flex-start;">
          <div style="width:42px;height:42px;border-radius:10px;background:#F1F5F9;color:#0F172A;display:flex;align-items:center;justify-content:center;font-weight:700;">03</div>
          <div><h3 style="margin:0 0 4px;font-size:15px;">Quick Delivery</h3><p style="margin:0;font-size:13px;color:var(--muted);">Fast dispatch across Gujarat and pan-India from Surat.</p></div>
        </div>
      </div>
    </section>

    <section class="container" style="padding-top:48px;">
      <div class="card" style="padding:28px;display:flex;justify-content:space-between;align-items:center;gap:24px;">
        <div>
          <h2 style="margin:0 0 6px;font-size:20px;">About ${BRAND.legalName}</h2>
          <p style="margin:0;color:var(--muted);max-width:740px;">Based on Ring Road, Surat, we supply display hardware, promotional gazebos, roll-up standees, LED frames, and eco-solvent printing consumables with complete GST billing.</p>
        </div>
        <button class="btn-outline" style="white-space:nowrap;">Read Our Story →</button>
      </div>
    </section>

    <section class="container" style="padding-top:36px;">
      <div style="background:#1D4ED8;color:#fff;border-radius:14px;padding:32px 36px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <h2 style="margin:0;font-size:24px;color:#fff;">Need custom sizes or bulk rates?</h2>
          <p style="margin:6px 0 0;color:#DBEAFE;">Request a GST-inclusive quotation from our Surat sales desk.</p>
        </div>
        <button class="btn-orange" style="height:46px;padding:0 24px;">Get Quote</button>
      </div>
    </section>
    ${footerHtml()}
  `;

  const productsBody = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:36px;">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;border-bottom:1px solid var(--border);padding-bottom:20px;margin-bottom:24px;">
        <div>
          <h1 style="margin:0;font-size:30px;">All Products</h1>
          <p style="margin:4px 0 0;color:var(--muted);">Showing 8 products · All prices include GST</p>
        </div>
        <div style="display:flex;gap:12px;align-items:center;">
          <div class="search-box" style="width:220px;background:#fff;">${searchSvg(14)}<span>Filter by keyword...</span></div>
          <div style="height:38px;border:1px solid #CBD5E1;border-radius:8px;background:#fff;padding:0 12px;display:flex;align-items:center;font-size:13px;">Sort: Featured Order ▾</div>
        </div>
      </div>

      <div class="card" style="padding:14px 18px;margin-bottom:24px;display:flex;flex-wrap:wrap;gap:16px;align-items:center;">
        <span style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--muted);">Filters:</span>
        <div style="height:34px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;font-size:13px;background:#F8FAFC;">Category: All Categories ▾</div>
        <div style="height:34px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;font-size:13px;background:#F8FAFC;">Price: Rs 1,000 – Rs 10,000</div>
        <label style="display:flex;align-items:center;gap:6px;font-size:13px;font-weight:500;">
          <span style="width:16px;height:16px;border-radius:4px;background:#EA580C;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:11px;">✓</span>
          Has published price only
        </label>
        <span style="margin-left:auto;font-size:12px;color:#EA580C;font-weight:600;">Reset filters</span>
      </div>

      <div class="grid-4">${PRODUCTS.map(productCardHtml).join('')}</div>

      <div style="display:flex;justify-content:center;gap:8px;margin-top:36px;">
        <button class="btn-outline" style="height:36px;padding:0 14px;font-size:13px;">← Prev</button>
        <button class="btn-orange" style="height:36px;width:36px;padding:0;font-size:13px;">1</button>
        <button class="btn-outline" style="height:36px;width:36px;padding:0;font-size:13px;">2</button>
        <button class="btn-outline" style="height:36px;padding:0 14px;font-size:13px;">Next →</button>
      </div>
    </div>
    ${footerHtml()}
  `;

  const cat = CATEGORIES[0];
  const catProducts = PRODUCTS.filter((p) => p.categoryId === cat.id);
  const categoryBody = `
    ${headerHtml('Categories')}
    <div class="container" style="padding-top:28px;">
      <div style="font-size:12px;color:var(--muted);margin-bottom:16px;">Home / Categories / <strong style="color:var(--ink);">${cat.name}</strong></div>
      <div class="card" style="padding:28px;display:flex;justify-content:space-between;align-items:center;gap:24px;margin-bottom:28px;">
        <div>
          <span style="font-size:12px;font-weight:700;color:#EA580C;text-transform:uppercase;">${cat.count} Products Available</span>
          <h1 style="margin:4px 0 8px;font-size:28px;">${cat.name}</h1>
          <p style="margin:0;color:var(--muted);max-width:680px;">${cat.description}</p>
        </div>
        <div style="width:180px;height:120px;border-radius:10px;overflow:hidden;flex-shrink:0;">
          ${PRODUCT_SVGS.gazebo('#EA580C', '#0F172A', '#F8FAFC')}
        </div>
      </div>
      <div class="grid-4">${[...catProducts, PRODUCTS[4], PRODUCTS[2]].map(productCardHtml).join('')}</div>
    </div>
    ${footerHtml()}
  `;

  const detailContent = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:28px;">
      <div style="font-size:12px;color:var(--muted);margin-bottom:20px;">Home / ${GAZEBO_DETAIL.category} / <strong style="color:var(--ink);">${GAZEBO_DETAIL.title}</strong></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:36px;align-items:start;">
        <div>
          <div class="card" style="height:400px;padding:24px;background:#fff;">${PRODUCT_SVGS.gazebo('#EA580C', '#0F172A', '#F8FAFC')}</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-top:12px;">
            <div class="card" style="height:80px;border:2px solid #EA580C;">${PRODUCT_SVGS.gazebo('#EA580C', '#0F172A', '#F8FAFC')}</div>
            <div class="card" style="height:80px;">${PRODUCT_SVGS.canopy('#EA580C', '#0F172A', '#F8FAFC')}</div>
            <div class="card" style="height:80px;">${PRODUCT_SVGS.gazebo('#1D4ED8', '#0F172A', '#F8FAFC')}</div>
            <div class="card" style="height:80px;">${PRODUCT_SVGS.umbrella('#EA580C', '#0F172A', '#F8FAFC')}</div>
          </div>
        </div>
        <div class="card" style="padding:28px;">
          <span style="font-size:12px;font-weight:700;color:#1D4ED8;text-transform:uppercase;">${GAZEBO_DETAIL.category}</span>
          <h1 style="margin:6px 0 14px;font-size:28px;line-height:1.2;">${GAZEBO_DETAIL.title}</h1>
          <div style="background:#F8FAFC;border:1px solid var(--border);border-radius:10px;padding:16px;margin-bottom:20px;">
            <div style="display:flex;align-items:baseline;gap:10px;">
              <span style="font-size:30px;font-weight:800;color:#EA580C;">${GAZEBO_DETAIL.price}</span>
              <span style="font-size:13px;font-weight:600;color:var(--muted);">${GAZEBO_DETAIL.gstNote} · per piece</span>
            </div>
          </div>
          <div style="margin-bottom:18px;">
            <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:8px;">Size</div>
            <div style="display:flex;gap:8px;">
              ${GAZEBO_DETAIL.variants.sizes
                .map(
                  (s, idx) =>
                    `<span style="padding:8px 14px;border-radius:8px;font-size:13px;font-weight:600;border:1.5px solid ${
                      idx === 1 ? '#EA580C' : '#CBD5E1'
                    };background:${idx === 1 ? '#FFF7ED' : '#fff'};color:${
                      idx === 1 ? '#EA580C' : '#0F172A'
                    };">${s}</span>`
                )
                .join('')}
            </div>
          </div>
          <div style="margin-bottom:22px;">
            <div style="font-size:12px;font-weight:700;color:var(--muted);text-transform:uppercase;margin-bottom:8px;">Canopy Colour</div>
            <div style="display:flex;gap:8px;">
              ${GAZEBO_DETAIL.variants.colours
                .map(
                  (c, idx) =>
                    `<span style="padding:8px 14px;border-radius:8px;font-size:13px;font-weight:600;border:1.5px solid ${
                      idx === 0 ? '#EA580C' : '#CBD5E1'
                    };background:${idx === 0 ? '#FFF7ED' : '#fff'};color:${
                      idx === 0 ? '#EA580C' : '#0F172A'
                    };">${c}</span>`
                )
                .join('')}
            </div>
          </div>
          <div style="display:flex;gap:12px;margin-bottom:22px;">
            <button class="btn-orange" style="flex:1;height:44px;">Get Quote</button>
            <button class="btn-wa" style="height:44px;padding:0 20px;">${whatsappSvg(17)}<span>WhatsApp</span></button>
          </div>
          <p style="font-size:14px;color:#334155;margin:0 0 20px;">${GAZEBO_DETAIL.description}</p>
          <h3 style="font-size:14px;margin:0 0 10px;">Technical Specifications</h3>
          <table style="width:100%;border-collapse:collapse;font-size:13px;border:1px solid var(--border);">
            ${GAZEBO_DETAIL.specs
              .map(
                ([k, v]) =>
                  `<tr style="border-bottom:1px solid #F1F5F9;"><td style="padding:9px 12px;color:var(--muted);width:42%;background:#F8FAFC;">${k}</td><td style="padding:9px 12px;font-weight:500;">${v}</td></tr>`
              )
              .join('')}
          </table>
        </div>
      </div>

      <h2 style="margin:48px 0 18px;font-size:22px;">Related Products</h2>
      <div class="grid-4">${[PRODUCTS[1], PRODUCTS[4], PRODUCTS[2], PRODUCTS[3]].map(productCardHtml).join('')}</div>
    </div>
    ${footerHtml()}
  `;

  const inquiryModalBody = `
    <div style="position:relative;">
      ${detailContent}
      <div style="position:absolute;inset:0;background:rgba(15,23,42,0.62);display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:120px 24px 24px;">
        <div class="card" style="width:100%;max-width:460px;padding:26px;box-shadow:0 24px 48px rgba(15,23,42,0.25);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid var(--border);padding-bottom:14px;margin-bottom:18px;">
            <div>
              <h2 style="margin:0;font-size:18px;">Request a Quote</h2>
              <p style="margin:4px 0 0;font-size:12px;color:var(--muted);">Product: ${GAZEBO_DETAIL.title} (10x10 ft · Brand Orange)</p>
            </div>
            <span style="font-size:18px;color:var(--muted);">✕</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Your Name *</label><div style="height:38px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;font-size:13px;">Krunal Mehta</div></div>
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Phone / WhatsApp *</label><div style="height:38px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;font-size:13px;">+91 98251 44556</div></div>
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Email (Optional)</label><div style="height:38px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;font-size:13px;color:var(--muted);">events@suratmedia.in</div></div>
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Requirement Details</label><div style="height:76px;border:1px solid #CBD5E1;border-radius:8px;padding:10px 12px;font-size:13px;">Need 10 pieces with 4-colour logo print delivered in Surat.</div></div>
            <button class="btn-orange" style="height:42px;width:100%;">Submit Inquiry</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const aboutContactBody = `
    ${headerHtml('Contact')}
    <div class="container" style="padding-top:36px;">
      <div class="card" style="padding:36px;margin-bottom:32px;">
        <span style="font-size:12px;font-weight:700;color:#EA580C;text-transform:uppercase;">About Us</span>
        <h1 style="margin:6px 0 12px;font-size:32px;">${BRAND.legalName} — Surat</h1>
        <p style="margin:0;color:#334155;max-width:860px;font-size:15px;">Founded in Surat, Gujarat, ${BRAND.legalName} (operating online as ${BRAND.name}) is a dedicated wholesale supplier of exhibition gazebo tents, promotional canopies, aluminium roll-up standees, slim LED frames, outdoor umbrellas, and digital printing consumables. We serve print agencies, retail chains, and event organizers with transparent GST-inclusive pricing.</p>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:28px;">
        <div style="display:flex;flex-direction:column;gap:20px;">
          <div class="card" style="padding:26px;">
            <h2 style="margin:0 0 16px;font-size:20px;">Contact Information</h2>
            <div style="display:flex;flex-direction:column;gap:12px;font-size:14px;">
              <div><strong>Address:</strong> ${BRAND.address}</div>
              <div><strong>Phone / WhatsApp:</strong> ${BRAND.phone}</div>
              <div><strong>Email:</strong> ${BRAND.email}</div>
              <div><strong>Working Hours:</strong> ${BRAND.hours}</div>
              <div><strong>GSTIN:</strong> ${BRAND.gstin}</div>
            </div>
          </div>
          <div class="card" style="height:220px;background:#E2E8F0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:6px;color:#334155;">
            <span style="font-weight:700;font-size:15px;">Ring Road, Surat — Map Location</span>
            <span style="font-size:12px;color:#64748B;">204, Shyamal Trade Centre · 21.1888° N, 72.8311° E</span>
          </div>
        </div>
        <div class="card" style="padding:28px;">
          <h2 style="margin:0 0 16px;font-size:20px;">Send an Inquiry</h2>
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Name *</label><div style="height:40px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;color:var(--muted);">Your full name</div></div>
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Phone (10-digit Indian mobile) *</label><div style="height:40px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;color:var(--muted);">+91 98765 43210</div></div>
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Email</label><div style="height:40px;border:1px solid #CBD5E1;border-radius:8px;padding:0 12px;display:flex;align-items:center;color:var(--muted);">you@company.com</div></div>
            <div><label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Message</label><div style="height:100px;border:1px solid #CBD5E1;border-radius:8px;padding:12px;color:var(--muted);">Product, quantity, and delivery city...</div></div>
            <button class="btn-orange" style="height:42px;width:100%;">Submit Inquiry</button>
          </div>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const mobileBody = `
    <div style="width:390px;background:var(--bg);min-height:100vh;">
      <header class="header">
        <div style="height:60px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;">
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="color:var(--ink);">${menuSvg(22)}</span>
            <span class="wordmark" style="font-size:19px;">${BRAND.name}</span>
          </div>
          <button class="btn-orange" style="height:34px;padding:0 12px;font-size:12px;">Get Quote</button>
        </div>
      </header>
      <div style="padding:16px;">
        <div class="search-box" style="width:100%;margin-bottom:16px;background:#fff;">${searchSvg(15)}<span>Search tents, standees, LED...</span></div>
        <div class="card" style="padding:20px;background:#fff;margin-bottom:22px;">
          <span style="font-size:11px;font-weight:700;color:#EA580C;">SURAT WHOLESALE DISPLAYS</span>
          <h1 style="font-size:24px;line-height:1.2;margin:8px 0 10px;">Promotional Tents &amp; LED Frames</h1>
          <p style="font-size:13px;color:var(--muted);margin:0 0 16px;">GST-inclusive pricing &amp; bulk dispatch across India.</p>
          <div style="height:170px;border-radius:8px;overflow:hidden;margin-bottom:14px;">${PRODUCT_SVGS.gazebo('#EA580C', '#0F172A', '#F8FAFC')}</div>
          <button class="btn-orange" style="width:100%;height:40px;">Browse Products</button>
        </div>

        <h2 style="font-size:18px;margin:0 0 12px;">Categories</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:24px;">
          ${CATEGORIES.slice(0, 4)
            .map(
              (c, i) => `
            <div class="card" style="padding:12px;">
              <div style="height:68px;border-radius:6px;overflow:hidden;margin-bottom:8px;">${PRODUCT_SVGS[['gazebo', 'standee', 'ledFrame', 'umbrella'][i]]('#EA580C', '#0F172A', '#F8FAFC')}</div>
              <div style="font-size:12px;font-weight:600;">${c.name}</div>
              <div style="font-size:11px;color:var(--muted);">${c.count} items</div>
            </div>`
            )
            .join('')}
        </div>

        <h2 style="font-size:18px;margin:0 0 12px;">Featured Products</h2>
        <div style="display:flex;flex-direction:column;gap:14px;padding-bottom:80px;">
          ${featured.slice(0, 3).map(productCardHtml).join('')}
        </div>
      </div>
      <div class="wa-float" style="right:16px;bottom:16px;height:44px;padding:0 16px;">${whatsappSvg(18)}<span>WhatsApp</span></div>
    </div>
  `;

  await renderDesignScreens('01-clean-retail', {
    home: { html: wrapHtml({ title: 'Clean Retail - Home', fontsUrl: FONTS, css: CSS, body: homeBody }) },
    products: { html: wrapHtml({ title: 'Clean Retail - Products', fontsUrl: FONTS, css: CSS, body: productsBody }) },
    category: { html: wrapHtml({ title: 'Clean Retail - Category', fontsUrl: FONTS, css: CSS, body: categoryBody }) },
    'product-detail': { html: wrapHtml({ title: 'Clean Retail - Product Detail', fontsUrl: FONTS, css: CSS, body: detailContent }) },
    'about-contact': { html: wrapHtml({ title: 'Clean Retail - About & Contact', fontsUrl: FONTS, css: CSS, body: aboutContactBody }) },
    'inquiry-modal': { html: wrapHtml({ title: 'Clean Retail - Inquiry Modal', fontsUrl: FONTS, css: CSS, body: inquiryModalBody }) },
    'mobile-home': { width: 390, height: 844, html: wrapHtml({ title: 'Clean Retail - Mobile', fontsUrl: FONTS, css: CSS, body: mobileBody, width: 390 }) },
  });
}
