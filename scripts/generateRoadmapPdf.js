import { PDFDocument, rgb, StandardFonts } from 'pdf-lib';
import fs from 'fs';
import path from 'path';

async function generateRoadmapPdf() {
  const doc = await PDFDocument.create();
  const fontRegular = await doc.embedFont(StandardFonts.Helvetica);
  const fontBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const fontOblique = await doc.embedFont(StandardFonts.HelveticaOblique);

  // Palette
  const primaryColor = rgb(0.04, 0.44, 0.89); // Apple Blue
  const darkNavy = rgb(0.08, 0.12, 0.22);
  const charcoal = rgb(0.2, 0.24, 0.3);
  const slate = rgb(0.45, 0.5, 0.6);
  const lightBg = rgb(0.96, 0.97, 0.99);
  const white = rgb(1, 1, 1);
  const emerald = rgb(0.05, 0.6, 0.38);

  const categories = [
    {
      category: '1. REAL-TIME CASH, DENOMINATION & FRAUD PREVENTION',
      features: [
        {
          num: 1,
          title: 'Locker Drop Safe Workflow & Mid-Day Cash Bleeds',
          desc: 'Automatically monitors the cash drawer total and alerts when cash exceeds AED 5,000 to prompt a dual-authorized mid-day drop into the safe locker, reducing open till risk.'
        },
        {
          num: 2,
          title: 'Denomination Anomaly & Discrepancy Detection',
          desc: 'Statistical fraud algorithms flag irregular note-to-coin balances, unusual high-value bill counts (AED 1,000 & 500), and discrepancies between ERP recorded cash sales and physical counts.'
        },
        {
          num: 3,
          title: 'Counterfeit Note Serial Number & Camera Verification',
          desc: 'High-speed OCR bill scanner or mobile camera capture for AED 500 and AED 1,000 banknotes, logging serial numbers into an immutable daily registry for Central Bank compliance.'
        },
        {
          num: 4,
          title: 'Physical Cash Drawer Digital Scale Integration',
          desc: 'Connect USB/Bluetooth precision counting scales that instantly verify coin weights and bill stacks in 15 seconds, eliminating manual counting errors during evening shifts.'
        },
        {
          num: 5,
          title: 'Dual-Custody Closing & Witness Sign-Off',
          desc: 'Mandates two separate employee credentials (e.g. Closing Cashier + Branch Manager) with cryptographic signatures before sealing and finalizing the daily statement.'
        },
        {
          num: 6,
          title: 'Cashier Shortage & Recovery Payroll Ledger',
          desc: 'Automates recurring discrepancy tracking by employee ID, generating authorized payroll recovery deductions or variance dispute workflows compliant with UAE Labour Law.'
        }
      ]
    },
    {
      category: '2. AUTOMOTIVE SPARE PARTS RETAIL & FLEET OPERATIONS',
      features: [
        {
          num: 7,
          title: 'Scrap Core & Exchange Part Deposit Ledger',
          desc: 'Dedicated deposit management for refundable core charges (engines, alternators, gearboxes, steering racks), automatically tracking return deadlines and cash refund payouts.'
        },
        {
          num: 8,
          title: 'Delivery Driver & Van Cash-on-Delivery (COD) Manifest',
          desc: 'Assigns dispatched spare parts invoices to specific delivery vans, generating run-sheets and reconciling driver cash collections against returned parts at end of route.'
        },
        {
          num: 9,
          title: 'Multi-Currency Acceptance (USD, SAR, OMR) with CBUAE Rates',
          desc: 'Built-in real-time Central Bank of the UAE exchange rate converter for GCC international buyers visiting Mussafah & Sharjah wholesale parts markets.'
        },
        {
          num: 10,
          title: 'Workshop & Garage Dynamic Credit Limits',
          desc: 'Live credit exposure checker that warns cashiers before releasing parts to pending account garages who have exceeded credit terms or have outstanding 30-day invoices.'
        },
        {
          num: 11,
          title: 'Live Bi-Directional ERP Sync (Odoo, SAP, Focus, Tally)',
          desc: 'Two-way automated API integration importing net sales, credit receipts, and cash purchase vouchers directly from Maxwin inventory ERP without manual re-typing.'
        },
        {
          num: 12,
          title: 'OEM Part Number Refund Validation',
          desc: 'Scans and matches returned spare part barcodes against original sales invoices to block fraudulent warranty claims and prevent duplicate refund payouts.'
        }
      ]
    },
    {
      category: '3. UAE FTA TAX COMPLIANCE & CORPORATE AUDITING',
      features: [
        {
          num: 13,
          title: 'FTA E-Invoicing Phase 2 Ready (Peppol / PINT UAE)',
          desc: 'Full compatibility with mandatory UAE FTA electronic invoicing, generating cryptographically verified QR codes and compliant XML payloads for B2B transactions.'
        },
        {
          num: 14,
          title: 'Automated 9% UAE Corporate Tax Reserve Estimator',
          desc: 'Calculates daily taxable net profit margins after qualified business expense deductions, maintaining a dedicated tax reserve provisioning report for year-end filing.'
        },
        {
          num: 15,
          title: 'Supplier TRN Live Validation & FTA Compliance',
          desc: 'Instantly queries the UAE Federal Tax Authority portal before recording cash purchases to verify supplier Tax Registration Numbers and ensure input tax recoverability.'
        },
        {
          num: 16,
          title: 'FTA Bad Debt Relief Automation',
          desc: 'Flags unpaid pending customer accounts past 6 months and prepares standard statutory notices and VAT recovery claims in accordance with UAE VAT Executive Regulations.'
        },
        {
          num: 17,
          title: 'One-Click VAT 201 Quarterly Return Generator',
          desc: 'Compiles Box 1 (Standard-Rated Supplies), Box 9 (Recoverable Input Tax), and Box 12 (Reverse Charge) tables, generating an exact replica ready for FTA portal submission.'
        },
        {
          num: 18,
          title: 'AI Petty Cash Receipt Scanner (OCR)',
          desc: 'Cashiers photograph petrol, courier, and stationery receipts; on-device AI automatically extracts amount, VAT breakdown, supplier TRN, and vendor name into the expense ledger.'
        }
      ]
    },
    {
      category: '4. WHATSAPP, EXECUTIVE AUTOMATION & INTELLIGENCE',
      features: [
        {
          num: 19,
          title: 'Automated WhatsApp Executive Daily Digest',
          desc: 'Instantly broadcasts an executive PDF summary with total net sales, bank deposits, and cash drawer balances to Maxwin leadership on WhatsApp upon day close.'
        },
        {
          num: 20,
          title: 'Automated Customer WhatsApp Invoices & Payment Links',
          desc: 'Allows cashiers to send pending customer invoices and secure UAE payment gateway links (Apple Pay, card, bank link) directly to garage owners via WhatsApp with one tap.'
        },
        {
          num: 21,
          title: 'Voice-to-Expense Assistant for Quick Entry',
          desc: 'Allows busy shop-floor cashiers to dictate expenses in Arabic or English (e.g. "Petrol 75 AED Nissan Van") and automatically populates the other expenses table.'
        },
        {
          num: 22,
          title: 'Inter-Branch Stock & Cash Intercompany Settlement',
          desc: 'Tracks spare parts borrowed or transferred between A Branch (M7) and B Branch (M6), maintaining automated inter-company balance ledgers and cash transfers.'
        },
        {
          num: 23,
          title: 'Real-Time Salesman Profit Margin & Commission Tracker',
          desc: 'Calculates commission tiers based on gross profit margin rather than raw sales revenue, promoting high-margin spare parts sales and tracking performance daily.'
        },
        {
          num: 24,
          title: 'Bank Deposit Slip Slip-to-Ledger Matcher',
          desc: 'Requires attaching an image or reference of the physical bank cash deposit slip before closing, verifying that deposited cash matches drawer drops precisely.'
        }
      ]
    },
    {
      category: '5. ENTERPRISE GOVERNANCE, SECURITY & INFRASTRUCTURE',
      features: [
        {
          num: 25,
          title: 'AI Predictive Cash Flow & Inventory Re-stocking',
          desc: 'Machine learning forecasting model projecting weekend cash demands and predicting cash requirements for impending container shipments of auto parts.'
        },
        {
          num: 26,
          title: 'Geofenced & Hardware-Bound Closing Restrictions',
          desc: 'Restricts official day closing and financial unlocking to registered hardware MAC addresses and verified warehouse GPS geofences in Sharjah and Abu Dhabi.'
        },
        {
          num: 27,
          title: 'Immutable SHA-256 Tamper-Evident Audit Chain',
          desc: 'Cryptographically seals every statement revision, discount authorization, and reopened statement with hash-chaining to guarantee total audit integrity for banking partners.'
        },
        {
          num: 28,
          title: 'Consolidated Centralized Treasury Command Center',
          desc: 'Multi-branch live dashboard aggregating total petty cash, cash in lockers, uncleared cheques, and pending customer balances across all UAE branches in real time.'
        },
        {
          num: 29,
          title: 'Offline-First Local Storage Mesh Sync',
          desc: 'Enables 100% operational capability during warehouse internet outages, queuing encrypted mutations locally and auto-resolving conflicts upon reconnection to Firebase.'
        },
        {
          num: 30,
          title: 'One-Click Annual External Auditor Package',
          desc: 'Bundles complete financial year statement archives, monthly reconciliations, card settlement batches, and customer balances into a single indexed ZIP for auditors.'
        }
      ]
    }
  ];

  const pageWidth = 595.28; // A4
  const pageHeight = 841.89;
  const margin = 40;
  const contentWidth = pageWidth - margin * 2;

  // Render each category on its own dedicated page (5 pages total) + cover/summary
  // Page 1: Executive Cover & Strategic Overview
  {
    const page = doc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - 50;

    // Header brand bar
    page.drawRectangle({
      x: 0,
      y: pageHeight - 120,
      width: pageWidth,
      height: 120,
      color: darkNavy
    });

    page.drawText('MAXWIN AUTO SPARE PARTS — ABU DHABI & SHARJAH, UAE', {
      x: margin,
      y: pageHeight - 45,
      size: 10,
      font: fontBold,
      color: primaryColor
    });

    page.drawText('SALES CLOSING PRO — 30 HIGH-VALUE FEATURES', {
      x: margin,
      y: pageHeight - 75,
      size: 20,
      font: fontBold,
      color: white
    });

    page.drawText('Enterprise Strategic Product & Architectural Roadmap (2026-2027)', {
      x: margin,
      y: pageHeight - 95,
      size: 11,
      font: fontRegular,
      color: rgb(0.8, 0.85, 0.95)
    });

    y = pageHeight - 150;

    // Executive summary box
    page.drawRectangle({
      x: margin,
      y: y - 100,
      width: contentWidth,
      height: 100,
      color: lightBg,
      borderColor: rgb(0.85, 0.9, 0.95),
      borderWidth: 1
    });

    page.drawText('EXECUTIVE ARCHITECTURE OVERVIEW', {
      x: margin + 16,
      y: y - 24,
      size: 11,
      font: fontBold,
      color: darkNavy
    });

    const summaryText =
      'Sales Closing Pro has established an Apple Cupertino-grade financial statement\n' +
      'system for Maxwin Auto Spare Parts across Branch A (M7) and Branch B (M6). This\n' +
      'roadmap delivers 30 prioritized, high-ROI capabilities designed specifically for auto\n' +
      'spare parts wholesale and retail in the UAE, spanning cash loss prevention, driver\n' +
      'COD workflows, FTA E-invoicing, WhatsApp automation, and cloud synchronization.';

    const lines = summaryText.split('\n');
    lines.forEach((line, i) => {
      page.drawText(line, {
        x: margin + 16,
        y: y - 44 - i * 14,
        size: 9.5,
        font: fontRegular,
        color: charcoal
      });
    });

    y -= 130;

    // 5 Category Index Cards
    page.drawText('STRATEGIC FUNCTIONAL DOMAINS', {
      x: margin,
      y,
      size: 12,
      font: fontBold,
      color: darkNavy
    });

    y -= 16;

    const catSummaries = [
      { name: 'Domain 1: Real-Time Cash, Denominations & Fraud Prevention', count: 'Features 01 to 06', focus: 'Safe drops, bill OCR, physical weighing, and dual-custody closing' },
      { name: 'Domain 2: Spare Parts Retail & Fleet Operations', count: 'Features 07 to 12', focus: 'Core deposits, van COD manifests, garage credit limits, and OEM returns' },
      { name: 'Domain 3: UAE FTA Tax Compliance & Corporate Auditing', count: 'Features 13 to 18', focus: 'Phase 2 E-Invoicing, 9% Corporate Tax, TRN verification, and VAT 201' },
      { name: 'Domain 4: WhatsApp, Mobile & Executive Intelligence', count: 'Features 19 to 24', focus: 'Executive WhatsApp digest, customer statement bot, and margin commissions' },
      { name: 'Domain 5: Enterprise Governance, Security & Cloud Sync', count: 'Features 25 to 30', focus: 'Predictive cash AI, geofencing, SHA-256 audit log, and multi-branch treasury' }
    ];

    catSummaries.forEach((cat, idx) => {
      const cardY = y - (idx + 1) * 64;
      page.drawRectangle({
        x: margin,
        y: cardY,
        width: contentWidth,
        height: 54,
        color: white,
        borderColor: rgb(0.88, 0.9, 0.94),
        borderWidth: 1
      });

      // Left blue bar
      page.drawRectangle({
        x: margin,
        y: cardY,
        width: 4,
        height: 54,
        color: primaryColor
      });

      page.drawText(cat.name, {
        x: margin + 16,
        y: cardY + 34,
        size: 11,
        font: fontBold,
        color: darkNavy
      });

      page.drawText(cat.count, {
        x: margin + contentWidth - 110,
        y: cardY + 34,
        size: 9.5,
        font: fontBold,
        color: primaryColor
      });

      page.drawText(cat.focus, {
        x: margin + 16,
        y: cardY + 16,
        size: 9,
        font: fontRegular,
        color: slate
      });
    });

    // Footer
    page.drawText('Confidential — Prepared for Maxwin Auto Spare Parts Management • Document Version 2.0.0', {
      x: margin,
      y: 25,
      size: 8,
      font: fontRegular,
      color: slate
    });
  }

  // Generate 5 pages: 1 page per category
  categories.forEach((cat, cIdx) => {
    const page = doc.addPage([pageWidth, pageHeight]);
    let y = pageHeight - 45;

    // Header
    page.drawText('MAXWIN AUTO SPARE PARTS — SALES CLOSING PRO ROADMAP', {
      x: margin,
      y,
      size: 9,
      font: fontBold,
      color: slate
    });

    page.drawText(`PAGE ${cIdx + 2} OF 6`, {
      x: margin + contentWidth - 60,
      y,
      size: 9,
      font: fontBold,
      color: slate
    });

    y -= 14;
    page.drawLine({
      start: { x: margin, y },
      end: { x: margin + contentWidth, y },
      thickness: 1,
      color: rgb(0.88, 0.9, 0.94)
    });

    y -= 30;

    // Category Title Banner
    page.drawRectangle({
      x: margin,
      y: y - 32,
      width: contentWidth,
      height: 40,
      color: darkNavy
    });

    page.drawText(cat.category, {
      x: margin + 16,
      y: y - 18,
      size: 12,
      font: fontBold,
      color: white
    });

    y -= 55;

    // 6 Features per category
    cat.features.forEach((feat) => {
      const boxHeight = 88;
      const boxY = y - boxHeight;

      page.drawRectangle({
        x: margin,
        y: boxY,
        width: contentWidth,
        height: boxHeight,
        color: lightBg,
        borderColor: rgb(0.88, 0.92, 0.96),
        borderWidth: 1
      });

      // Number badge
      page.drawRectangle({
        x: margin + 12,
        y: boxY + boxHeight - 28,
        width: 30,
        height: 20,
        color: primaryColor
      });

      page.drawText(feat.num < 10 ? `0${feat.num}` : `${feat.num}`, {
        x: margin + 19,
        y: boxY + boxHeight - 23,
        size: 9,
        font: fontBold,
        color: white
      });

      // Title
      page.drawText(feat.title, {
        x: margin + 50,
        y: boxY + boxHeight - 22,
        size: 11,
        font: fontBold,
        color: darkNavy
      });

      // Tag
      page.drawText('READY FOR IMPLEMENTATION', {
        x: margin + contentWidth - 145,
        y: boxY + boxHeight - 22,
        size: 8,
        font: fontBold,
        color: emerald
      });

      // Description text wrapping
      const words = feat.desc.split(' ');
      let currentLine = '';
      let lineY = boxY + boxHeight - 44;

      words.forEach(word => {
        const testLine = currentLine ? `${currentLine} ${word}` : word;
        const textWidth = fontRegular.widthOfTextAtSize(testLine, 9.5);
        if (textWidth > contentWidth - 30) {
          page.drawText(currentLine, {
            x: margin + 14,
            y: lineY,
            size: 9.5,
            font: fontRegular,
            color: charcoal
          });
          currentLine = word;
          lineY -= 14;
        } else {
          currentLine = testLine;
        }
      });

      if (currentLine) {
        page.drawText(currentLine, {
          x: margin + 14,
          y: lineY,
          size: 9.5,
          font: fontRegular,
          color: charcoal
        });
      }

      y -= boxHeight + 12;
    });

    // Footer
    page.drawText('Maxwin Auto Spare Parts • Sales Closing Pro • Engineering Architecture Masterplan', {
      x: margin,
      y: 25,
      size: 8,
      font: fontRegular,
      color: slate
    });
  });

  const pdfBytes = await doc.save();
  return pdfBytes;
}

async function main() {
  const bytes = await generateRoadmapPdf();

  // Save to project root
  const rootPath = path.resolve('maxwin_sales_closing_30_features_roadmap.pdf');
  fs.writeFileSync(rootPath, bytes);
  console.log('Saved PDF to:', rootPath);

  // Save to public directory for direct download in browser
  const publicDir = path.resolve('public');
  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }
  const publicPath = path.join(publicDir, 'maxwin_sales_closing_30_features_roadmap.pdf');
  fs.writeFileSync(publicPath, bytes);
  console.log('Saved PDF to public folder:', publicPath);

  // Save to artifacts directory
  const artifactDir = 'C:\\Users\\Sabith\\.gemini\\antigravity\\brain\\e6ba3e82-a8e5-420d-8bd1-360c30bdb5bc';
  if (fs.existsSync(artifactDir)) {
    const artifactPath = path.join(artifactDir, 'maxwin_sales_closing_30_features_roadmap.pdf');
    fs.writeFileSync(artifactPath, bytes);
    console.log('Saved PDF to artifact directory:', artifactPath);
  }
}

main().catch(err => {
  console.error('Failed to generate PDF:', err);
  process.exit(1);
});
