import { NextRequest, NextResponse } from "next/server";

const PHP = process.env.NEXT_PUBLIC_API_URL ?? "";

export async function GET(req: NextRequest) {
  const sp     = req.nextUrl.searchParams;
  const search = sp.get("search") ?? "";
  const type   = sp.get("type")   ?? "";
  const source = sp.get("source") ?? "";
  const limit  = sp.get("limit")  ?? "200";
  const offset = sp.get("offset") ?? "0";
  const dateFrom = sp.get("date_from") ?? "";
  const dateTo   = sp.get("date_to")   ?? "";
  const exportAll = sp.get("export") === "1" ? "1" : "";
  const qs = new URLSearchParams({ search, type, source, date_from: dateFrom, date_to: dateTo, limit, offset, export: exportAll }).toString();
  const auth   = req.headers.get("authorization") ?? "";
  const res    = await fetch(`${PHP}/admin/wallet-ledger.php?${qs}`, {
    headers: auth ? { Authorization: auth } : {},
  });
  const data = await res.json();
  return NextResponse.json(data, { status: res.status });
}
