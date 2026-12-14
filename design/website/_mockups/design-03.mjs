import { BRAND, CATEGORIES, GAZEBO_DETAIL, PRODUCTS, PRODUCT_SVGS } from './shared-data.mjs';
import { menuSvg, renderDesignScreens, searchSvg, whatsappSvg, wrapHtml } from './render-common.mjs';

const FONTS =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap';

const CSS = `
  :root {
    --bg: #F1F5F9;
    --surface: #FFFFFF;
    --border: #CBD5E1;
    --ink: #0F172A;
    --muted: #475569;
    --orange: #EA580C;
    --blue: #0369A1;
  }
  body { background: var(--bg); color: var(--ink); font-family: 'IBM Plex Sans', sans-serif; font-size: 13px; line-height: 1.45; }
  .mono { font-family: 'IBM Plex Mono', monospace; }
  .container { max-width: 1280px; margin: 0 auto; padding: 0 28px; }
  .wordmark { color: var(--orange); font-size: 21px; font-weight: 700; letter-spacing: -0.02em; }
  .util-bar { background: #0F172A; color: #CBD5E1; font-size: 11.5px; }
  .header { background: #FFFFFF; border-bottom: 2px solid var(--orange); }
  .card { background: #FFFFFF; border: 1px solid var(--border); border-radius: 6px; }
  .btn-orange { height: 36px; padding: 0 16px; border-radius: 5px; background: var(--orange); color: #fff; font-weight: 600; font-size: 12.5px; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .btn-blue { height: 36px; padding: 0 16px; border-radius: 5px; background: var(--blue); color: #fff; font-weight: 600; font-size: 12.5px; border: none; display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .btn-outline { height: 36px; padding: 0 14px; border-radius: 5px; background: #fff; color: var(--ink); font-weight: 600; font-size: 12.5px; border: 1px solid var(--border); display: inline-flex; align-items: center; justify-content: center; gap: 6px; }
  .footer { background: #0F172A; color: #94A3B8; margin-top: 52px; }
  .wa-float { position: absolute; right: 20px; bottom: 20px; z-index: 30; background: #16A34A; color: #fff; height: 42px; padding: 0 16px; border-radius: 6px; display: inline-flex; align-items: center; gap: 7px; font-weight: 600; font-size: 12.5px; box-shadow: 0 6px 16px rgba(0,0,0,0.2); }
`;

function headerHtml(active = 'Home') {
  return `
  <div class="util-bar">
    <div class="container" style="height:32px;display:flex;align-items:center;justify-content:space-between;">
      <span>${BRAND.legalName} · GSTIN: <span class="mono">${BRAND.gstin}</span></span>
      <span>Sales Desk: ${BRAND.phone} · ${BRAND.email} · ${BRAND.hours}</span>
    </div>
  </div>
  <header class="header">
    <div class="container" style="height:64px;display:flex;align-items:center;justify-content:space-between;gap:20px;">
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="wordmark">${BRAND.name}</span>
        <span style="background:#FFF7ED;color:#EA580C;border:1px solid #FDBA74;font-size:10px;font-weight:700;padding:2px 6px;border-radius:4px;">B2B</span>
      </div>
      <div style="flex:1;max-width:440px;height:36px;border:1px solid var(--border);border-radius:5px;background:#F8FAFC;display:flex;align-items:center;gap:8px;padding:0 12px;color:var(--muted);">
        ${searchSvg(15)}<span>Search by product name or SKU (e.g. SS-GZ-1010)...</span>
      </div>
      <nav style="display:flex;gap:18px;font-weight:600;font-size:13px;">
        ${['Home', 'Products', 'Categories', 'About', 'Contact'].map((n) => `<span style="color:${n === active ? '#EA580C' : '#334155'};">${n}</span>`).join('')}
      </nav>
      <button class="btn-orange">Bulk Quote</button>
    </div>
    <div style="background:#F8FAFC;border-top:1px solid #E2E8F0;">
      <div class="container" style="height:36px;display:flex;align-items:center;gap:22px;font-size:12px;font-weight:600;color:#334155;">
        ${CATEGORIES.map((c) => `<span>${c.name} <span style="color:#64748B;font-weight:400;">(${c.count})</span></span>`).join('')}
      </div>
    </div>
  </header>`;
}

