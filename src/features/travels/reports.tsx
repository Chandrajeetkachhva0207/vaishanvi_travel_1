import { useEffect, useState } from "react";
import { Download, Fuel, ReceiptText, CircleCheck, ClipboardList } from "lucide-react";
import { Button } from "@/components/ui/button";
import { api, type ExpenseReportResult } from "./api";
import { money } from "./model";
import { PageHeading, StatCard, Empty } from "./components";

export function Reports() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [report, setReport] = useState<ExpenseReportResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const invalidRange = Boolean(from && to && from > to);

  useEffect(() => {
    if (invalidRange) {
      setReport({
        rows: [],
        summary: { dutyCount: 0, completedCount: 0, fuelTotal: 0, grandTotal: 0 },
      });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    api.reports
      .expenses(from || undefined, to || undefined)
      .then((res) => {
        if (!cancelled) setReport(res);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load expense report.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [from, to, invalidRange]);

  const rows = report?.rows ?? [];
  const summary = report?.summary ?? {
    dutyCount: 0,
    completedCount: 0,
    fuelTotal: 0,
    grandTotal: 0,
  };

  const download = () => {
    const lines = [
      [
        "Duty ID",
        "Company",
        "Driver",
        "Date",
        "Status",
        "Distance km",
        "Fuel INR",
        "Parking INR",
        "Toll INR",
        "Other INR",
        "Total expenses INR",
      ],
      ...rows.map((r) => [
        r.id,
        r.company,
        r.driverName,
        r.startDate,
        r.status,
        r.distanceKm ?? "",
        r.fuel,
        r.parking,
        r.toll,
        r.other,
        r.total,
      ]),
    ];
    const csv = lines
      .map((row) =>
        row
          .map(
            (cell) =>
              `"${String(cell)
                .replace(/^[=+\-@\t\r]/, "'$&")
                .replace(/"/g, '""')}"`,
          )
          .join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "vaishnavi-duty-report.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <PageHeading
        title="Reports"
        description="A clear view of your journeys and recorded operating expenses."
      >
        <Button
          variant="outline"
          onClick={download}
          disabled={!rows.length || invalidRange || loading}
        >
          <Download />
          Export CSV
        </Button>
      </PageHeading>
      <div className="report-filters">
        <label>
          From date
          <input
            aria-label="From date"
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
        </label>
        <label>
          To date
          <input
            aria-label="To date"
            type="date"
            min={from}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </label>
        <Button
          variant="ghost"
          onClick={() => {
            setFrom("");
            setTo("");
          }}
        >
          Clear dates
        </Button>
      </div>
      {invalidRange && (
        <p role="alert" className="form-error">
          End date must be on or after the start date.
        </p>
      )}
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="report-stats">
        <StatCard
          label="Duties in period"
          value={summary.dutyCount}
          icon={<ClipboardList />}
          note="Matching reporting period"
        />
        <StatCard
          label="Completed"
          value={summary.completedCount}
          icon={<CircleCheck />}
          note="Completed journeys"
          tone="green"
        />
        <StatCard
          label="Fuel Expenses"
          value={money(summary.fuelTotal)}
          icon={<Fuel />}
          note="Recorded fuel transactions"
          tone="blue"
        />
        <StatCard
          label="Total Expenses"
          value={money(summary.grandTotal)}
          icon={<ReceiptText />}
          note="Fuel, parking, toll & other"
          tone="amber"
        />
      </div>
      <section className="records-section">
        <div className="section-title">
          <h2>Duty expense report</h2>
          <span className="muted-note">{loading ? "Loading…" : `${rows.length} records`}</span>
        </div>
        {loading ? (
          <div className="loading-state">Calculating expense report…</div>
        ) : rows.length ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Duty ID</th>
                  <th>Customer</th>
                  <th>Distance</th>
                  <th>Fuel</th>
                  <th>Parking</th>
                  <th>Toll</th>
                  <th>Other</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>
                      <strong className="duty-code">{r.id}</strong>
                    </td>
                    <td>{r.company}</td>
                    <td>{r.distanceKm === null ? "—" : `${r.distanceKm} km`}</td>
                    <td>{money(r.fuel)}</td>
                    <td>{money(r.parking)}</td>
                    <td>{money(r.toll)}</td>
                    <td>{money(r.other)}</td>
                    <td>
                      <strong>{money(r.total)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={7}>Total recorded expenses</td>
                  <td>
                    <strong>{money(summary.grandTotal)}</strong>
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        ) : (
          <Empty />
        )}
      </section>
    </>
  );
}
