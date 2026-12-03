import { useState, useEffect, type FormEvent, type ReactNode } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  Save,
  Pencil,
  Trash2,
  Play,
  Square,
  Fuel as FuelIcon,
  Plus,
  FileText,
  Check,
  MapPin,
  CarFront,
  UserRound,
  Download,
  X,
  PenLine,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { api } from "./api";
import { useAuth } from "./auth";
import { useTravels } from "./store";
import {
  distance,
  duration,
  expenseTotals,
  money,
  shortDate,
  validateDuty,
  type Duty,
  type Status,
} from "./model";
import {
  Empty,
  NewDutyButton,
  PageHeading,
  DutyTable,
  SearchField,
  StatusBadge,
  SectionTitle,
} from "./components";
import { Signature } from "./signature";

export function Field({
  label,
  required = false,
  children,
  wide = false,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`field ${wide ? "field-wide" : ""}`}>
      <span>
        {label}
        {required && <b> *</b>}
      </span>
      {children}
    </label>
  );
}

export function Modal({
  title,
  children,
  onClose,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
}) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.key === "Escape") onClose();
        }}
      >
        <div className="modal-title">
          <h2>{title}</h2>
          <Button variant="ghost" size="icon" aria-label="Close dialog" onClick={onClose}>
            <X />
          </Button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function DutyList({ completed = false }: { completed?: boolean }) {
  const { duties, drivers, vehicles } = useTravels();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("all");
  const [date, setDate] = useState("");

  const rows = duties.filter((d) => {
    const driverName = drivers.find((dr) => dr.id === d.driverId)?.name ?? "";
    const reg = vehicles.find((v) => v.id === d.vehicleId)?.registration ?? "";
    return (
      (!completed || d.status === "completed") &&
      (status === "all" || d.status === status) &&
      (!date || d.reportingDate === date) &&
      `${d.id} ${d.company} ${d.passenger} ${d.pickup} ${d.destination} ${driverName} ${reg}`
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });

  return (
    <>
      <PageHeading
        title={completed ? "Completed Duties" : "Manage Duties"}
        description={
          completed
            ? "Your completed journeys and digital duty records."
            : "Organize, assign, and keep every journey on track."
        }
      >
        <NewDutyButton />
      </PageHeading>
      <div className="list-toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search duty, customer, driver, or location…"
        />
        <div className="filter-fields">
          {!completed && (
            <select
              aria-label="Filter status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <option value="all">All statuses</option>
              {(["upcoming", "ongoing", "completed", "cancelled"] as Status[]).map((s) => (
                <option key={s} value={s}>
                  {s[0]?.toUpperCase()}
                  {s.slice(1)}
                </option>
              ))}
            </select>
          )}
          <input
            type="date"
            aria-label="Filter reporting date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
          />
          {(query || status !== "all" || date) && (
            <Button
              variant="ghost"
              onClick={() => {
                setQuery("");
                setStatus("all");
                setDate("");
              }}
            >
              Clear
            </Button>
          )}
        </div>
      </div>
      <section className="records-section">
        <SectionTitle title={`${rows.length} ${completed ? "completed " : ""}duties`} />
        <DutyTable duties={rows} />
      </section>
    </>
  );
}

export function blankDuty(id: string): Duty {
  return {
    id,
    customerId: null,
    company: "",
    passenger: "",
    mobile: "",
    driverId: "",
    vehicleId: "",
    reportingDate: "",
    reportingTime: "",
    startDate: "",
    endDate: "",
    pickup: "",
    destination: "",
    route: "",
    instructions: "",
    status: "upcoming",
    startKm: null,
    endKm: null,
    startedAt: "",
    endedAt: "",
    signature: "",
    signedAt: "",
    slipNumber: "",
    fuel: [],
    expenses: [],
  };
}

export function DutyForm({ existing, onDone }: { existing?: Duty; onDone?: () => void }) {
  const { duties, drivers, vehicles, customers, saveDuty, fetchNextDutyCode } = useTravels();
  const navigate = useNavigate();
  const fallbackNext = Math.max(111, ...duties.map((d) => Number(d.id.split("-").at(-1)) || 0)) + 1;
  const [form, setForm] = useState<Duty>(
    existing ??
      blankDuty(`VT-${new Date().getFullYear()}-${String(fallbackNext).padStart(4, "0")}`),
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existing) return;
    let cancelled = false;
    fetchNextDutyCode()
      .then((code) => {
        if (!cancelled) {
          setForm((prev) => ({ ...prev, id: code }));
        }
      })
      .catch(() => {
        // Keep local fallback code if suggestion endpoint fails
      });
    return () => {
      cancelled = true;
    };
  }, [existing, fetchNextDutyCode]);

  const set = (key: keyof Duty, value: string) =>
    setForm((f) => {
      if (key === "company") {
        const matched = customers.find((c) => c.name.toLowerCase() === value.trim().toLowerCase());
        return { ...f, company: value, customerId: matched?.id ?? null };
      }
      if ((key === "pickup" || key === "destination") && existing) {
        const prevAutoRoute = `${f.pickup} → ${f.destination}`;
        const nextPickup = key === "pickup" ? value : f.pickup;
        const nextDest = key === "destination" ? value : f.destination;
        const nextRoute =
          !f.route || f.route === prevAutoRoute ? `${nextPickup} → ${nextDest}` : f.route;
        return { ...f, [key]: value, route: nextRoute };
      }
      return { ...f, [key]: value };
    });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = validateDuty(form);
    if (message) {
      setError(message);
      return;
    }
    if (!existing && duties.some((d) => d.id === form.id.trim())) {
      setError("A duty with this ID already exists.");
      return;
    }
    if (
      !drivers.some((d) => d.id === form.driverId && d.active) ||
      !vehicles.some((v) => v.id === form.vehicleId && v.active)
    ) {
      setError("Select an active driver and vehicle.");
      return;
    }

    const payload: Duty = {
      ...form,
      id: form.id.trim(),
      company: form.company.trim(),
      passenger: form.passenger.trim(),
      route: form.route.trim() || `${form.pickup.trim()} → ${form.destination.trim()}`,
    };

    setError("");
    setSaving(true);
    try {
      const saved = await saveDuty(payload, Boolean(existing));
      toast.success(existing ? "Duty updated." : "Duty created.");
      if (onDone) onDone();
      else void navigate({ to: "/duties/$dutyId", params: { dutyId: saved.id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save duty.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="duty-form">
      <div className="form-section">
        <h2>Duty & customer information</h2>
        <div className="form-grid">
          <Field label="Duty ID" required>
            <input
              required
              readOnly={!!existing}
              value={form.id}
              onChange={(e) => set("id", e.target.value)}
            />
          </Field>
          <Field label="Customer / company name" required>
            <input
              required
              list="customer-options"
              placeholder="Select or enter company"
              value={form.company}
              onChange={(e) => set("company", e.target.value)}
            />
            <datalist id="customer-options">
              {customers.map((c) => (
                <option key={c.id} value={c.name} />
              ))}
            </datalist>
          </Field>
          <Field label="Passenger name" required>
            <input
              required
              value={form.passenger}
              placeholder="Full name"
              onChange={(e) => set("passenger", e.target.value)}
            />
          </Field>
          <Field label="Passenger mobile number" required>
            <input
              required
              type="tel"
              value={form.mobile}
              placeholder="10-digit mobile number"
              onChange={(e) => set("mobile", e.target.value)}
            />
          </Field>
        </div>
      </div>
      <div className="form-section">
        <h2>Driver & vehicle assignment</h2>
        <div className="form-grid">
          <Field label="Driver" required>
            <select
              required
              value={form.driverId}
              onChange={(e) => set("driverId", e.target.value)}
            >
              <option value="">Select a driver</option>
              {drivers
                .filter((d) => d.active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </Field>
          <Field label="Vehicle" required>
            <select
              required
              value={form.vehicleId}
              onChange={(e) => set("vehicleId", e.target.value)}
            >
              <option value="">Select a vehicle</option>
              {vehicles
                .filter((v) => v.active)
                .map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} · {v.registration}
                  </option>
                ))}
            </select>
          </Field>
        </div>
      </div>
      <div className="form-section">
        <h2>Schedule & journey</h2>
        <div className="form-grid">
          <Field label="Reporting date" required>
            <input
              type="date"
              required
              value={form.reportingDate}
              onChange={(e) => set("reportingDate", e.target.value)}
            />
          </Field>
          <Field label="Reporting time" required>
            <input
              type="time"
              required
              value={form.reportingTime}
              onChange={(e) => set("reportingTime", e.target.value)}
            />
          </Field>
          <Field label="Start date" required>
            <input
              required
              type="date"
              value={form.startDate}
              onChange={(e) => set("startDate", e.target.value)}
            />
          </Field>
          <Field label="End date" required>
            <input
              required
              type="date"
              min={form.startDate}
              value={form.endDate}
              onChange={(e) => set("endDate", e.target.value)}
            />
          </Field>
          <Field label="Pickup location" required>
            <input
              required
              value={form.pickup}
              placeholder="Pickup address"
              onChange={(e) => set("pickup", e.target.value)}
            />
          </Field>
          <Field label="Destination" required>
            <input
              required
              value={form.destination}
              placeholder="Destination address"
              onChange={(e) => set("destination", e.target.value)}
            />
          </Field>
          <Field label="Route" wide>
            <input
              value={form.route}
              placeholder="Intermediate stops or preferred route"
              onChange={(e) => set("route", e.target.value)}
            />
          </Field>
          <Field label="Additional instructions" wide>
            <textarea
              rows={3}
              value={form.instructions}
              placeholder="Special requests, reporting notes…"
              onChange={(e) => set("instructions", e.target.value)}
            />
          </Field>
        </div>
      </div>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <div className="form-actions">
        {onDone ? (
          <Button type="button" variant="outline" disabled={saving} onClick={onDone}>
            Cancel
          </Button>
        ) : (
          <Button asChild variant="outline">
            <Link to="/duties">Cancel</Link>
          </Button>
        )}
        <Button type="submit" disabled={saving}>
          <Save />
          {saving ? "Saving…" : existing ? "Save changes" : "Create Duty"}
        </Button>
      </div>
    </form>
  );
}

export function CreateDuty() {
  return (
    <>
      <PageHeading
        title="Create Duty"
        description="Set up the journey and assign the right driver and vehicle."
      >
        <Button asChild variant="outline">
          <Link to="/duties">
            <ArrowLeft />
            Back to duties
          </Link>
        </Button>
      </PageHeading>
      <DutyForm />
    </>
  );
}

function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const timer = window.setInterval(() => setNow(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);
  return now;
}

export function DutyDetails({ id }: { id: string }) {
  const { user } = useAuth();
  const {
    duties,
    drivers,
    vehicles,
    startDutyAction,
    stopDutyAction,
    addFuel,
    deleteFuel,
    addExpense,
    deleteExpense,
    saveSignature,
    completeDutyAction,
    cancelDuty,
    removeDuty,
  } = useTravels();
  const navigate = useNavigate();
  const now = useNow();
  const d = duties.find((row) => row.id === id);
  const [modal, setModal] = useState("");
  const [km, setKm] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [resigning, setResigning] = useState(false);

  const isAdmin = user?.role === "admin";

  if (!d)
    return (
      <>
        <PageHeading title="Duty not found" />
        <Empty description="This duty may have been removed or is not assigned to your account." />
        <Button asChild>
          <Link to={isAdmin ? "/duties" : "/driver"}>
            {isAdmin ? "Back to duties" : "Back to Driver Dashboard"}
          </Link>
        </Button>
      </>
    );

  const driver = drivers.find((x) => x.id === d.driverId);
  const vehicle = vehicles.find((x) => x.id === d.vehicleId);
  const totals = expenseTotals(d);
  const editable = d.status === "ongoing";

  const runAction = async (fn: () => Promise<unknown>, successMessage = "Duty updated.") => {
    setError("");
    setBusy(true);
    try {
      await fn();
      setModal("");
      toast.success(successMessage);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <PageHeading
        eyebrow="DUTY DETAILS"
        title={d.id}
        description={`${d.company} · ${d.passenger}`}
      >
        <StatusBadge status={d.status} />
        <Button asChild variant="outline">
          <Link to="/duties/$dutyId/slip" params={{ dutyId: d.id }}>
            <FileText />
            Duty Slip
          </Link>
        </Button>
        {isAdmin && d.status === "upcoming" && (
          <Button variant="outline" onClick={() => setModal("edit")}>
            <Pencil />
            Edit duty
          </Button>
        )}
      </PageHeading>
      <div className="duty-steps">
        {["Scheduled", "Duty started", "Journey stopped", "Customer signed", "Completed"].map(
          (s, i) => (
            <div
              key={s}
              className={
                i === 0 ||
                (i === 1 && d.startedAt) ||
                (i === 2 && d.endedAt) ||
                (i === 3 && d.signature) ||
                (i === 4 && d.status === "completed")
                  ? "step-done"
                  : ""
              }
            >
              <span>{i + 1}</span>
              {s}
            </div>
          ),
        )}
      </div>
      <div className="detail-grid">
        <section className="detail-section">
          <SectionTitle title="Journey information" />
          <div className="journey-line">
            <MapPin />
            <div>
              <span>Pickup</span>
              <strong>{d.pickup}</strong>
              <ArrowLeft className="journey-arrow" />
              <span>Destination</span>
              <strong>{d.destination}</strong>
            </div>
          </div>
          <dl className="info-grid">
            <Info label="Route" value={d.route} />
            <Info label="Reporting" value={`${shortDate(d.reportingDate)} ${d.reportingTime}`} />
            <Info label="Start date" value={shortDate(d.startDate)} />
            <Info label="End date" value={shortDate(d.endDate)} />
            <Info label="Passenger" value={d.passenger} />
            <Info label="Mobile" value={d.mobile} />
          </dl>
          {d.instructions && (
            <div className="instruction-note">
              <strong>Instructions</strong>
              <p>{d.instructions}</p>
            </div>
          )}
        </section>
        <section className="detail-section">
          <SectionTitle title="Assignment & duty status" />
          <div className="assignment-row">
            <UserRound />
            <div>
              <strong>{driver?.name ?? "Unassigned"}</strong>
              <span>{driver?.mobile}</span>
            </div>
          </div>
          <div className="assignment-row">
            <CarFront />
            <div>
              <strong>{vehicle?.name ?? "Unassigned"}</strong>
              <span>{vehicle?.registration}</span>
            </div>
          </div>
          <dl className="info-grid">
            <Info
              label="Started at"
              value={d.startedAt ? new Date(d.startedAt).toLocaleString("en-IN") : "Not started"}
            />
            <Info
              label="Stopped at"
              value={d.endedAt ? new Date(d.endedAt).toLocaleString("en-IN") : "Not stopped"}
            />
            <Info label="Duration" value={now ? duration(d, now) : "—"} />
            <Info
              label="Distance travelled"
              value={distance(d) === null ? "Awaiting odometer readings" : `${distance(d)} km`}
            />
            <Info label="Starting odometer" value={d.startKm === null ? "—" : `${d.startKm} km`} />
            <Info label="Ending odometer" value={d.endKm === null ? "—" : `${d.endKm} km`} />
          </dl>
          <div className="workflow-actions">
            {d.status === "upcoming" && (
              <Button
                onClick={() => {
                  setKm("");
                  setError("");
                  setModal("start");
                }}
              >
                <Play />
                Start Duty
              </Button>
            )}
            {editable && !d.endedAt && (
              <Button
                onClick={() => {
                  setKm("");
                  setError("");
                  setModal("stop");
                }}
              >
                <Square />
                Stop Duty
              </Button>
            )}
            {editable && d.endedAt && (
              <Button
                disabled={!d.signature}
                onClick={() => {
                  setError("");
                  setModal("complete");
                }}
              >
                <Check />
                Complete Duty
              </Button>
            )}
            {d.status === "completed" && (
              <span className="success-note">
                <Check size={18} />
                Duty completed{d.slipNumber ? ` · ${d.slipNumber}` : ""}
              </span>
            )}
          </div>
        </section>
      </div>
      <div className="detail-grid">
        <section className="detail-section">
          <SectionTitle title="Fuel transactions">
            {editable && (
              <Button variant="outline" size="sm" onClick={() => setModal("fuel")}>
                <Plus />
                Add fuel
              </Button>
            )}
          </SectionTitle>
          {d.fuel.length ? (
            <div className="transaction-list">
              {d.fuel.map((f) => (
                <div className="transaction-row" key={f.id}>
                  <FuelIcon size={20} />
                  <div>
                    <strong>
                      {f.litres} litres · {f.station || "Fuel transaction"}
                    </strong>
                    <span>{f.date.replace("T", " ")}</span>
                    <ReceiptLink receipt={f.receipt} />
                  </div>
                  <strong>{money(f.amount)}</strong>
                  {editable && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete fuel transaction"
                      onClick={() => setModal(`delete-fuel:${f.id}`)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty title="No fuel transactions" description="Fuel expenses will appear here." />
          )}
        </section>
        <section className="detail-section">
          <SectionTitle title="Parking, toll & other expenses">
            {editable && (
              <Button variant="outline" size="sm" onClick={() => setModal("expense")}>
                <Plus />
                Add expense
              </Button>
            )}
          </SectionTitle>
          {d.expenses.length ? (
            <div className="transaction-list">
              {d.expenses.map((e) => (
                <div className="transaction-row" key={e.id}>
                  <FileText size={20} />
                  <div>
                    <strong>{e.kind}</strong>
                    <span>{e.description}</span>
                    <ReceiptLink receipt={e.receipt} />
                  </div>
                  <strong>{money(e.amount)}</strong>
                  {editable && (
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete expense"
                      onClick={() => setModal(`delete-expense:${e.id}`)}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Empty
              title="No other expenses"
              description="Parking, toll, and other charges will appear here."
            />
          )}
        </section>
      </div>
      <div className="detail-grid">
        <section className="detail-section">
          <SectionTitle title="Customer approval">
            {editable && d.signature && !resigning && (
              <Button variant="outline" size="sm" onClick={() => setResigning(true)}>
                <PenLine />
                Re-sign
              </Button>
            )}
          </SectionTitle>
          {d.signature && !resigning ? (
            <div className="saved-signature">
              <img src={d.signature} alt={`Signature of ${d.passenger}`} />
              <span>
                Signed by {d.passenger} · {new Date(d.signedAt).toLocaleString("en-IN")}
              </span>
            </div>
          ) : editable ? (
            <Signature
              onSave={async (image) => {
                try {
                  await saveSignature(d.id, image, d.passenger);
                  setResigning(false);
                  toast.success("Customer signature saved.");
                } catch (err) {
                  toast.error(err instanceof Error ? err.message : "Could not save signature.");
                }
              }}
            />
          ) : (
            <Empty
              title="No customer signature"
              description="This record does not have a signed approval."
            />
          )}
        </section>
        <section className="detail-section">
          <SectionTitle title="Expense breakdown" />
          <div className="total-breakdown">
            {Object.entries(totals)
              .filter(([k]) => k !== "total")
              .map(([key, value]) => (
                <div key={key}>
                  <span>
                    {key[0]?.toUpperCase()}
                    {key.slice(1)}
                  </span>
                  <strong>{money(value)}</strong>
                </div>
              ))}
            <div className="grand-total">
              <span>Total expenses</span>
              <strong>{money(totals.total)}</strong>
            </div>
          </div>
          <p className="muted-note">
            Expense total only. Customer fare and billing are not configured.
          </p>
        </section>
      </div>
      {isAdmin && d.status === "upcoming" && (
        <div className="danger-actions">
          <Button variant="outline" onClick={() => setModal("cancel")}>
            Cancel duty
          </Button>
          <Button variant="destructive" onClick={() => setModal("delete")}>
            <Trash2 />
            Delete duty
          </Button>
        </div>
      )}
      {modal === "edit" && (
        <Modal title="Edit duty" onClose={() => setModal("")}>
          <DutyForm existing={d} onDone={() => setModal("")} />
        </Modal>
      )}
      {(modal === "start" || modal === "stop") && (
        <Modal
          title={modal === "start" ? "Start Duty" : "Stop Duty"}
          onClose={() => {
            setModal("");
            setError("");
          }}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runAction(
                async () => {
                  if (!km.trim()) throw new Error("Enter an odometer reading.");
                  if (modal === "start") await startDutyAction(d.id, Number(km));
                  else await stopDutyAction(d.id, Number(km));
                },
                modal === "start" ? "Duty started." : "Duty stopped.",
              );
            }}
          >
            <Field
              required
              label={modal === "start" ? "Starting odometer (km)" : "Ending odometer (km)"}
            >
              <input
                type="number"
                required
                min={modal === "start" ? 0 : (d.startKm ?? 0)}
                step="0.1"
                autoFocus
                value={km}
                onChange={(e) => setKm(e.target.value)}
              />
            </Field>
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <p className="muted-note">
              Distance is calculated from odometer readings. No live GPS is connected.
            </p>
            <div className="form-actions">
              <Button type="submit" disabled={busy}>
                {busy ? "Saving…" : modal === "start" ? "Confirm start" : "Confirm stop"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
      {modal === "fuel" && (
        <Modal title="Add fuel transaction" onClose={() => setModal("")}>
          <TransactionForm
            vehicle={vehicle?.registration ?? "Unassigned"}
            onSubmit={async (row) => {
              await addFuel(d.id, row as Parameters<typeof addFuel>[1]);
              setModal("");
              toast.success("Fuel transaction added.");
            }}
            kind="fuel"
          />
        </Modal>
      )}
      {modal === "expense" && (
        <Modal title="Add expense" onClose={() => setModal("")}>
          <TransactionForm
            vehicle=""
            onSubmit={async (row) => {
              await addExpense(d.id, row as Parameters<typeof addExpense>[1]);
              setModal("");
              toast.success("Expense added.");
            }}
            kind="expense"
          />
        </Modal>
      )}
      {["complete", "cancel", "delete"].includes(modal) && (
        <Modal
          title={
            modal === "complete"
              ? "Complete this duty?"
              : modal === "cancel"
                ? "Cancel this duty?"
                : "Delete this duty?"
          }
          onClose={() => setModal("")}
        >
          <p>
            {modal === "complete"
              ? "Confirm the odometer readings, expenses, and customer signature are correct. A digital duty slip will be generated."
              : modal === "cancel"
                ? "This duty will no longer appear in the upcoming schedule."
                : "This permanently removes the duty and its transactions from the database."}
          </p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button variant="outline" disabled={busy} onClick={() => setModal("")}>
              Go back
            </Button>
            <Button
              variant={modal === "delete" ? "destructive" : "default"}
              disabled={busy}
              onClick={() =>
                void runAction(
                  async () => {
                    if (modal === "complete") await completeDutyAction(d.id);
                    else if (modal === "cancel") await cancelDuty(d.id);
                    else {
                      await removeDuty(d.id);
                      void navigate({ to: "/duties" });
                    }
                  },
                  modal === "complete"
                    ? "Duty completed."
                    : modal === "cancel"
                      ? "Duty cancelled."
                      : "Duty deleted.",
                )
              }
            >
              {busy
                ? "Processing…"
                : `Confirm ${
                    modal === "complete"
                      ? "completion"
                      : modal === "cancel"
                        ? "cancellation"
                        : "deletion"
                  }`}
            </Button>
          </div>
        </Modal>
      )}
      {modal.startsWith("delete-") && (
        <Modal title="Delete this transaction?" onClose={() => setModal("")}>
          <p>The transaction will be removed and expenses recalculated.</p>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <div className="form-actions">
            <Button variant="outline" disabled={busy} onClick={() => setModal("")}>
              Go back
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              onClick={() => {
                const transactionId = modal.split(":")[1] ?? "";
                void runAction(async () => {
                  if (modal.startsWith("delete-fuel")) await deleteFuel(d.id, transactionId);
                  else await deleteExpense(d.id, transactionId);
                }, "Transaction removed.");
              }}
            >
              {busy ? "Deleting…" : "Delete transaction"}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

export function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function ReceiptLink({ receipt }: { receipt: string }) {
  if (!receipt) return null;
  return (
    <button
      type="button"
      className="text-link receipt-download-btn"
      onClick={() => {
        void api.uploads.downloadReceipt(receipt).catch(() => {
          toast.error("Could not download receipt.");
        });
      }}
    >
      Receipt
      <Download size={12} />
    </button>
  );
}

function TransactionForm({
  kind,
  vehicle,
  onSubmit,
}: {
  kind: "fuel" | "expense";
  vehicle: string;
  onSubmit: (
    row:
      | { litres: number; amount: number; date: string; station: string; receipt: string }
      | {
          kind: "Parking" | "Toll" | "Other";
          amount: number;
          description: string;
          receipt: string;
        },
  ) => Promise<void>;
}) {
  const [amount, setAmount] = useState("");
  const [litres, setLitres] = useState("");
  const [description, setDescription] = useState("");
  const [station, setStation] = useState("");
  const [date, setDate] = useState("");
  const [category, setCategory] = useState<"Parking" | "Toll" | "Other">("Parking");
  const [receipt, setReceipt] = useState("");
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();
    setDate(new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 16));
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !(Number(amount) > 0) ||
      !Number.isFinite(Number(amount)) ||
      (kind === "fuel" && (!(Number(litres) > 0) || !date)) ||
      (kind === "expense" && !description.trim())
    ) {
      setError("Enter a positive amount and complete all required fields.");
      return;
    }

    setError("");
    setSaving(true);
    try {
      await onSubmit(
        kind === "fuel"
          ? {
              amount: Number(amount),
              litres: Number(litres),
              date,
              station: station.trim(),
              receipt,
            }
          : {
              kind: category,
              amount: Number(amount),
              description: description.trim(),
              receipt,
            },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save transaction.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="form-grid">
        {kind === "fuel" ? (
          <>
            <Field label="Vehicle number">
              <input readOnly value={vehicle} />
            </Field>
            <Field label="Fuel quantity (litres)" required>
              <input
                required
                type="number"
                min="0.01"
                step="0.01"
                value={litres}
                onChange={(e) => setLitres(e.target.value)}
              />
            </Field>
            <Field label="Date and time" required>
              <input
                required
                type="datetime-local"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </Field>
            <Field label="Fuel station">
              <input value={station} onChange={(e) => setStation(e.target.value)} />
            </Field>
          </>
        ) : (
          <>
            <Field label="Expense type" required>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as typeof category)}
              >
                <option>Parking</option>
                <option>Toll</option>
                <option>Other</option>
              </select>
            </Field>
            <Field label="Description" required>
              <input
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </Field>
          </>
        )}
        <Field label={kind === "fuel" ? "Fuel amount (₹)" : "Expense amount (₹)"} required>
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </Field>
        <Field label="Receipt photo" wide>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (!file) {
                setReceipt("");
                setPreview("");
                return;
              }
              if (
                !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
                file.size > 5 * 1024 * 1024
              ) {
                setError("Choose a PNG, JPEG, or WebP image under 5 MB.");
                e.target.value = "";
                setReceipt("");
                setPreview("");
                return;
              }
              setError("");
              setLoading(true);
              const reader = new FileReader();
              reader.onload = () => {
                setPreview(typeof reader.result === "string" ? reader.result : "");
              };
              reader.readAsDataURL(file);

              void api.uploads
                .uploadReceipt(file)
                .then((res) => {
                  setReceipt(res.url);
                })
                .catch((err) => {
                  setError(err instanceof Error ? err.message : "Receipt upload failed.");
                  setReceipt("");
                  setPreview("");
                })
                .finally(() => {
                  setLoading(false);
                });
            }}
          />
        </Field>
      </div>
      {preview && <img className="receipt-preview" src={preview} alt="Receipt preview" />}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <Button disabled={loading || saving} type="submit">
          <Save />
          {loading ? "Uploading receipt…" : saving ? "Saving…" : "Save transaction"}
        </Button>
      </div>
    </form>
  );
}
