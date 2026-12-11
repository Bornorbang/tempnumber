/** Download a paginated PDF rendered with the browser's fonts, including Unicode text. */
export function downloadReport(title: string, filters: string[], records: string[][], filename: string) {
  const width = 1684, height = 1190, margin = 70, lineHeight = 28;
  const pages: Uint8Array[] = [];
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create the PDF.");
  let y = 0;
  const wrap = (text: string, max: number): string[] => {
    const result: string[] = [];
    let line = "";
    for (const char of text) {
      if (char === "\n" || (line && ctx.measureText(line + char).width > max)) {
        result.push(line); line = char === "\n" ? "" : char;
      } else line += char;
    }
    result.push(line);
    return result;
  };
  const savePage = () => {
    const bytes = atob(canvas.toDataURL("image/jpeg", 0.92).split(",")[1]);
    pages.push(Uint8Array.from(bytes, (c) => c.charCodeAt(0)));
  };
  const startPage = () => {
    ctx.fillStyle = "white"; ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#111827"; ctx.font = "bold 30px sans-serif";
    ctx.fillText(title, margin, 65);
    ctx.font = "18px sans-serif"; ctx.fillStyle = "#475569";
    ctx.fillText(`Page ${pages.length + 1}`, width - margin - 75, 65);
    y = 105;
  };
  const write = (text: string, bold = false) => {
    ctx.font = `${bold ? "bold " : ""}21px sans-serif`;
    for (const line of wrap(text, width - margin * 2)) {
      if (y + lineHeight > height - margin) { savePage(); startPage(); ctx.font = `${bold ? "bold " : ""}21px sans-serif`; }
      ctx.fillStyle = "#111827"; ctx.fillText(line, margin, y); y += lineHeight;
    }
  };
  startPage();
  write(`Filters: ${filters.join(" | ")}`);
  write(`Matching records: ${records.length}`);
  y += 15;
  if (!records.length) write("No matching records.");
  records.forEach((record, index) => {
    if (y + lineHeight * 3 > height - margin) { savePage(); startPage(); }
    write(`${index + 1}. ${record[0]}`, true);
    record.slice(1).forEach((line) => write(line));
    y += 14;
  });
  savePage();

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const offsets = [0];
  let size = 0;
  const add = (value: string | Uint8Array) => { const bytes = typeof value === "string" ? encoder.encode(value) : value; chunks.push(bytes); size += bytes.length; };
  const object = (id: number, value: string) => { offsets[id] = size; add(`${id} 0 obj\n${value}\nendobj\n`); };
  add("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  pages.forEach((jpeg, i) => {
    const page = 3 + i * 3, image = page + 1, content = page + 2;
    object(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /XObject << /Im0 ${image} 0 R >> >> /Contents ${content} 0 R >>`);
    offsets[image] = size; add(`${image} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.length} >>\nstream\n`); add(jpeg); add("\nendstream\nendobj\n");
    const commands = "q\n842 0 0 595 0 0 cm\n/Im0 Do\nQ\n";
    object(content, `<< /Length ${encoder.encode(commands).length} >>\nstream\n${commands}endstream`);
  });
  const xref = size;
  add(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for (let i = 1; i < offsets.length; i++) add(`${String(offsets[i]).padStart(10, "0")} 00000 n \n`);
  add(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const bytes = new Uint8Array(size); let position = 0;
  for (const chunk of chunks) { bytes.set(chunk, position); position += chunk.length; }
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const link = document.createElement("a"); link.href = url; link.download = filename; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
