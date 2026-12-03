import { useState, type FormEvent } from "react";
import { Plus, Pencil, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useTravels } from "./store";
import { PageHeading, SearchField, Empty, Initials } from "./components";
import { Field, Modal } from "./duties";
import type { Customer, Driver, Vehicle } from "./model";

type Kind = "drivers" | "vehicles" | "customers";

export function Directory({ kind }: { kind: Kind }) {
  const repo = useTravels();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState("all");
  const [formId, setFormId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const title = kind[0]?.toUpperCase() + kind.slice(1);
  const singular = kind.slice(0, -1);

  const list = repo[kind].filter(
    (row) =>
      JSON.stringify(row).toLowerCase().includes(query.toLowerCase()) &&
      (active === "all" || !("active" in row) || row.active === (active === "active")),
  );

  const remove = async (id: string) => {
    const row = repo[kind].find((r) => r.id === id);
    const assigned = repo.duties.some((d) =>
      kind === "drivers"
        ? d.driverId === id
        : kind === "vehicles"
          ? d.vehicleId === id
          : d.customerId === id || d.company === row?.name,
    );
    if (assigned) {
      toast.error(`This ${singular} has duty records. Keep it to preserve the assignment history.`);
      setDeleteId(null);
      return;
    }

    setDeleting(true);
    try {
      if (kind === "drivers") await repo.removeDriver(id);
      else if (kind === "vehicles") await repo.removeVehicle(id);
      else await repo.removeCustomer(id);
      setDeleteId(null);
      toast.success(`${singular} removed.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : `Could not delete ${singular}.`);
      setDeleteId(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeading
        title={title}
        description={
          kind === "drivers"
            ? "Your people behind every successful journey."
            : kind === "vehicles"
              ? "Keep your fleet organized and ready for the road."
              : "Manage your customers and company contacts."
        }
      >
        <Button onClick={() => setFormId("new")}>
          <Plus />
          Add {singular}
        </Button>
      </PageHeading>
      <div className="list-toolbar">
        <SearchField value={query} onChange={setQuery} placeholder={`Search ${kind}…`} />
        {kind !== "customers" && (
          <select
            aria-label="Filter active status"
            value={active}
            onChange={(e) => setActive(e.target.value)}
          >
            <option value="all">All records</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        )}
        <span className="record-count">
          {list.length} {kind}
        </span>
      </div>
      <section className="records-section">
        {!list.length ? (
          <Empty />
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>
                    {kind === "vehicles" ? "Vehicle" : kind === "customers" ? "Company" : "Driver"}
                  </th>
                  <th>{kind === "vehicles" ? "Registration" : "Contact"}</th>
                  <th>
                    {kind === "drivers"
                      ? "Driving licence"
                      : kind === "vehicles"
                        ? "Category / Fuel"
                        : "Address"}
                  </th>
                  <th>{kind === "customers" ? "Email" : "Status"}</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {list.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="directory-person">
                        <Initials name={row.name} />
                        <strong>{row.name}</strong>
                      </div>
                    </td>
                    <td>
                      {"registration" in row ? (
                        <span className="vehicle-number">{row.registration}</span>
                      ) : (
                        <>
                          <span className="cell-primary">
                            {"contact" in row ? row.contact : row.mobile}
                          </span>
                          <span className="cell-secondary">
                            {"contact" in row ? row.mobile : row.email}
                          </span>
                        </>
                      )}
                    </td>
                    <td>
                      {"license" in row
                        ? row.license
                        : "category" in row
                          ? `${row.category} · ${row.fuel} · ${row.seats} seats`
                          : row.address}
                    </td>
                    <td>
                      {"active" in row ? (
                        <span
                          className={`status ${row.active ? "status-completed" : "status-cancelled"}`}
                        >
                          <span />
                          {row.active ? "Active" : "Inactive"}
                        </span>
                      ) : (
                        row.email
                      )}
                    </td>
                    <td>
                      <div className="table-actions">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Edit ${row.name}`}
                          title="Edit"
                          onClick={() => setFormId(row.id)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${row.name}`}
                          title="Delete"
                          onClick={() => setDeleteId(row.id)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {formId !== null && (
        <Modal
          title={`${formId === "new" ? "Add" : "Edit"} ${singular}`}
          onClose={() => setFormId(null)}
        >
          <DirectoryForm kind={kind} id={formId} onDone={() => setFormId(null)} />
        </Modal>
      )}
      {deleteId && (
        <Modal title={`Delete ${singular}?`} onClose={() => setDeleteId(null)}>
          <p>Records with existing duties cannot be deleted.</p>
          <div className="form-actions">
            <Button variant="outline" disabled={deleting} onClick={() => setDeleteId(null)}>
              Cancel
            </Button>
            <Button variant="destructive" disabled={deleting} onClick={() => void remove(deleteId)}>
              {deleting ? "Deleting…" : `Delete ${singular}`}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function DirectoryForm({ kind, id, onDone }: { kind: Kind; id: string; onDone: () => void }) {
  const repo = useTravels();
  const existing = repo[kind].find((r) => r.id === id);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const defaults: Record<string, string> = {
      name: "",
      mobile: "",
      email: "",
      license: "",
      registration: "",
      category: "Sedan",
      fuel: "Diesel",
      seats: "4",
      contact: "",
      address: "",
      active: "true",
    };
    if (existing) for (const [k, v] of Object.entries(existing)) defaults[k] = String(v);
    return defaults;
  });

  const input = (key: string, label: string, required = false, type = "text") => (
    <Field key={key} label={label} required={required}>
      <input
        required={required}
        type={type}
        value={values[key] ?? ""}
        onChange={(e) => setValues((v) => ({ ...v, [key]: e.target.value }))}
      />
    </Field>
  );

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const name = values["name"]?.trim() ?? "";
    const mobile = values["mobile"]?.trim() ?? "";
    const email = values["email"]?.trim() ?? "";

    if (!name || name.length < 2) {
      setError("Enter a valid name (at least 2 characters).");
      return;
    }

    if (kind !== "vehicles") {
      const digits = mobile.replace(/\D/g, "").length;
      if (!/^\+?[\d\s-]{10,15}$/.test(mobile) || digits < 10) {
        setError("Enter a valid mobile number (10–15 digits).");
        return;
      }
      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setError("Enter a valid email address.");
        return;
      }
    }

    setError("");
    setSaving(true);
    try {
      const rowId = existing?.id ?? "new";
      if (kind === "drivers") {
        const license = values["license"]?.trim() ?? "";
        if (license.length < 4) {
          setError("Enter a valid driving licence number.");
          setSaving(false);
          return;
        }
        const row: Driver = {
          id: rowId,
          name,
          mobile,
          email,
          license,
          active: values["active"] === "true",
        };
        await repo.saveDriver(row, Boolean(existing));
      } else if (kind === "vehicles") {
        const registration = values["registration"]?.trim().toUpperCase() ?? "";
        if (
          !registration ||
          repo.vehicles.some(
            (v) =>
              v.id !== rowId &&
              v.registration.replace(/\s/g, "").toUpperCase() === registration.replace(/\s/g, ""),
          )
        ) {
          setError("Enter a unique vehicle registration number.");
          setSaving(false);
          return;
        }
        const seats = Number(values["seats"]);
        if (!Number.isInteger(seats) || seats < 1) {
          setError("Seating capacity must be a positive whole number.");
          setSaving(false);
          return;
        }
        const row: Vehicle = {
          id: rowId,
          name,
          registration,
          category: values["category"]?.trim() || "Sedan",
          fuel: values["fuel"]?.trim() || "Diesel",
          seats,
          active: values["active"] === "true",
        };
        await repo.saveVehicle(row, Boolean(existing));
      } else {
        const contact = values["contact"]?.trim() ?? "";
        if (contact.length < 2) {
          setError("Enter a contact person name.");
          setSaving(false);
          return;
        }
        const row: Customer = {
          id: rowId,
          name,
          mobile,
          email,
          contact,
          address: values["address"]?.trim() ?? "",
        };
        await repo.saveCustomer(row, Boolean(existing));
      }
      toast.success(`${kind.slice(0, -1)} ${existing ? "updated" : "added"}.`);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save record.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <div className="form-grid">
        {input(
          "name",
          kind === "vehicles"
            ? "Vehicle model"
            : kind === "customers"
              ? "Company name"
              : "Full name",
          true,
        )}
        {kind !== "vehicles" && (
          <>
            {kind === "customers" && input("contact", "Contact person", true)}
            {input("mobile", "Mobile number", true, "tel")}
            {input("email", "Email", false, "email")}
          </>
        )}
        {kind === "drivers" && input("license", "Driving licence number", true)}
        {kind === "customers" && input("address", "Address")}
        {kind === "vehicles" && (
          <>
            {input("registration", "Registration number", true)}
            {input("category", "Category", true)}
            {input("fuel", "Fuel type", true)}
            {input("seats", "Seating capacity", true, "number")}
          </>
        )}
        {kind !== "customers" && (
          <Field label="Status">
            <select
              value={values["active"]}
              onChange={(e) => setValues((v) => ({ ...v, active: e.target.value }))}
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </Field>
        )}
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        <Button type="button" variant="outline" disabled={saving} onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={saving}>
          <Save />
          {saving ? "Saving…" : `Save ${kind.slice(0, -1)}`}
        </Button>
      </div>
    </form>
  );
}
