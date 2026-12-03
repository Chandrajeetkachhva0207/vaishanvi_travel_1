import { useEffect, useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import {
  LayoutDashboard,
  ClipboardList,
  Users,
  CarFront,
  Building2,
  CircleCheck,
  ChartNoAxesCombined,
  ChevronRight,
  ArrowUpRight,
  Plus,
  Menu,
  X,
  LogOut,
  Route,
  ArrowRight,
  CalendarDays,
  Search,
  UserRound,
  ChevronsUpDown,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth";
import { useTravels } from "./store";
import type { Duty, Status } from "./model";
import { reportingDate } from "./model";

const navigation = [
  { to: "/" as const, title: "Dashboard", icon: LayoutDashboard },
  { to: "/duties" as const, title: "Manage Duties", icon: ClipboardList },
  { to: "/drivers" as const, title: "Drivers", icon: Users },
  { to: "/vehicles" as const, title: "Vehicles", icon: CarFront },
  { to: "/customers" as const, title: "Customers", icon: Building2 },
  { to: "/completed" as const, title: "Completed Duties", icon: CircleCheck },
  { to: "/reports" as const, title: "Reports", icon: ChartNoAxesCombined },
];

const ADMIN_ONLY_PATHS = [
  "/",
  "/duties",
  "/duties/create",
  "/drivers",
  "/vehicles",
  "/customers",
  "/completed",
  "/reports",
];

function isAdminOnlyPath(pathname: string): boolean {
  if (pathname === "/") return true;
  if (pathname.startsWith("/duties/") && pathname !== "/duties/create") {
    return false;
  }
  return ADMIN_ONLY_PATHS.some((p) =>
    p === "/" ? pathname === "/" : pathname === p || pathname === `${p}/`,
  );
}

export function Brand() {
  return (
    <div className="brand">
      <div className="brand-symbol">
        <Route size={26} strokeWidth={2.3} />
      </div>
      <div>
        <strong>VAISHNAVI</strong>
        <span>TRAVELS</span>
      </div>
    </div>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const path = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { user, ready, logout } = useAuth();
  const { duties, loading, error, refresh } = useTravels();

  const isAuthPage = path === "/login" || path === "/register";
  const isDriverRestricted = Boolean(user && user.role === "driver" && isAdminOnlyPath(path));

  useEffect(() => {
    if (!ready) return;
    if (!user && !isAuthPage) {
      void navigate({ to: "/login" });
    } else if (isDriverRestricted) {
      void navigate({ to: "/driver" });
    }
  }, [ready, user, isAuthPage, isDriverRestricted, navigate]);

  if (isAuthPage) {
    return <>{children}</>;
  }

  if (!ready || !user) {
    return (
      <div className="auth-shell">
        <div className="loading-state">Loading workspace…</div>
      </div>
    );
  }

  if (isDriverRestricted) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <h1>Driver access only</h1>
          <p className="muted-note">Redirecting to your Driver Dashboard…</p>
          <Button asChild>
            <Link to="/driver">Go to Driver Dashboard</Link>
          </Button>
        </div>
      </div>
    );
  }

  const activeDutyCount = duties.filter(
    (d) => d.status === "upcoming" || d.status === "ongoing",
  ).length;
  const driverView = path === "/driver";
  const active = navigation.find((n) => (n.to === "/" ? path === "/" : path.startsWith(n.to)));
  const isAdmin = user.role === "admin";
  const userInitials =
    user.fullName
      .split(" ")
      .map((s) => s[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "VT";

  const handleLogout = async () => {
    await logout();
    void navigate({ to: "/login" });
  };

  return (
    <div className="workspace">
      <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
        <Link to={isAdmin ? "/" : "/driver"} className="brand-link" onClick={() => setOpen(false)}>
          <Brand />
        </Link>
        <div className="workspace-name">
          <span className="workspace-dot" />
          {driverView || !isAdmin ? "Driver workspace" : "Admin workspace"}
          <ChevronsUpDown size={14} />
        </div>
        {isAdmin && (
          <>
            <span className="nav-label">WORKSPACE</span>
            <nav aria-label="Main navigation">
              {navigation.map(({ to, title, icon: Icon }) => (
                <Link
                  key={to}
                  to={to}
                  onClick={() => setOpen(false)}
                  className={`nav-item ${!driverView && (to === "/" ? path === "/" : path.startsWith(to)) ? "nav-active" : ""}`}
                >
                  <Icon size={19} />
                  <span>{title}</span>
                  {title === "Manage Duties" && (
                    <span className="nav-count">{activeDutyCount}</span>
                  )}
                </Link>
              ))}
            </nav>
          </>
        )}
        <div className="sidebar-bottom">
          <span className="nav-label">{isAdmin ? "SWITCH WORKSPACE" : "DRIVER WORKSPACE"}</span>
          <Link
            to="/driver"
            className={`nav-item ${driverView ? "nav-active" : ""}`}
            onClick={() => setOpen(false)}
          >
            <UserRound size={19} />
            <span>Driver Dashboard</span>
            <ArrowUpRight size={16} />
          </Link>
          <div className="sidebar-user">
            <div className="avatar">{userInitials}</div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <strong
                style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
              >
                {user.fullName}
              </strong>
              <span>{user.role === "admin" ? "Administrator" : "Driver"}</span>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Sign out"
              title="Sign out"
              onClick={() => void handleLogout()}
            >
              <LogOut size={16} />
            </Button>
          </div>
        </div>
        <Button
          className="sidebar-close"
          variant="ghost"
          size="icon"
          aria-label="Close navigation"
          onClick={() => setOpen(false)}
        >
          <X />
        </Button>
      </aside>
      {open && <div className="nav-scrim" onClick={() => setOpen(false)} />}
      <div className="main-column">
        <header className="topbar">
          <div className="breadcrumbs">
            <Button
              className="mobile-menu"
              variant="ghost"
              size="icon"
              aria-label="Open navigation"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </Button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <strong>
              {driverView ? "Driver Dashboard" : (active?.title ?? "Duty Management")}
            </strong>
          </div>
          <div className="topbar-right">
            <span className="status-pill-live">
              <span />
              MySQL connected
            </span>
            <div className="avatar avatar-small" title={user.email}>
              {userInitials}
            </div>
          </div>
        </header>
        {error && (
          <div className="api-error-banner" role="alert">
            <span>{error}</span>
            <Button variant="outline" size="sm" onClick={() => void refresh()}>
              <RefreshCw size={13} />
              Retry
            </Button>
          </div>
        )}
        <main className="page-content">
          {loading && duties.length === 0 ? (
            <div className="loading-state">Loading records from MySQL…</div>
          ) : (
            children
          )}
        </main>
        <footer className="workspace-footer">
          <span>© {new Date().getFullYear()} Vaishnavi Travels</span>
          <span>Digital Duty Management</span>
        </footer>
      </div>
    </div>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className="heading-actions">{children}</div>
    </div>
  );
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`status status-${status}`}>
      <span />
      {status === "ongoing" ? "Ongoing" : status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function Initials({ name }: { name: string }) {
  return (
    <span className="person-initials">
      {name
        .split(" ")
        .map((s) => s[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}

export function Empty({
  title = "No records found",
  description = "Try adjusting your search or filters.",
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="empty-state">
      <ClipboardList size={32} />
      <h3>{title}</h3>
      <p>{description}</p>
    </div>
  );
}

export function NewDutyButton() {
  return (
    <Button asChild>
      <Link to="/duties/create">
        <Plus />
        Create Duty
      </Link>
    </Button>
  );
}

export function SearchField({
  value,
  onChange,
  placeholder,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
}) {
  return (
    <div className="search-field">
      <Search size={17} />
      <input
        aria-label={placeholder}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function DutyTable({ duties, compact = false }: { duties: Duty[]; compact?: boolean }) {
  const { drivers, vehicles } = useTravels();
  if (!duties.length) return <Empty />;
  return (
    <div className="table-scroll">
      <table className="data-table">
        <thead>
          <tr>
            <th>Duty / Customer</th>
            <th>Route</th>
            <th>Driver / Vehicle</th>
            <th>Reporting</th>
            <th>Status</th>
            <th>
              <span className="sr-only">View</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {duties.slice(0, compact ? 5 : duties.length).map((d) => (
            <tr key={d.id}>
              <td>
                <Link to="/duties/$dutyId" params={{ dutyId: d.id }} className="duty-code">
                  {d.id}
                </Link>
                <span className="cell-secondary">{d.company}</span>
              </td>
              <td>
                <div className="table-route">
                  <span className="route-pin" />
                  {d.pickup}
                </div>
                <div className="table-route destination">
                  <span className="route-pin" />
                  {d.destination}
                </div>
              </td>
              <td>
                <span className="cell-primary">
                  {drivers.find((r) => r.id === d.driverId)?.name ?? "Unassigned"}
                </span>
                <span className="cell-secondary vehicle-number">
                  {vehicles.find((r) => r.id === d.vehicleId)?.registration ?? "Unassigned"}
                </span>
              </td>
              <td>
                <span className="cell-primary">{reportingDate(d.reportingDate)}</span>
                <span className="cell-secondary">{d.reportingTime}</span>
              </td>
              <td>
                <StatusBadge status={d.status} />
              </td>
              <td>
                <Button asChild variant="ghost" size="icon" aria-label={`View ${d.id}`}>
                  <Link to="/duties/$dutyId" params={{ dutyId: d.id }}>
                    <ChevronRight />
                  </Link>
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SectionTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {children}
    </div>
  );
}

export function StatCard({
  label,
  value,
  icon,
  note,
  tone = "teal",
}: {
  label: string;
  value: string | number;
  icon: ReactNode;
  note: string;
  tone?: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <div className={`stat-icon tone-${tone}`}>{icon}</div>
      </div>
      <strong className="stat-value">{value}</strong>
      <div className="stat-note">{note}</div>
    </div>
  );
}

export function DateLabel() {
  const [label, setLabel] = useState("");
  useEffect(() => {
    setLabel(
      new Date().toLocaleDateString("en-IN", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
    );
  }, []);
  return (
    <div className="date-label">
      <CalendarDays size={16} />
      {label || "Today"}
    </div>
  );
}

export function ViewAll({ to = "/duties" }: { to?: "/duties" | "/completed" }) {
  return (
    <Link className="text-link" to={to}>
      View all
      <ArrowRight size={15} />
    </Link>
  );
}