function footerHtml() {
  return `
  <footer class="footer">
    <div class="container" style="padding:40px 28px;display:grid;grid-template-columns:1.4fr 1fr 1.2fr;gap:32px;font-size:12.5px;">
      <div>
        <span class="wordmark">${BRAND.name}</span>
        <p style="margin-top:8px;">${BRAND.legalName} — Wholesale B2B Display &amp; Advertising Supply.</p>
        <p class="mono" style="font-size:11.5px;">GSTIN: ${BRAND.gstin}</p>
      </div>
      <div>
        <div style="color:#fff;font-weight:700;margin-bottom:8px;">Catalog Links</div>
        <div style="display:flex;flex-direction:column;gap:5px;"><span>Home</span><span>Products</span><span>Categories</span><span>About &amp; Contact</span></div>
      </div>
      <div>
        <div style="color:#fff;font-weight:700;margin-bottom:8px;">Surat Dispatch Office</div>
        <div>${BRAND.address}</div>
        <div>${BRAND.phone} · ${BRAND.email}</div>
        <div>${BRAND.hours}</div>
      </div>
    </div>
  </footer>
  <div class="wa-float">${whatsappSvg(16)}<span>WhatsApp Sales</span></div>`;
}

function compactCardHtml(p) {
  return `
  <div class="card" style="padding:14px;display:flex;flex-direction:column;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <span class="mono" style="font-size:10.5px;color:var(--muted);background:#F1F5F9;padding:2px 6px;border-radius:3px;">${p.sku}</span>
      <span style="font-size:10.5px;font-weight:600;color:var(--blue);">${p.category}</span>
    </div>
    <div style="height:140px;border:1px solid #E2E8F0;border-radius:4px;overflow:hidden;margin-bottom:10px;">
      ${PRODUCT_SVGS[p.svgKey]('#EA580C', '#0F172A', '#F8FAFC')}
    </div>
    <h3 style="margin:0 0 4px;font-size:14px;font-weight:700;">${p.name}</h3>
    <p style="margin:0 0 12px;font-size:11.5px;color:var(--muted);">${p.shortSpec}</p>
    <div style="margin-top:auto;border-top:1px solid #F1F5F9;padding-top:10px;display:flex;justify-content:space-between;align-items:center;">
      <div>
        ${p.hasPrice ? `<div class="mono" style="font-size:15px;font-weight:700;">${p.priceText}</div><div style="font-size:10px;color:var(--muted);">Incl. GST</div>` : `<div style="font-size:12px;font-weight:700;color:#EA580C;">Price on request</div>`}
      </div>
      <button class="btn-orange" style="height:30px;padding:0 12px;font-size:11.5px;">${p.hasPrice ? 'Select' : 'Get Quote'}</button>
    </div>
  </div>`;
}

