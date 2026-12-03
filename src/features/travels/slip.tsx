import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Download, Printer, Share2, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useTravels } from "./store";
import { money, expenseTotals, distance } from "./model";
import { Brand, Empty, PageHeading, StatusBadge } from "./components";
import { Info } from "./duties";
import { dutyPdf } from "./pdf";

export function DutySlip({ id }: { id: string }) {
  const { duties, drivers, vehicles } = useTravels();
  const [busy, setBusy] = useState(false);

  const d = duties.find((row) => row.id === id);
  if (!d)
    return (
      <>
        <PageHeading title="Duty slip unavailable" />
        <Empty description="Open a duty record to preview its slip." />
        <Button asChild>
          <Link to="/duties">Back to duties</Link>
        </Button>
      </>
    );

  const driver = drivers.find((x) => x.id === d.driverId);
  const vehicle = vehicles.find((x) => x.id === d.vehicleId);
  const e = expenseTotals(d);

  const download = async (share = false) => {
    setBusy(true);
    try {
      const pdf = await dutyPdf(d, driver, vehicle);
      const filename = `${d.slipNumber || d.id}.pdf`;
      if (share) {
        const file = new File([pdf.output("blob")], filename, {
          type: "application/pdf",
        });
        if (navigator.canShare?.({ files: [file] }))
          await navigator.share({ files: [file], title: `Vaishnavi Travels ${d.id}` });
        else {
          pdf.save(filename);
          toast.info("File sharing is not supported here. The PDF was downloaded instead.");
        }
      } else {
        pdf.save(filename);
        toast.success("Duty slip PDF downloaded.");
      }
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError"))
        toast.error("The PDF could not be generated. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="slip-actions">
        <PageHeading
          title="Digital Duty Slip"
          description="A complete record of the journey, expenses, and customer approval."
        >
          <Button asChild variant="outline">
            <Link to="/duties/$dutyId" params={{ dutyId: d.id }}>
              <ArrowLeft />
              Back to duty
            </Link>
          </Button>
          <Button variant="outline" onClick={() => window.print()}>
            <Printer />
            Print
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void download(true)}>
            <Share2 />
            Share
          </Button>
          <Button disabled={busy} onClick={() => void download()}>
            <Download />
            {busy ? "Preparing PDF…" : "Download PDF"}
          </Button>
        </PageHeading>
      </div>
      <article className="duty-slip">
        <div className="slip-header">
          <Brand />
          <div>
            <span>{d.slipNumber ? `SLIP ${d.slipNumber}` : "DIGITAL DUTY SLIP"}</span>
            <h2>{d.id}</h2>
            <StatusBadge status={d.status} />
          </div>
        </div>
        <div className="slip-demo">
          DIGITAL DUTY RECORD · {d.signature ? "Customer signed" : "Unsigned preview"} · Expense
          summary only
        </div>
        <section>
          <h3>Customer & passenger</h3>
          <dl className="slip-info">
            <Info label="Company" value={d.company} />
            <Info label="Passenger name" value={d.passenger} />
            <Info label="Passenger mobile" value={d.mobile} />
          </dl>
        </section>
        <section>
          <h3>Driver & vehicle</h3>
          <dl className="slip-info">
            <Info label="Driver" value={driver?.name ?? "Unassigned"} />
            <Info label="Driver mobile" value={driver?.mobile ?? "—"} />
            <Info
              label="Vehicle"
              value={`${vehicle?.name ?? "Unassigned"} · ${vehicle?.registration ?? "—"}`}
            />
          </dl>
        </section>
        <section>
          <h3>Journey details</h3>
          <dl className="slip-info">
            <Info label="Reporting" value={`${d.reportingDate} · ${d.reportingTime}`} />
            <Info label="Start / end date" value={`${d.startDate} / ${d.endDate}`} />
            <Info label="Route" value={d.route} />
            <Info label="Pickup" value={d.pickup} />
            <Info label="Destination" value={d.destination} />
            <Info label="Instructions" value={d.instructions || "None"} />
            <Info
              label="Started at"
              value={d.startedAt ? new Date(d.startedAt).toLocaleString("en-IN") : "Not started"}
            />
            <Info
              label="Stopped at"
              value={d.endedAt ? new Date(d.endedAt).toLocaleString("en-IN") : "Not stopped"}
            />
            <Info
              label="Starting odometer"
              value={d.startKm === null ? "Not available" : `${d.startKm} km`}
            />
            <Info
              label="Ending odometer"
              value={d.endKm === null ? "Not available" : `${d.endKm} km`}
            />
            <Info
              label="Total kilometres"
              value={distance(d) === null ? "Not available" : `${distance(d)} km`}
            />
          </dl>
        </section>
        <section>
          <h3>Fuel & expenses</h3>
          <table className="slip-table">
            <thead>
              <tr>
                <th>Description</th>
                <th>Details</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {d.fuel.map((f) => (
                <tr key={f.id}>
                  <td>Fuel</td>
                  <td>
                    {f.litres} litres · {f.station || "Fuel station"} · {f.date.replace("T", " ")}
                  </td>
                  <td>{money(f.amount)}</td>
                </tr>
              ))}
              {d.expenses.map((x) => (
                <tr key={x.id}>
                  <td>{x.kind}</td>
                  <td>{x.description}</td>
                  <td>{money(x.amount)}</td>
                </tr>
              ))}
              {!d.fuel.length && !d.expenses.length && (
                <tr>
                  <td colSpan={3}>No expenses recorded</td>
                </tr>
              )}
            </tbody>
          </table>
          <div className="slip-totals">
            <div>
              <span>Fuel</span>
              <strong>{money(e.fuel)}</strong>
            </div>
            <div>
              <span>Parking</span>
              <strong>{money(e.parking)}</strong>
            </div>
            <div>
              <span>Toll</span>
              <strong>{money(e.toll)}</strong>
            </div>
            <div>
              <span>Other</span>
              <strong>{money(e.other)}</strong>
            </div>
            <div className="grand-total">
              <span>Total expenses</span>
              <strong>{money(e.total)}</strong>
            </div>
          </div>
          <p className="muted-note">
            Total reflects recorded expenses only. A customer fare is not configured.
          </p>
        </section>
        <section className="slip-signature">
          <div>
            <h3>Customer approval</h3>
            <strong>{d.passenger}</strong>
            <p>
              {d.signedAt
                ? `Signed ${new Date(d.signedAt).toLocaleString("en-IN")}`
                : "Signature not yet provided"}
            </p>
          </div>
          {d.signature ? (
            <img src={d.signature} alt="Customer signature" />
          ) : (
            <span className="unsigned">Unsigned</span>
          )}
        </section>
        <div className="slip-footer">Vaishnavi Travels · Digital Duty Management System</div>
      </article>
    </>
  );
}
