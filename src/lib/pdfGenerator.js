// src/lib/pdfGenerator.js
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { SHOP_CONFIG } from './db';

function cleanWarrantyLabel(raw) {
  const w = String(raw || '').trim();
  const low = w.toLowerCase();
  if (!w || low === 'checking warranty' || low === 'standard' || low === 'standard warranty' || low === 'ask the shop') {
    return '';
  }
  return w;
}

async function loadLogoDataUrl() {
  if (typeof window === 'undefined') return null;
  try {
    const res = await fetch('/shop-logo.jpg');
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export async function generateInvoicePDF(inv) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = 210;
  const margin = 12;
  const contentW = pageW - margin * 2; // 186mm safe width

  // === TOP BRAND HEADER BAND ===
  doc.setFillColor(24, 26, 31); // Crisp grayish-black header
  doc.rect(0, 0, pageW, 39, 'F');
  doc.setFillColor(37, 99, 235); // Electric blue accent stripe
  doc.rect(0, 39, pageW, 1.8, 'F');

  // Shop Logo in crisp white rounded frame
  const logoData = await loadLogoDataUrl();
  if (logoData) {
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(margin, 6.5, 26, 26, 3, 3, 'F');
    doc.addImage(logoData, 'JPEG', margin + 1.2, 7.7, 23.6, 23.6);
  }

  const textCenterX = logoData ? 116 : 105;
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17.5);
  doc.text(SHOP_CONFIG.name, textCenterX, 14, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 213, 225);
  doc.text('Original Electronics, Audio Systems & Smart Accessories', textCenterX, 20.5, { align: 'center' });

  doc.setFontSize(8.5);
  doc.setTextColor(226, 232, 240);
  doc.text(SHOP_CONFIG.address, textCenterX, 26.5, { align: 'center' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(125, 211, 252);
  doc.text(`Mob: ${SHOP_CONFIG.phones.join('  |  ')}`, textCenterX, 32.5, { align: 'center' });

  // === TITLE PILL ===
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('TAX INVOICE / CASH MEMO', margin, 49);

  // === TWO-COLUMN BOUNDED METADATA CARD (ZERO RIGHT-EDGE CLIPPING!) ===
  const metaY = 52;
  const metaH = 29;
  doc.setFillColor(244, 247, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.35);
  doc.roundedRect(margin, metaY, contentW, metaH, 2.5, 2.5, 'FD');

  const leftX = margin + 4;
  const rightX = margin + 96;
  const colMaxW = 86;

  // Left Column: Bill No, Customer, Mobile
  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(15, 23, 42);
  doc.text(`Bill No: `, leftX, metaY + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(String(inv.invoiceNo || ''), leftX + 14, metaY + 7, { maxWidth: colMaxW - 14 });

  doc.setFont('helvetica', 'bold');
  doc.text(`Customer: `, leftX, metaY + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(String(inv.customerName || 'Walk-in Customer'), leftX + 17, metaY + 14, { maxWidth: colMaxW - 17 });

  doc.setFont('helvetica', 'bold');
  doc.text(`Mobile: `, leftX, metaY + 21);
  doc.setFont('helvetica', 'normal');
  doc.text(String(inv.customerPhone || 'N/A'), leftX + 13, metaY + 21, { maxWidth: colMaxW - 13 });

  // Vertical subtle divider
  doc.setDrawColor(203, 213, 225);
  doc.line(margin + 92, metaY + 3, margin + 92, metaY + metaH - 3);

  // Right Column: Date, Email, Payment Mode (wrapped strictly inside card!)
  doc.setFont('helvetica', 'bold');
  doc.text(`Date: `, rightX, metaY + 7);
  doc.setFont('helvetica', 'normal');
  doc.text(String(inv.createdAt || ''), rightX + 10, metaY + 7, { maxWidth: colMaxW - 10 });

  doc.setFont('helvetica', 'bold');
  doc.text(`Email: `, rightX, metaY + 14);
  doc.setFont('helvetica', 'normal');
  doc.text(String(inv.customerEmail || 'N/A'), rightX + 11, metaY + 14, { maxWidth: colMaxW - 11 });

  doc.setFont('helvetica', 'bold');
  doc.text(`Payment: `, rightX, metaY + 21);
  doc.setFont('helvetica', 'normal');
  const payLabel = inv.qrUsed ? `${inv.paymentMode} (${inv.qrUsed})` : String(inv.paymentMode || 'CASH');
  const wrappedPay = doc.splitTextToSize(payLabel, colMaxW - 15);
  doc.text(wrappedPay[0] || '', rightX + 15, metaY + 21);
  if (wrappedPay[1]) {
    doc.setFontSize(7.5);
    doc.text(wrappedPay[1], rightX + 15, metaY + 25.5);
    doc.setFontSize(8.5);
  }

  // === ITEMS TABLE ===
  const tableRows = (inv.items || []).map((item, index) => {
    const cleanW = cleanWarrantyLabel(item.warranty);
    const titleCell = cleanW ? `${item.name}\nWarranty: ${cleanW}` : String(item.name || '');
    const qty = Number(item.qty) || 1;
    const rate = Number(item.negotiatedPrice) || 0;
    const mrp = Number(item.displayPrice) || rate;
    return [
      String(index + 1),
      titleCell,
      String(qty),
      `Rs. ${mrp.toLocaleString('en-IN')}`,
      `Rs. ${rate.toLocaleString('en-IN')}`,
      `Rs. ${(qty * rate).toLocaleString('en-IN')}`
    ];
  });

  autoTable(doc, {
    startY: metaY + metaH + 5,
    margin: { left: margin, right: margin },
    tableWidth: contentW,
    head: [['#', 'Item Description', 'Qty', 'MRP / Rate', 'Final Rate', 'Amount']],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: 'helvetica',
      fontSize: 9,
      cellPadding: 3.2,
      textColor: [30, 41, 59],
      lineColor: [203, 213, 225],
      lineWidth: 0.25,
      valign: 'middle'
    },
    headStyles: {
      fillColor: [37, 99, 235],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252]
    },
    columnStyles: {
      0: { cellWidth: 10, halign: 'center' },
      1: { cellWidth: 86 },
      2: { cellWidth: 14, halign: 'center' },
      3: { cellWidth: 24, halign: 'right' },
      4: { cellWidth: 24, halign: 'right' },
      5: { cellWidth: 28, halign: 'right', fontStyle: 'bold' }
    }
  });

  const afterTableY = doc.lastAutoTable.finalY + 8;

  // === LEFT: PAYMENT DETAILS NOTE | RIGHT: BORDERED SUMMARY CARD ===
  const payBoxW = 86;
  const sumBoxW = 86;
  const sumBoxX = pageW - margin - sumBoxW;

  // Left Payment Box
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, afterTableY, payBoxW, 28, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(37, 99, 235);
  doc.text('PAYMENT DETAILS', margin + 4, afterTableY + 6.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  const payInfoLines = [];
  if (inv.qrUsed) payInfoLines.push(`Account / QR: ${inv.qrUsed}`);
  if (inv.upiIdUsed) payInfoLines.push(`UPI / Ref: ${inv.upiIdUsed}`);
  if (inv.paymentBreakdown) {
    const parts = [];
    if (inv.paymentBreakdown.cash > 0) parts.push(`Cash Rs. ${inv.paymentBreakdown.cash}`);
    if (inv.paymentBreakdown.upi > 0) parts.push(`UPI/QR Rs. ${inv.paymentBreakdown.upi}`);
    if (parts.length > 0) payInfoLines.push(`Split: ${parts.join('  +  ')}`);
  }
  const wrappedInfo = doc.splitTextToSize(payInfoLines.join('\n') || `Paid via ${inv.paymentMode || 'CASH'}`, payBoxW - 8);
  doc.text(wrappedInfo, margin + 4, afterTableY + 13);

  // Right Totals Box
  const hasDiscount = Number(inv.extraDiscount) > 0;
  const sumBoxH = hasDiscount ? 42 : 36;
  doc.setFillColor(244, 247, 252);
  doc.setDrawColor(147, 197, 253);
  doc.setLineWidth(0.35);
  doc.roundedRect(sumBoxX, afterTableY, sumBoxW, sumBoxH, 2.5, 2.5, 'FD');

  let sy = afterTableY + 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text('Subtotal:', sumBoxX + 4, sy);
  doc.text(`Rs. ${Number(inv.negotiatedSubtotal || 0).toLocaleString('en-IN')}`, sumBoxX + sumBoxW - 4, sy, { align: 'right' });

  if (hasDiscount) {
    sy += 6;
    doc.setTextColor(22, 163, 74);
    doc.text('Extra Discount:', sumBoxX + 4, sy);
    doc.text(`- Rs. ${Number(inv.extraDiscount).toLocaleString('en-IN')}`, sumBoxX + sumBoxW - 4, sy, { align: 'right' });
  }

  sy += 3;
  doc.setDrawColor(191, 219, 254);
  doc.line(sumBoxX + 4, sy, sumBoxX + sumBoxW - 4, sy);

  sy += 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(29, 78, 216);
  doc.text('FINAL PAYABLE:', sumBoxX + 4, sy);
  doc.text(`Rs. ${Number(inv.finalPayable || 0).toLocaleString('en-IN')}`, sumBoxX + sumBoxW - 4, sy, { align: 'right' });

  sy += 6.5;
  doc.setFontSize(9);
  doc.setTextColor(15, 23, 42);
  doc.text('Paid Now:', sumBoxX + 4, sy);
  doc.text(`Rs. ${Number(inv.paidAmount || 0).toLocaleString('en-IN')}`, sumBoxX + sumBoxW - 4, sy, { align: 'right' });

  sy += 6.5;
  if (Number(inv.udhaarAmount) > 0) {
    doc.setTextColor(220, 38, 38);
    doc.text('BALANCE DUE:', sumBoxX + 4, sy);
    doc.text(`Rs. ${Number(inv.udhaarAmount).toLocaleString('en-IN')}`, sumBoxX + sumBoxW - 4, sy, { align: 'right' });
  } else {
    doc.setTextColor(21, 128, 61);
    doc.text('STATUS:', sumBoxX + 4, sy);
    doc.text('PAID IN FULL', sumBoxX + sumBoxW - 4, sy, { align: 'right' });
  }

  // === FOOTER ===
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, 274, pageW - margin, 274);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(51, 65, 85);
  doc.text('Thank you for shopping at Mujahid Electronic Goods!', 105, 280, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(100, 116, 139);
  doc.text('Computer-generated Cash Memo | Kanhaiya Market, Hazrat Nizamuddin, New Delhi - 110013', 105, 285, { align: 'center' });

  const safeCust = String(inv.customerName || 'Customer').replace(/[^A-Za-z0-9_-]/g, '_');
  doc.save(`${inv.invoiceNo}_${safeCust}.pdf`);
}
