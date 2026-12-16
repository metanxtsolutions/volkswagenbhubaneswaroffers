import "server-only";
import { BRAND } from "@/lib/brand";
import ExcelJS from "exceljs";
import { NextResponse } from "next/server";

/* Excel and CSV downloads for the admin's lists (leads, calls), with the same look and the same safety. */

export type SheetColumn = { header: string; key: string; width: number };

/** A date and time in India, as the exports show them. */
export const istDateTime = (d: Date) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "short", timeStyle: "short" }).format(d);

/** A yyyy-MM-dd calendar day as the sheets show dates, e.g. 12/12/26. */
export const sheetDay = (day: string | null | undefined) => (day ? `${day.slice(8, 10)}/${day.slice(5, 7)}/${day.slice(2, 4)}` : "");

/** Today's date in India for file names, e.g. 2026-12-10. */
export const istStamp = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export function csvCell(v: unknown) {
  let s = v == null ? "" : String(v);
  // Neutralise spreadsheet formula injection.
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Rows as an .xlsx (frozen, filterable, branded header row) or a UTF-8 .csv Excel opens correctly, as a download. */
export async function sheetResponse({
  columns,
  rows,
  fileName,
  format,
  sheetName,
}: {
  columns: SheetColumn[];
  rows: Record<string, unknown>[];
  fileName: string;
  format: "xlsx" | "csv";
  sheetName: string;
}) {
  if (format === "xlsx") {
    const wb = new ExcelJS.Workbook();
    wb.creator = BRAND.name;
    const ws = wb.addWorksheet(sheetName, { views: [{ state: "frozen", ySplit: 1 }] });
    ws.columns = columns;
    ws.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
    ws.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E50A2" } };
    for (const r of rows) ws.addRow(Object.fromEntries(columns.map((c) => [c.key, r[c.key] ?? ""])));
    ws.autoFilter = { from: "A1", to: { row: 1, column: columns.length } };
    const buf = await wb.xlsx.writeBuffer();
    return new NextResponse(buf as ArrayBuffer, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}.xlsx"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const csv = [columns.map((c) => csvCell(c.header)).join(","), ...rows.map((r) => columns.map((c) => csvCell(r[c.key])).join(","))].join("\r\n");
  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileName}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
