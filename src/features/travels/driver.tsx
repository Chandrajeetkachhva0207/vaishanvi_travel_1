import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  MapPin,
  Clock3,
  CarFront,
  UserRound,
  CalendarDays,
  CircleCheck,
  Route,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth";
import { useTravels } from "./store";
import { shortDate, assignedDuties, type Status } from "./model";
import { Empty, PageHeading, StatCard, StatusBadge } from "./components";

export function DriverDashboard() {
  const { user } = useAuth();
  const { duties, drivers, vehicles, driverId, setDriverId } = useTravels();
  const [status, setStatus] = useState<Status>("ongoing");

  const activeDriverId = user?.role === "driver" ? (user.driverId ?? "") : driverId;
  const assigned = assignedDuties(duties, activeDriverId);
  const driver = drivers.find((d) => d.id === activeDriverId);
  const rows = assigned.filter((d) => d.status === status);

  return (
    <>
      <PageHeading
        eyebrow="DRIVER WORKSPACE"
        title={`Hello, ${driver?.name.split(" ")[0] ?? user?.fullName.split(" ")[0] ?? "Driver"}`}
        description="Your journeys for today and what’s coming next."
      >
        {user?.role === "admin" && (
          <label className="driver-selector">
            <UserRound size={16} />
            <select
              aria-label="Inspect driver view"
              value={activeDriverId}
              onChange={(e) => setDriverId(e.target.value)}
            >
              {drivers
                .filter((d) => d.active)
                .map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
            </select>
          </label>
        )}
      </PageHeading>
      <div className="driver-stats">
        <StatCard
          label="Upcoming"
          value={assigned.filter((d) => d.status === "upcoming").length}
          icon={<CalendarDays />}
          note="Your next journeys"
          tone="blue"
        />
        <StatCard
          label="Ongoing"
          value={assigned.filter((d) => d.status === "ongoing").length}
          icon={<Route />}
          note="Ready to continue"
        />
        <StatCard
          label="Completed"
          value={assigned.filter((d) => d.status === "completed").length}
          icon={<CircleCheck />}
          note="Your finished duties"
          tone="green"
        />
      </div>
      <div className="tabs" role="tablist" aria-label="Driver duties">
        {(["ongoing", "upcoming", "completed"] as Status[]).map((s) => (
          <Button
            role="tab"
            aria-selected={status === s}
            variant="ghost"
            className={status === s ? "tab-active" : ""}
            key={s}
            onClick={() => setStatus(s)}
          >
            {s.charAt(0).toUpperCase() + s.slice(1)}
            <span>{assigned.filter((d) => d.status === s).length}</span>
          </Button>
        ))}
      </div>
      <div className="driver-duty-grid">
        {rows.length ? (
          rows.map((d) => (
            <article className="driver-duty" key={d.id}>
              <div className="driver-duty-top">
                <strong>{d.id}</strong>
                <StatusBadge status={d.status} />
              </div>
              <h2>{d.company}</h2>
              <span className="muted-note">
                {d.passenger} · {d.mobile}
              </span>
              <div className="driver-journey">
                <div>
                  <MapPin size={17} />
                  <span>{d.pickup}</span>
                </div>
                <span className="driver-journey-line" />
                <div>
                  <MapPin size={17} />
                  <strong>{d.destination}</strong>
                </div>
              </div>
              <div className="driver-duty-meta">
                <span>
                  <Clock3 size={16} />
                  {shortDate(d.reportingDate)} · {d.reportingTime}
                </span>
                <span>
                  <CarFront size={16} />
                  {vehicles.find((v) => v.id === d.vehicleId)?.registration ?? "Unassigned"}
                </span>
              </div>
              <Button asChild className="driver-open">
                <Link to="/duties/$dutyId" params={{ dutyId: d.id }}>
                  {d.status === "ongoing"
                    ? "Continue duty"
                    : d.status === "upcoming"
                      ? "View & start duty"
                      : "View completed duty"}
                  <ArrowRight />
                </Link>
              </Button>
            </article>
          ))
        ) : (
          <Empty
            title={`No ${status} duties`}
            description="No duties in this category are assigned to this driver."
          />
        )}
      </div>
    </>
  );
}
