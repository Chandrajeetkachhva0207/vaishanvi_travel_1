import type { Driver, Duty, Vehicle } from "./model";
import { distance, expenseTotals } from "./model";
export async function dutyPdf(d: Duty, driver: Driver | undefined, vehicle: Vehicle | undefined) {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  pdf.setFontSize(22);
  pdf.text("VAISHNAVI TRAVELS", 18, 23);
  pdf.setFontSize(10);
  pdf.text(`DIGITAL DUTY SLIP${d.slipNumber ? ` · ${d.slipNumber}` : ""}`, 18, 32);
  pdf.setLineWidth(0.3);
  pdf.line(18, 37, 192, 37);
  const totals = expenseTotals(d);
  const rows = [
    ["Duty ID", d.id],
    ["Status", d.status],
    ["Company", d.company],
    ["Passenger", `${d.passenger} / ${d.mobile}`],
    ["Driver", `${driver?.name ?? "Unassigned"} / ${driver?.mobile ?? "—"}`],
    ["Vehicle", `${vehicle?.name ?? "Unassigned"} / ${vehicle?.registration ?? "—"}`],
    ["Reporting", `${d.reportingDate} ${d.reportingTime}`],
    ["Dates", `${d.startDate} to ${d.endDate}`],
    ["Pickup", d.pickup],
    ["Destination", d.destination],
    ["Route", d.route],
    ["Instructions", d.instructions || "None"],
    ["Start time", d.startedAt || "Not started"],
    ["End time", d.endedAt || "Not stopped"],
    ["Odometer", `${d.startKm ?? "—"} to ${d.endKm ?? "—"} km`],
    ["Distance", distance(d) === null ? "Not available" : `${distance(d)} km`],
    ...d.fuel.map((f) => [
      "Fuel transaction",
      `${f.litres} litres / INR ${f.amount} / ${f.date} / ${f.station}`,
    ]),
    ...d.expenses.map((e) => [e.kind, `INR ${e.amount} / ${e.description}`]),
    ["Fuel total", `INR ${totals.fuel}`],
    ["Parking total", `INR ${totals.parking}`],
    ["Toll total", `INR ${totals.toll}`],
    ["Other total", `INR ${totals.other}`],
    ["Total expenses (not fare)", `INR ${totals.total}`],
  ];
  let y = 46;
  pdf.setFontSize(10);
  for (const [label, value] of rows) {
    if (!label || value === undefined) continue;
    const lines: string[] = pdf.splitTextToSize(
      String(value).replace(/→/g, " > ").replace(/—/g, "-"),
      112,
    );
    const h = Math.max(10, lines.length * 5 + 4);
    if (y + h > 270) {
      pdf.addPage();
      y = 20;
    }
    pdf.setFont("helvetica", "bold");
    pdf.text(label, 18, y);
    pdf.setFont("helvetica", "normal");
    pdf.text(lines, 78, y);
    y += h;
  }
  if (y + 50 > 275) {
    pdf.addPage();
    y = 20;
  }
  pdf.text(`Customer signature: ${d.passenger}`, 18, y + 5);
  if (d.signature) {
    pdf.addImage(d.signature, "PNG", 18, y + 10, 70, 25);
    pdf.text(`Signed: ${d.signedAt}`, 18, y + 42);
  } else pdf.text("Not signed — unsigned preview", 18, y + 18);
  return pdf;
}
