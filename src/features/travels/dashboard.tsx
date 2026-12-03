import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ClipboardList,
  CircleCheck,
  Users,
  CarFront,
  ArrowUpRight,
  ArrowRight,
  CalendarDays,
  Fuel,
  ReceiptText,
  CircleDot,
  MapPin,
} from "lucide-react";
import { useTravels } from "./store";
import { money, shortDate, expenseTotals } from "./model";
import {
  PageHeading,
  StatCard,
  SectionTitle,
  DutyTable,
  NewDutyButton,
  DateLabel,
  ViewAll,
  StatusBadge,
  Empty,
} from "./components";
import { Button } from "@/components/ui/button";

function localIsoDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function Dashboard() {
  const { duties, drivers, vehicles } = useTravels();
  const [period, setPeriod] = useState("week");

  const ongoing = duties.filter((d) => d.status === "ongoing");
  const upcoming = duties.filter((d) => d.status === "upcoming");
  const completed = duties.filter((d) => d.status === "completed");

  const dates = useMemo(() => {
    if (period === "week") {
      return Array.from({ length: 7 }, (_, i) => localIsoDate(i - 5));
    }
    if (period === "next") {
      return Array.from({ length: 7 }, (_, i) => localIsoDate(i));
    }
    const today = new Date();
    const ym = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    const unique = Array.from(
      new Set(duties.filter((d) => d.startDate.startsWith(ym)).map((d) => d.startDate)),
    ).sort();
    return unique.length
      ? unique.slice(-7)
      : Array.from({ length: 7 }, (_, i) => localIsoDate(i - 6));
  }, [period, duties]);

  const filtered = useMemo(() => {
    if (period === "month") {
      const today = new Date();
      const ym = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
      return duties.filter((d) => d.startDate.startsWith(ym));
    }
    const first = dates[0] ?? "";
    const last = dates[dates.length - 1] ?? "";
    return duties.filter((d) => d.startDate >= first && d.startDate <= last);
  }, [period, dates, duties]);

  const totals = duties.reduce(
    (t, d) => {
      const e = expenseTotals(d);
      return {
        fuel: t.fuel + e.fuel,
        parking: t.parking + e.parking,
        toll: t.toll + e.toll,
        other: t.other + e.other,
        total: t.total + e.total,
      };
    },
    { fuel: 0, parking: 0, toll: 0, other: 0, total: 0 },
  );

  const maxCount = Math.max(
    4,
    ...dates.map((date) => duties.filter((d) => d.startDate === date).length),
  );
  const axisTicks = [
    maxCount,
    Math.round((maxCount * 3) / 4),
    Math.round(maxCount / 2),
    Math.round(maxCount / 4),
    0,
  ];

  return (
    <>
      <PageHeading
        eyebrow="YOUR OPERATIONS, AT A GLANCE"
        title="Dashboard"
        description="Welcome back. Here’s what’s happening with your fleet today."
      >
        <DateLabel />
        <NewDutyButton />
      </PageHeading>
      <div className="stats-grid">
        <StatCard
          label="Total Duties"
          value={duties.length}
          icon={<ClipboardList size={20} />}
          note="All duty records"
        />
        <StatCard
          label="Upcoming Duties"
          value={upcoming.length}
          icon={<CalendarDays size={20} />}
          note="Scheduled and ready to go"
          tone="blue"
        />
        <StatCard
          label="Ongoing Duties"
          value={ongoing.length}
          icon={<CircleDot size={20} />}
          note="Currently on the road"
          tone="amber"
        />
        <StatCard
          label="Completed Duties"
          value={completed.length}
          icon={<CircleCheck size={20} />}
          note="Successfully completed"
          tone="green"
        />
        <StatCard
          label="Total Drivers"
          value={drivers.length}
          icon={<Users size={20} />}
          note={`${drivers.filter((d) => d.active).length} active drivers`}
          tone="violet"
        />
        <StatCard
          label="Total Vehicles"
          value={vehicles.length}
          icon={<CarFront size={20} />}
          note={`${vehicles.filter((v) => v.active).length} active vehicles`}
          tone="rose"
        />
      </div>
      <div className="dashboard-middle">
        <section className="analytics-section">
          <SectionTitle title="Duty Overview">
            <select
              aria-label="Overview period"
              className="small-select"
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
            >
              <option value="week">Rolling 7 days</option>
              <option value="next">Next 7 days</option>
              <option value="month">This month</option>
            </select>
          </SectionTitle>
          <div className="chart-summary">
            <strong>
              {filtered.length}
              <span> duties</span>
            </strong>
            <span className="chart-legend">
              <i className="legend-teal" />
              Completed
              <i className="legend-light" />
              Scheduled / ongoing
            </span>
          </div>
          <div className="bar-chart">
            <div className="chart-axis">
              {axisTicks.map((tick, idx) => (
                <span key={`${tick}-${idx}`}>{tick}</span>
              ))}
            </div>
            <div className="chart-plot">
              {dates.map((date) => {
                const rows = duties.filter((d) => d.startDate === date);
                const done = rows.filter((d) => d.status === "completed").length;
                const plannedHeight = (rows.length / maxCount) * 140;
                const doneHeight = (done / maxCount) * 140;
                return (
                  <div className="chart-day" key={date}>
                    <svg
                      viewBox="0 0 50 160"
                      aria-label={`${shortDate(date)}: ${rows.length} duties`}
                    >
                      <rect
                        x="12"
                        y={160 - plannedHeight}
                        width="26"
                        height={plannedHeight}
                        rx="4"
                        className="bar-planned"
                      />
                      <rect
                        x="12"
                        y={160 - doneHeight}
                        width="26"
                        height={doneHeight}
                        rx="4"
                        className="bar-completed"
                      />
                    </svg>
                    <span>{shortDate(date)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
        <section className="expenses-section">
          <SectionTitle title="Expense Summary">
            <ReceiptText size={18} className="text-muted-foreground" />
          </SectionTitle>
          <div className="expense-head">
            <span>Total recorded expenses</span>
            <strong>{money(totals.total)}</strong>
          </div>
          <div className="expense-lines">
            {[
              { label: "Fuel", value: totals.fuel, icon: Fuel, tone: "teal" },
              { label: "Parking", value: totals.parking, icon: CarFront, tone: "blue" },
              { label: "Toll", value: totals.toll, icon: ReceiptText, tone: "amber" },
              { label: "Other", value: totals.other, icon: ClipboardList, tone: "rose" },
            ].map(({ label, value, icon: Icon, tone }) => (
              <div className="expense-line" key={label}>
                <div className={`expense-mini tone-${tone}`}>
                  <Icon size={15} />
                </div>
                <span>{label}</span>
                <progress
                  className={`expense-progress tone-${tone}`}
                  max={totals.total || 1}
                  value={value}
                />
                <strong>{money(value)}</strong>
              </div>
            ))}
          </div>
          <Link to="/reports" className="expense-report-link">
            View expense report
            <ArrowUpRight size={16} />
          </Link>
        </section>
      </div>
      <div className="dashboard-bottom">
        <section className="recent-section">
          <SectionTitle title="Recent Duties">
            <ViewAll />
          </SectionTitle>
          <DutyTable duties={duties} compact />
          <div className="table-foot">
            Showing {Math.min(5, duties.length)} of {duties.length} duties
            <span>All times are local</span>
          </div>
        </section>
        <section className="schedule-section">
          <SectionTitle title="Upcoming Schedule">
            <span className="count-badge">{upcoming.length}</span>
          </SectionTitle>
          {upcoming.length === 0 ? (
            <Empty title="No upcoming duties" />
          ) : (
            upcoming.slice(0, 3).map((d) => (
              <Link
                to="/duties/$dutyId"
                params={{ dutyId: d.id }}
                className="schedule-item"
                key={d.id}
              >
                <div className="schedule-top">
                  <span className="schedule-date">
                    {shortDate(d.reportingDate)}
                    <span> · {d.reportingTime}</span>
                  </span>
                  <ArrowUpRight size={16} />
                </div>
                <strong>{d.company}</strong>
                <div className="schedule-route">
                  <MapPin size={13} />
                  {d.pickup}
                  <ArrowRight size={12} />
                  {d.destination}
                </div>
                <div className="schedule-meta">
                  <span>{drivers.find((x) => x.id === d.driverId)?.name}</span>
                  <StatusBadge status={d.status} />
                </div>
              </Link>
            ))
          )}
          <Button asChild variant="outline" className="schedule-button">
            <Link to="/duties">
              <CalendarDays />
              View all upcoming duties
            </Link>
          </Button>
        </section>
      </div>
      <div className="operations-note">
        <span className="operations-icon">
          <CircleCheck size={20} />
        </span>
        <div>
          <strong>Every journey. Every detail. In one place.</strong>
          <span>Your duty records, fleet, and operating expenses are synchronized with MySQL.</span>
        </div>
        <span className="operations-wordmark">VAISHNAVI TRAVELS</span>
      </div>
    </>
  );
}
