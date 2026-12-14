import PDFDocument from 'pdfkit';
import { format } from 'date-fns';
import { BusinessProfile, Invoice, InvoiceItem } from '@prisma/client';
import { amountToWords, formatPaiseToRupees } from './gst';
import { findStateByCode } from './states';

export type InvoiceWithItems = Invoice & {
  items: InvoiceItem[];
  businessProfile?: BusinessProfile | null;
};

interface SellerBankDetails {
  bankName?: string | null;
  bankAccountNo?: string | null;
  bankIfsc?: string | null;
  bankBranch?: string | null;
}

async function fetchImageBuffer(url: string): Promise<Buffer | null> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timeout);
    if (!response.ok) return null;
    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch {
    return null;
  }
}

function formatProfileAddress(profile: BusinessProfile): string {
  return [
    profile.addressLine1,
    profile.addressLine2,
    [profile.city, profile.state, profile.pincode].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ');
}

export async function generateInvoicePdf(invoice: InvoiceWithItems): Promise<Buffer> {
  const liveProfile = invoice.status === 'DRAFT' ? invoice.businessProfile : null;

  const sellerLegalName =
    (liveProfile ? liveProfile.legalName : invoice.sellerLegalName) ||
    invoice.sellerLegalName ||
    'Shyamal Enterprise';
  const sellerTradeName = liveProfile ? liveProfile.tradeName : invoice.sellerTradeName;
  const sellerGstin = (liveProfile ? liveProfile.gstin : invoice.sellerGstin) || null;
  const sellerPan = (liveProfile ? liveProfile.pan : invoice.sellerPan) || null;
  const sellerAddress =
    (liveProfile ? formatProfileAddress(liveProfile) : invoice.sellerAddress) || null;
  const sellerPhone = liveProfile?.phone ?? null;
  const sellerEmail = liveProfile?.email ?? null;
  const sellerUpiId = (liveProfile ? liveProfile.upiId : invoice.sellerUpiId) || null;
  const sellerLogoUrl = (liveProfile ? liveProfile.logoUrl : invoice.sellerLogoUrl) || null;

  const snapshotBank = (invoice.sellerBankDetails as SellerBankDetails | null) ?? {};
  const bankDetailsSource: SellerBankDetails = liveProfile
    ? {
        bankName: liveProfile.bankName,
        bankAccountNo: liveProfile.bankAccountNo,
        bankIfsc: liveProfile.bankIfsc,
        bankBranch: liveProfile.bankBranch,
      }
    : snapshotBank;

  const logoBuffer = sellerLogoUrl ? await fetchImageBuffer(sellerLogoUrl) : null;

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 36 });
    const chunks: Buffer[] = [];

    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const pageWidth = doc.page.width - 72; // 595.28 - 72 = 523.28
    const leftX = 36;
    const rightX = leftX + pageWidth;

    const drawWatermark = () => {
      if (invoice.status === 'DRAFT' || invoice.status === 'CANCELLED') {
        doc.save();
        doc.rotate(-35, { origin: [doc.page.width / 2, doc.page.height / 2] });
        doc.font('Helvetica-Bold').fontSize(72).fillColor('#999999').opacity(0.18);
        doc.text(invoice.status, 0, doc.page.height / 2 - 40, {
          align: 'center',
          width: doc.page.width,
        });
        doc.restore();
        doc.opacity(1).fillColor('#111827');
      }
    };

    drawWatermark();
    doc.on('pageAdded', drawWatermark);

    // Header
    const headerY = 36;
    let textStartX = leftX;

    if (logoBuffer) {
      try {
        doc.image(logoBuffer, leftX, headerY, { fit: [64, 64] });
        textStartX = leftX + 74;
      } catch {
        // Ignore invalid image formats cleanly
      }
    }

    doc.font('Helvetica-Bold').fontSize(15).fillColor('#111827').text(sellerLegalName, textStartX, headerY, {
      width: 280,
    });
    let metaLineY = doc.y + 1;

    if (sellerTradeName && sellerTradeName !== sellerLegalName) {
      doc.font('Helvetica').fontSize(8.5).fillColor('#4b5563').text(sellerTradeName, textStartX, metaLineY, {
        width: 280,
      });
      metaLineY = doc.y + 2;
    }

    doc.font('Helvetica').fontSize(8.5).fillColor('#374151');
    if (sellerAddress) {
      doc.text(sellerAddress, textStartX, metaLineY, { width: 280 });
      metaLineY = doc.y + 2;
    }

    const contactParts = [
      sellerPhone ? `Ph: ${sellerPhone}` : null,
      sellerEmail ? `Email: ${sellerEmail}` : null,
    ].filter(Boolean);
    if (contactParts.length > 0) {
      doc.text(contactParts.join(' | '), textStartX, metaLineY, { width: 280 });
      metaLineY = doc.y + 2;
    }

    const taxIds = [
      sellerGstin ? `GSTIN: ${sellerGstin}` : null,
      sellerPan ? `PAN: ${sellerPan}` : null,
    ].filter(Boolean);
    if (taxIds.length > 0) {
      doc.font('Helvetica-Bold').text(taxIds.join(' | '), textStartX, metaLineY, { width: 280 });
      metaLineY = doc.y + 2;
    }

    // Right side title block
    doc.font('Helvetica-Bold').fontSize(15).fillColor('#111827').text('TAX INVOICE', leftX, headerY, {
      align: 'right',
      width: pageWidth,
    });
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor('#4b5563')
      .text('(All prices are inclusive of GST)', leftX, headerY + 18, {
        align: 'right',
        width: pageWidth,
      });

    const headerBottom = Math.max(metaLineY, headerY + 68) + 8;
    doc.moveTo(leftX, headerBottom).lineTo(rightX, headerBottom).strokeColor('#d1d5db').lineWidth(1).stroke();

    // Bill-to and Invoice Meta
    const infoTop = headerBottom + 10;
    const colMid = leftX + pageWidth * 0.54;

    doc.font('Helvetica-Bold').fontSize(9).fillColor('#111827').text('BILL TO', leftX, infoTop);
    doc
      .font('Helvetica-Bold')
      .fontSize(10)
      .text(invoice.customerName, leftX, infoTop + 13, { width: colMid - leftX - 12 });
    let billY = doc.y + 2;
    doc.font('Helvetica').fontSize(8.5).fillColor('#374151');
    if (invoice.customerAddress) {
      doc.text(invoice.customerAddress, leftX, billY, { width: colMid - leftX - 12 });
      billY = doc.y + 2;
    }
    if (invoice.customerPhone) {
      doc.text(`Phone: ${invoice.customerPhone}`, leftX, billY);
      billY = doc.y + 2;
    }
    if (invoice.customerGstin) {
      doc.text(`GSTIN: ${invoice.customerGstin}`, leftX, billY);
      billY = doc.y + 2;
    }
    if (invoice.customerStateCode) {
      const st = findStateByCode(invoice.customerStateCode);
      doc.text(`State: ${st ? `${st.name} (${st.code})` : invoice.customerStateCode}`, leftX, billY);
      billY = doc.y + 2;
    }

    const posState = findStateByCode(invoice.placeOfSupplyCode);
    const metaRows: Array<[string, string]> = [
      ['Invoice No:', invoice.invoiceNo || 'DRAFT'],
      ['Invoice Date:', format(new Date(invoice.invoiceDate), 'dd MMM yyyy')],
      ['Due Date:', invoice.dueDate ? format(new Date(invoice.dueDate), 'dd MMM yyyy') : '-'],
      [
        'Place of Supply:',
        posState ? `${posState.name} (${posState.code})` : invoice.placeOfSupplyCode,
      ],
      ['Status:', `${invoice.status} (${invoice.paymentStatus})`],
    ];

    let metaY = infoTop;
    for (const [label, value] of metaRows) {
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#374151').text(label, colMid, metaY, { width: 95 });
      doc.font('Helvetica').fontSize(8.5).fillColor('#111827').text(value, colMid + 95, metaY, {
        width: rightX - (colMid + 95),
        align: 'right',
      });
      metaY += 14;
    }

    const tableTop = Math.max(billY, metaY) + 12;

    const cols = [
      { label: '#', width: 22, align: 'left' as const },
      { label: 'Description', width: 158, align: 'left' as const },
      { label: 'HSN', width: 46, align: 'left' as const },
      { label: 'Qty', width: 32, align: 'right' as const },
      { label: 'Unit', width: 32, align: 'left' as const },
      { label: 'Rate (Incl.)', width: 56, align: 'right' as const },
      { label: 'Taxable', width: 58, align: 'right' as const },
      { label: 'GST', width: 58, align: 'right' as const },
      { label: 'Total', width: 61.28, align: 'right' as const },
    ];

    const drawTableHeader = (y: number) => {
      doc.rect(leftX, y, pageWidth, 20).fill('#f3f4f6');
      let cx = leftX + 3;
      doc.font('Helvetica-Bold').fontSize(7.5).fillColor('#111827');
      for (const col of cols) {
        doc.text(col.label, cx, y + 6, { width: col.width - 6, align: col.align });
        cx += col.width;
      }
      return y + 20;
    };

    let rowY = drawTableHeader(tableTop);

    invoice.items.forEach((item, index) => {
      const gstAmt = item.cgst + item.sgst + item.igst;
      const descHeight = doc.font('Helvetica').fontSize(8).heightOfString(item.description, {
        width: cols[1].width - 6,
      });
      const rowHeight = Math.max(22, descHeight + 10);

      if (rowY + rowHeight > doc.page.height - 160) {
        doc.addPage();
        rowY = drawTableHeader(36);
      }

      let cx = leftX + 3;
      doc.font('Helvetica').fontSize(8).fillColor('#111827');
      const cells = [
        String(index + 1),
        item.description,
        item.hsnCode || '-',
        String(item.quantity),
        item.unit,
        formatPaiseToRupees(item.unitPrice),
        formatPaiseToRupees(item.taxableValue),
        `${item.gstRate}% (${formatPaiseToRupees(gstAmt)})`,
        formatPaiseToRupees(item.lineTotal),
      ];

      cols.forEach((col, i) => {
        doc.text(cells[i], cx, rowY + 5, { width: col.width - 6, align: col.align });
        cx += col.width;
      });

      rowY += rowHeight;
      doc.moveTo(leftX, rowY).lineTo(rightX, rowY).strokeColor('#e5e7eb').lineWidth(0.5).stroke();
    });

    if (rowY + 170 > doc.page.height - 36) {
      doc.addPage();
      rowY = 40;
    }

    const summaryTop = rowY + 12;
    const totalsX = leftX + pageWidth * 0.56;
    const totalsW = rightX - totalsX;

    const totalRows: Array<[string, string, boolean?]> = [
      ['Subtotal (Incl. GST):', `Rs. ${formatPaiseToRupees(invoice.subtotal)}`],
    ];
    if (invoice.discount > 0) {
      totalRows.push(['Discount:', `- Rs. ${formatPaiseToRupees(invoice.discount)}`]);
    }
    totalRows.push(['Taxable Value:', `Rs. ${formatPaiseToRupees(invoice.taxableTotal)}`]);
    if (invoice.isInterState) {
      totalRows.push(['IGST:', `Rs. ${formatPaiseToRupees(invoice.igstTotal)}`]);
    } else {
      totalRows.push(['CGST:', `Rs. ${formatPaiseToRupees(invoice.cgstTotal)}`]);
      totalRows.push(['SGST:', `Rs. ${formatPaiseToRupees(invoice.sgstTotal)}`]);
    }
    if (invoice.roundOff !== 0) {
      const sign = invoice.roundOff > 0 ? '+' : '-';
      totalRows.push(['Round Off:', `${sign} Rs. ${formatPaiseToRupees(Math.abs(invoice.roundOff))}`]);
    }
    totalRows.push(['Grand Total:', `Rs. ${formatPaiseToRupees(invoice.grandTotal)}`, true]);
    if (invoice.amountPaid > 0) {
      totalRows.push(['Amount Paid:', `Rs. ${formatPaiseToRupees(invoice.amountPaid)}`]);
      totalRows.push([
        'Balance Due:',
        `Rs. ${formatPaiseToRupees(Math.max(0, invoice.grandTotal - invoice.amountPaid))}`,
        true,
      ]);
    }

    let ty = summaryTop;
    for (const [label, val, bold] of totalRows) {
      doc.font(bold ? 'Helvetica-Bold' : 'Helvetica').fontSize(bold ? 9.5 : 8.5).fillColor('#111827');
      doc.text(label, totalsX, ty, { width: totalsW * 0.55 });
      doc.text(val, totalsX + totalsW * 0.55, ty, { width: totalsW * 0.45, align: 'right' });
      ty += bold ? 16 : 13;
    }

    // Amount in words & Bank details (left side)
    const leftBlockW = totalsX - leftX - 18;
    let ly = summaryTop;
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#111827').text('Amount in Words:', leftX, ly, {
      width: leftBlockW,
    });
    ly = doc.y + 2;
    doc.font('Helvetica').fontSize(8.5).fillColor('#374151').text(amountToWords(invoice.grandTotal), leftX, ly, {
      width: leftBlockW,
    });
    ly = doc.y + 10;

    const bankLines = [
      bankDetailsSource.bankName ? `Bank: ${bankDetailsSource.bankName}` : null,
      bankDetailsSource.bankAccountNo ? `A/c No: ${bankDetailsSource.bankAccountNo}` : null,
      bankDetailsSource.bankIfsc ? `IFSC: ${bankDetailsSource.bankIfsc}` : null,
      bankDetailsSource.bankBranch ? `Branch: ${bankDetailsSource.bankBranch}` : null,
      sellerUpiId ? `UPI ID: ${sellerUpiId}` : null,
    ].filter(Boolean);

    if (bankLines.length > 0) {
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#111827').text('Bank & Payment Details:', leftX, ly);
      ly = doc.y + 2;
      doc.font('Helvetica').fontSize(8).fillColor('#374151').text(bankLines.join('\n'), leftX, ly, {
        width: leftBlockW,
      });
      ly = doc.y + 8;
    }

    const footerTop = Math.max(ly, ty) + 14;
    if (invoice.terms) {
      doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#111827').text('Terms & Conditions:', leftX, footerTop);
      doc.font('Helvetica').fontSize(7.5).fillColor('#4b5563').text(invoice.terms, leftX, doc.y + 2, {
        width: pageWidth * 0.62,
      });
    }

    const sigY = Math.max(footerTop, doc.y - 10);
    doc.font('Helvetica-Bold').fontSize(8.5).fillColor('#111827').text(
      `For ${sellerLegalName}`,
      leftX + pageWidth * 0.65,
      sigY,
      { width: pageWidth * 0.35, align: 'right' }
    );
    doc.font('Helvetica').fontSize(8).fillColor('#4b5563').text(
      'Authorised Signatory',
      leftX + pageWidth * 0.65,
      sigY + 36,
      { width: pageWidth * 0.35, align: 'right' }
    );

    doc.end();
  });
}
