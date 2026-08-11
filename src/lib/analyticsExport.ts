import { useAuthStore } from '../store/useAuthStore';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

/* ─── shared types ─── */
export interface ExportSection {
  title: string;
  subtitle?: string;
  rows: (string | number)[][];
  headers: string[];
  /** Hex accent colour for this section's header row */
  color?: string;
}

export interface ExportPayload {
  reportTitle: string;
  role: 'admin' | 'manager' | 'user';
  generatedAt: string;
  kpis: { label: string; value: string | number }[];
  sections: ExportSection[];
}

/* ─────────────────────── PDF ─────────────────────── */
export function exportPDF(payload: ExportPayload) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();

  /* Header band */
  doc.setFillColor(13, 15, 23);
  doc.rect(0, 0, W, 38, 'F');

  doc.setFontSize(18);
  doc.setTextColor(76, 215, 246);
  doc.setFont('helvetica', 'bold');
  doc.text('Routba', 14, 14);

  doc.setFontSize(10);
  doc.setTextColor(180, 190, 210);
  doc.setFont('helvetica', 'normal');
  doc.text('Technical Observatory — Analytics Report', 14, 21);

  doc.setFontSize(12);
  doc.setTextColor(238, 240, 246);
  doc.setFont('helvetica', 'bold');
  doc.text(payload.reportTitle, 14, 31);

  doc.setFontSize(8);
  doc.setTextColor(123, 130, 153);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${payload.generatedAt}   |   Role: ${payload.role}`, W - 14, 14, { align: 'right' });

  let y = 46;

  /* KPI cards */
  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(123, 130, 153);
  doc.text('KEY PERFORMANCE INDICATORS', 14, y);
  y += 5;

  const colW = (W - 28) / Math.min(payload.kpis.length, 4);
  payload.kpis.slice(0, 4).forEach((kpi, i) => {
    const x = 14 + i * colW;
    doc.setFillColor(28, 32, 48);
    doc.roundedRect(x, y, colW - 3, 16, 2, 2, 'F');
    doc.setFontSize(7);
    doc.setTextColor(123, 130, 153);
    doc.setFont('helvetica', 'normal');
    doc.text(kpi.label.toUpperCase(), x + 4, y + 6);
    doc.setFontSize(13);
    doc.setTextColor(76, 215, 246);
    doc.setFont('helvetica', 'bold');
    doc.text(String(kpi.value), x + 4, y + 14);
  });
  y += 24;

  /* Sections */
  for (const section of payload.sections) {
    if (y > 255) { doc.addPage(); y = 15; }

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(238, 240, 246);
    doc.text(section.title, 14, y);
    if (section.subtitle) {
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(123, 130, 153);
      doc.text(section.subtitle, 14, y + 5);
      y += 4;
    }
    y += 5;

    const accent = section.color ?? '#4cd7f6';
    const r = parseInt(accent.slice(1, 3), 16);
    const g = parseInt(accent.slice(3, 5), 16);
    const b = parseInt(accent.slice(5, 7), 16);

    autoTable(doc, {
      startY: y,
      head: [section.headers],
      body: section.rows.map(r2 => r2.map(String)),
      styles: { fontSize: 8.5, cellPadding: 3, textColor: [238, 240, 246], fillColor: [22, 26, 35] },
      headStyles: { fillColor: [r, g, b], textColor: [10, 14, 22], fontStyle: 'bold', fontSize: 8 },
      alternateRowStyles: { fillColor: [28, 32, 48] },
      margin: { left: 14, right: 14 },
      tableLineColor: [40, 46, 62],
      tableLineWidth: 0.1,
    });

    y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  /* Footer */
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setTextColor(80, 88, 110);
    doc.text(`Routba Analytics  |  Page ${i} of ${pages}`, W / 2, 292, { align: 'center' });
  }

  const callerName = useAuthStore.getState().user?.name || payload.role;
  doc.save(`${callerName.replace(/\s+/g, '_')}-analytics.pdf`);
}

/* ─────────────────────── Excel ─────────────────────── */
export function exportExcel(payload: ExportPayload) {
  const wb = XLSX.utils.book_new();

  /* Summary sheet */
  const summaryData = [
    ['Routba — Analytics Report', '', ''],
    [payload.reportTitle, '', ''],
    [`Generated: ${payload.generatedAt}`, `Role: ${payload.role}`, ''],
    [],
    ['KEY PERFORMANCE INDICATORS', '', ''],
    ['Metric', 'Value', ''],
    ...payload.kpis.map(k => [k.label, k.value, '']),
  ];
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryData);
  summarySheet['!cols'] = [{ wch: 35 }, { wch: 20 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, summarySheet, 'Summary');

  /* One sheet per section */
  for (const section of payload.sections) {
    const data = [
      [section.title, ...(section.subtitle ? [`(${section.subtitle})`] : [])],
      [],
      section.headers,
      ...section.rows.map(r => r.map(String)),
    ];
    const sheet = XLSX.utils.aoa_to_sheet(data);
    sheet['!cols'] = section.headers.map(() => ({ wch: 18 }));
    XLSX.utils.book_append_sheet(wb, sheet, section.title.slice(0, 31));
  }

  const callerName = useAuthStore.getState().user?.name || payload.role;
  XLSX.writeFile(wb, `${callerName.replace(/\s+/g, '_')}-analytics.xlsx`);
}