export async function buildDesign03() {
  const featured = PRODUCTS.filter((p) => p.featured);

  const homeBody = `
    ${headerHtml('Home')}
    <div class="container" style="padding-top:24px;">
      <div class="card" style="padding:28px;display:grid;grid-template-columns:1.3fr 0.7fr;gap:28px;align-items:center;background:#FFFFFF;">
        <div>
          <span style="font-size:11px;font-weight:700;color:#0369A1;text-transform:uppercase;letter-spacing:0.06em;">Dealer &amp; Agency Trade Portal</span>
          <h1 style="margin:6px 0 10px;font-size:32px;">Bulk Advertising &amp; Display Hardware</h1>
          <p style="margin:0 0 18px;color:var(--muted);max-width:560px;">Direct factory supply from Surat with transparent GST-inclusive rates, HSN-ready tax invoices, and custom print branding.</p>
          <div style="display:flex;gap:10px;">
            <button class="btn-orange">Browse Full Catalog</button>
            <button class="btn-blue">Request Bulk Rate Sheet</button>
          </div>
        </div>
        <div style="background:#F8FAFC;border:1px solid var(--border);border-radius:6px;padding:14px;">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:8px;">Quick Specs Summary</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:12px;">
            <div class="card" style="padding:10px;"><strong class="mono" style="font-size:16px;color:#EA580C;">86</strong><div>Active SKUs</div></div>
            <div class="card" style="padding:10px;"><strong class="mono" style="font-size:16px;color:#0369A1;">18%</strong><div>GST Inclusive</div></div>
            <div class="card" style="padding:10px;"><strong>Surat</strong><div>Ring Road Dispatch</div></div>
            <div class="card" style="padding:10px;"><strong>Pan-India</strong><div>Transport Ready</div></div>
          </div>
        </div>
      </div>

      <h2 style="margin:28px 0 12px;font-size:18px;">Product Categories</h2>
      <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:12px;">
        ${CATEGORIES.map(
          (c, i) => `
          <div class="card" style="padding:14px;display:flex;align-items:center;gap:10px;">
            <div style="width:46px;height:46px;border:1px solid #E2E8F0;border-radius:4px;overflow:hidden;flex-shrink:0;">
              ${PRODUCT_SVGS[['gazebo', 'standee', 'ledFrame', 'umbrella', 'ink'][i]]('#EA580C', '#0F172A', '#F8FAFC')}
            </div>
            <div>
              <div style="font-weight:700;font-size:12.5px;">${c.name}</div>
              <div class="mono" style="font-size:11px;color:var(--muted);">${c.count} items</div>
            </div>
          </div>`
        ).join('')}
      </div>

      <h2 style="margin:28px 0 12px;font-size:18px;">Featured Trade Products</h2>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;">
        ${featured.map(compactCardHtml).join('')}
      </div>

      <div class="card" style="margin-top:28px;padding:18px 24px;display:grid;grid-template-columns:repeat(3,1fr);gap:20px;">
        <div><strong>Quality Printing</strong><div style="font-size:12px;color:var(--muted);">Consistent sublimation &amp; UV print batches</div></div>
        <div><strong>Bulk Orders</strong><div style="font-size:12px;color:var(--muted);">Carton and pallet quantities stocked</div></div>
        <div><strong>Quick Delivery</strong><div style="font-size:12px;color:var(--muted);">Same/next-day Surat transport booking</div></div>
      </div>

      <div class="card" style="margin-top:20px;padding:22px 24px;display:flex;justify-content:space-between;align-items:center;border-left:4px solid var(--orange);">
        <div>
          <h3 style="margin:0 0 4px;font-size:16px;">${BRAND.legalName} · Surat Trade Supply</h3>
          <p style="margin:0;font-size:12.5px;color:var(--muted);">Need custom printing dimensions or dealer volume pricing? Request an instant GST proforma quote.</p>
        </div>
        <button class="btn-orange">Get Quote</button>
      </div>
    </div>
    ${footerHtml()}
  `;

  const productsBody = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:24px;display:grid;grid-template-columns:250px 1fr;gap:20px;align-items:start;">
      <aside class="card" style="padding:16px;">
        <h3 style="margin:0 0 12px;font-size:14px;border-bottom:1px solid #E2E8F0;padding-bottom:8px;">Filter Catalog</h3>
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:6px;">Category</div>
        <div style="display:flex;flex-direction:column;gap:6px;margin-bottom:16px;font-size:12.5px;">
          <label><strong style="color:#EA580C;">● All Categories (86)</strong></label>
          ${CATEGORIES.map((c) => `<span>○ ${c.name} (${c.count})</span>`).join('')}
        </div>
        <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--muted);margin-bottom:6px;">Price Range (Incl. GST)</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:14px;">
          <div style="height:32px;border:1px solid var(--border);border-radius:4px;padding:0 8px;display:flex;align-items:center;">Rs 500</div>
          <div style="height:32px;border:1px solid var(--border);border-radius:4px;padding:0 8px;display:flex;align-items:center;">Rs 10,000</div>
        </div>
        <div style="margin-bottom:14px;font-size:12.5px;">☑ Show priced SKUs only</div>
        <button class="btn-blue" style="width:100%;height:34px;">Apply Filters</button>
      </aside>
      <div>
        <div class="card" style="padding:12px 16px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
          <strong>8 Products Found</strong>
          <span style="font-size:12px;border:1px solid var(--border);padding:5px 10px;border-radius:4px;">Sort: SKU / Price Low–High ▾</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:14px;">
          ${PRODUCTS.slice(0, 6).map(compactCardHtml).join('')}
        </div>
        <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:20px;">
          <button class="btn-outline" style="height:32px;">Prev</button>
          <button class="btn-orange" style="height:32px;">1</button>
          <button class="btn-outline" style="height:32px;">2</button>
          <button class="btn-outline" style="height:32px;">Next</button>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const cat = CATEGORIES[0];
  const categoryBody = `
    ${headerHtml('Categories')}
    <div class="container" style="padding-top:24px;">
      <div class="card" style="padding:20px;margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;">
        <div>
          <span class="mono" style="font-size:11px;color:#0369A1;">CATEGORY · ${cat.count} SKUS</span>
          <h1 style="margin:4px 0 6px;font-size:24px;">${cat.name}</h1>
          <p style="margin:0;color:var(--muted);max-width:740px;">${cat.description}</p>
        </div>
        <button class="btn-orange">Request Category Quote</button>
      </div>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;">
        ${[PRODUCTS[0], PRODUCTS[1], PRODUCTS[4], PRODUCTS[2]].map(compactCardHtml).join('')}
      </div>
    </div>
    ${footerHtml()}
  `;

  const detailContent = `
    ${headerHtml('Products')}
    <div class="container" style="padding-top:22px;">
      <div style="font-size:11.5px;color:var(--muted);margin-bottom:14px;">Home / ${GAZEBO_DETAIL.category} / <strong>${GAZEBO_DETAIL.title}</strong></div>
      <div class="card" style="padding:24px;display:grid;grid-template-columns:0.9fr 1.1fr;gap:28px;">
        <div>
          <div style="height:320px;border:1px solid var(--border);border-radius:6px;overflow:hidden;">${PRODUCT_SVGS.gazebo('#EA580C', '#0F172A', '#F8FAFC')}</div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;">
            <div style="height:64px;border:2px solid var(--orange);border-radius:4px;">${PRODUCT_SVGS.gazebo('#EA580C', '#0F172A', '#F8FAFC')}</div>
            <div style="height:64px;border:1px solid var(--border);border-radius:4px;">${PRODUCT_SVGS.canopy('#EA580C', '#0F172A', '#F8FAFC')}</div>
            <div style="height:64px;border:1px solid var(--border);border-radius:4px;">${PRODUCT_SVGS.gazebo('#0369A1', '#0F172A', '#F8FAFC')}</div>
            <div style="height:64px;border:1px solid var(--border);border-radius:4px;">${PRODUCT_SVGS.umbrella('#EA580C', '#0F172A', '#F8FAFC')}</div>
          </div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="mono" style="font-size:11px;background:#F1F5F9;padding:3px 8px;border-radius:4px;">SKU: ${GAZEBO_DETAIL.sku}</span>
            <span style="font-size:11px;font-weight:700;color:#16A34A;">● IN STOCK SURAT</span>
          </div>
          <h1 style="margin:8px 0 12px;font-size:24px;">${GAZEBO_DETAIL.title}</h1>
          <div style="background:#F8FAFC;border:1px solid var(--border);border-radius:6px;padding:12px 14px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;">
            <div><span class="mono" style="font-size:24px;font-weight:700;color:#EA580C;">${GAZEBO_DETAIL.price}</span> <span style="font-size:12px;color:var(--muted);">${GAZEBO_DETAIL.gstNote}</span></div>
            <div style="display:flex;gap:8px;"><button class="btn-orange">Get Quote</button><button class="btn-blue" style="background:#16A34A;">${whatsappSvg(15)} WhatsApp</button></div>
          </div>

          <h3 style="margin:0 0 8px;font-size:12.5px;text-transform:uppercase;">Variant &amp; Price Matrix</h3>
          <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid var(--border);margin-bottom:16px;">
            <tr style="background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;"><th style="padding:7px 10px;">Size</th><th style="padding:7px 10px;">Colour Options</th><th style="padding:7px 10px;">SKU</th><th style="padding:7px 10px;text-align:right;">Rate (Incl. GST)</th></tr>
            <tr style="border-bottom:1px solid #E2E8F0;"><td style="padding:7px 10px;">6x6 ft</td><td style="padding:7px 10px;">Orange / Blue / White</td><td class="mono" style="padding:7px 10px;">SS-GZ-0606</td><td class="mono" style="padding:7px 10px;text-align:right;">Rs 5,200</td></tr>
            <tr style="border-bottom:1px solid #E2E8F0;background:#FFF7ED;"><td style="padding:7px 10px;font-weight:700;">10x10 ft</td><td style="padding:7px 10px;">Orange / Blue / White</td><td class="mono" style="padding:7px 10px;">SS-GZ-1010</td><td class="mono" style="padding:7px 10px;text-align:right;font-weight:700;color:#EA580C;">Rs 7,500</td></tr>
            <tr><td style="padding:7px 10px;">12x12 ft</td><td style="padding:7px 10px;">Custom Print</td><td class="mono" style="padding:7px 10px;">SS-GZ-1212</td><td style="padding:7px 10px;text-align:right;font-weight:600;">Price on request</td></tr>
          </table>

          <div style="display:flex;gap:16px;border-bottom:1px solid var(--border);margin-bottom:12px;font-size:12.5px;font-weight:700;">
            <span style="padding-bottom:8px;border-bottom:2px solid var(--orange);color:#EA580C;">Specifications</span>
            <span style="padding-bottom:8px;color:var(--muted);">Description</span>
            <span style="padding-bottom:8px;color:var(--muted);">Enquiry</span>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:12px;">
            ${GAZEBO_DETAIL.specs.map(([k, v]) => `<tr style="border-bottom:1px solid #F1F5F9;"><td style="padding:6px 0;color:var(--muted);width:42%;">${k}</td><td style="padding:6px 0;font-weight:600;">${v}</td></tr>`).join('')}
          </table>
        </div>
      </div>

      <h2 style="margin:32px 0 12px;font-size:18px;">Related SKUs</h2>
      <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:14px;">${[PRODUCTS[1], PRODUCTS[4], PRODUCTS[2], PRODUCTS[3]].map(compactCardHtml).join('')}</div>
    </div>
    ${footerHtml()}
  `;

  const inquiryModalBody = `
    <div style="position:relative;">
      ${detailContent}
      <div style="position:absolute;inset:0;background:rgba(15,23,42,0.58);display:flex;align-items:flex-start;justify-content:center;z-index:50;padding:120px 24px;">
        <div class="card" style="width:100%;max-width:460px;padding:24px;box-shadow:0 20px 40px rgba(0,0,0,0.25);">
          <div style="display:flex;justify-content:space-between;border-bottom:1px solid var(--border);padding-bottom:10px;margin-bottom:14px;">
            <div><h2 style="margin:0;font-size:16px;">B2B Bulk Quote Request</h2><div class="mono" style="font-size:11px;color:var(--muted);">SKU: ${GAZEBO_DETAIL.sku}</div></div>
            <span>✕</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div style="height:36px;border:1px solid var(--border);border-radius:4px;padding:0 10px;display:flex;align-items:center;">Krunal Mehta</div>
            <div style="height:36px;border:1px solid var(--border);border-radius:4px;padding:0 10px;display:flex;align-items:center;">+91 98251 44556</div>
            <div style="height:36px;border:1px solid var(--border);border-radius:4px;padding:0 10px;display:flex;align-items:center;">events@suratmedia.in</div>
            <div style="height:68px;border:1px solid var(--border);border-radius:4px;padding:8px 10px;">10 units 10x10 ft Gazebo · GST invoice needed.</div>
            <button class="btn-orange" style="width:100%;">Submit Quote Request</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const aboutContactBody = `
    ${headerHtml('Contact')}
    <div class="container" style="padding-top:24px;display:grid;grid-template-columns:1fr 1fr;gap:20px;">
      <div class="card" style="padding:24px;">
        <h1 style="margin:0 0 10px;font-size:24px;">About ${BRAND.legalName}</h1>
        <p style="color:var(--muted);margin:0 0 16px;">Wholesale B2B supplier of advertising tents, standees, LED signage frames, and wide-format consumables in Surat, Gujarat.</p>
        <div style="font-size:12.5px;display:flex;flex-direction:column;gap:6px;">
          <div><strong>Address:</strong> ${BRAND.address}</div>
          <div><strong>Phone:</strong> ${BRAND.phone} · <strong>Email:</strong> ${BRAND.email}</div>
          <div><strong>Working Hours:</strong> ${BRAND.hours}</div>
          <div class="mono"><strong>GSTIN:</strong> ${BRAND.gstin}</div>
        </div>
        <div style="margin-top:16px;height:160px;background:#E2E8F0;border-radius:4px;display:flex;align-items:center;justify-content:center;font-weight:600;">Ring Road, Surat Map Embed</div>
      </div>
      <div class="card" style="padding:24px;">
        <h2 style="margin:0 0 14px;font-size:18px;">Trade Inquiry Form</h2>
        <div style="display:flex;flex-direction:column;gap:10px;">
          <div style="height:36px;border:1px solid var(--border);border-radius:4px;padding:0 10px;display:flex;align-items:center;color:var(--muted);">Company / Contact Name *</div>
          <div style="height:36px;border:1px solid var(--border);border-radius:4px;padding:0 10px;display:flex;align-items:center;color:var(--muted);">Mobile Number *</div>
          <div style="height:36px;border:1px solid var(--border);border-radius:4px;padding:0 10px;display:flex;align-items:center;color:var(--muted);">Email</div>
          <div style="height:90px;border:1px solid var(--border);border-radius:4px;padding:10px;color:var(--muted);">Required SKUs &amp; quantities...</div>
          <button class="btn-orange" style="width:100%;">Submit Trade Inquiry</button>
        </div>
      </div>
    </div>
    ${footerHtml()}
  `;

  const mobileBody = `
    <div style="width:390px;background:var(--bg);">
      <div class="util-bar" style="padding:6px 12px;font-size:10.5px;display:flex;justify-content:space-between;"><span>${BRAND.phone}</span><span>GSTIN: ${BRAND.gstin}</span></div>
      <header class="header" style="padding:10px 14px;display:flex;align-items:center;justify-content:space-between;">
        <div style="display:flex;align-items:center;gap:8px;"><span>${menuSvg(20)}</span><span class="wordmark" style="font-size:18px;">${BRAND.name}</span></div>
        <button class="btn-orange" style="height:30px;padding:0 10px;font-size:11px;">Bulk Quote</button>
      </header>
      <div style="padding:14px;">
        <div class="card" style="padding:14px;margin-bottom:14px;">
          <span style="font-size:10px;font-weight:700;color:#0369A1;">B2B TRADE PORTAL</span>
          <h1 style="margin:4px 0 8px;font-size:20px;">Wholesale Advertising &amp; Display Hardware</h1>
          <div style="height:34px;border:1px solid var(--border);border-radius:4px;padding:0 10px;display:flex;align-items:center;gap:6px;color:var(--muted);margin-bottom:10px;">${searchSvg(14)}<span>Search SKU or product...</span></div>
          <button class="btn-orange" style="width:100%;">Browse Catalog</button>
        </div>
        <h2 style="font-size:15px;margin:0 0 8px;">Categories</h2>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:16px;">
          ${CATEGORIES.slice(0, 4).map((c) => `<div class="card" style="padding:10px;"><div style="font-weight:700;font-size:12px;">${c.name}</div><div class="mono" style="font-size:10.5px;color:var(--muted);">${c.count} SKUs</div></div>`).join('')}
        </div>
        <h2 style="font-size:15px;margin:0 0 8px;">Featured SKUs</h2>
        <div style="display:flex;flex-direction:column;gap:10px;padding-bottom:74px;">
          ${featured.slice(0, 3).map(compactCardHtml).join('')}
        </div>
      </div>
      <div class="wa-float" style="right:14px;bottom:14px;">${whatsappSvg(15)}<span>WhatsApp</span></div>
    </div>
  `;

  await renderDesignScreens('03-b2b-catalog', {
    home: { html: wrapHtml({ title: 'B2B Catalog - Home', fontsUrl: FONTS, css: CSS, body: homeBody }) },
    products: { html: wrapHtml({ title: 'B2B Catalog - Products', fontsUrl: FONTS, css: CSS, body: productsBody }) },
    category: { html: wrapHtml({ title: 'B2B Catalog - Category', fontsUrl: FONTS, css: CSS, body: categoryBody }) },
    'product-detail': { html: wrapHtml({ title: 'B2B Catalog - Product Detail', fontsUrl: FONTS, css: CSS, body: detailContent }) },
    'about-contact': { html: wrapHtml({ title: 'B2B Catalog - About & Contact', fontsUrl: FONTS, css: CSS, body: aboutContactBody }) },
    'inquiry-modal': { html: wrapHtml({ title: 'B2B Catalog - Inquiry Modal', fontsUrl: FONTS, css: CSS, body: inquiryModalBody }) },
    'mobile-home': { width: 390, height: 844, html: wrapHtml({ title: 'B2B Catalog - Mobile', fontsUrl: FONTS, css: CSS, body: mobileBody, width: 390 }) },
  });
}
