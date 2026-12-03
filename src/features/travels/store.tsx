import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";
import { useAuth } from "./auth";
import type { Customer, Driver, Duty, Vehicle } from "./model";

function useRepository() {
  const { user, ready } = useAuth();
  const [duties, setDuties] = useState<Duty[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [driverId, setDriverId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!user) {
      setDuties([]);
      setDrivers([]);
      setVehicles([]);
      setCustomers([]);
      setError("");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [dutiesData, driversData, vehiclesData, customersData] = await Promise.all([
        api.duties.list(),
        api.drivers.list(),
        api.vehicles.list(),
        user.role === "admin" ? api.customers.list() : Promise.resolve([]),
      ]);

      setDuties(dutiesData);
      setDrivers(driversData);
      setVehicles(vehiclesData);
      setCustomers(customersData);

      if (user.role === "driver" && user.driverId) {
        setDriverId(user.driverId);
      } else {
        setDriverId((current) => {
          if (current && driversData.some((d) => d.id === current)) return current;
          return driversData.find((d) => d.active)?.id ?? driversData[0]?.id ?? "";
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data from server.");
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!ready) return;
    void refresh();
  }, [ready, refresh]);

  const upsertDuty = useCallback((updated: Duty) => {
    setDuties((rows) =>
      rows.some((d) => d.id === updated.id)
        ? rows.map((d) => (d.id === updated.id ? updated : d))
        : [updated, ...rows],
    );
  }, []);

  const saveDuty = async (duty: Duty, isExisting = false) => {
    const saved = isExisting
      ? await api.duties.update(duty.id, duty)
      : await api.duties.create(duty);
    upsertDuty(saved);
    return saved;
  };

  const cancelDuty = async (id: string) => {
    const saved = await api.duties.cancel(id);
    upsertDuty(saved);
    return saved;
  };

  const removeDuty = async (id: string) => {
    await api.duties.remove(id);
    setDuties((rows) => rows.filter((d) => d.id !== id));
  };

  const startDutyAction = async (id: string, km: number) => {
    const saved = await api.duties.start(id, km);
    upsertDuty(saved);
    return saved;
  };

  const stopDutyAction = async (id: string, km: number) => {
    const saved = await api.duties.stop(id, km);
    upsertDuty(saved);
    return saved;
  };

  const addFuel = async (
    dutyId: string,
    payload: { litres: number; amount: number; date: string; station: string; receipt: string },
  ) => {
    const saved = await api.duties.addFuel(dutyId, payload);
    upsertDuty(saved);
    return saved;
  };

  const deleteFuel = async (dutyId: string, fuelId: string) => {
    const saved = await api.duties.deleteFuel(dutyId, fuelId);
    upsertDuty(saved);
    return saved;
  };

  const addExpense = async (
    dutyId: string,
    payload: {
      kind: "Parking" | "Toll" | "Other";
      amount: number;
      description: string;
      receipt: string;
    },
  ) => {
    const saved = await api.duties.addExpense(dutyId, payload);
    upsertDuty(saved);
    return saved;
  };

  const deleteExpense = async (dutyId: string, expenseId: string) => {
    const saved = await api.duties.deleteExpense(dutyId, expenseId);
    upsertDuty(saved);
    return saved;
  };

  const saveSignature = async (dutyId: string, image: string, signerName?: string) => {
    const saved = await api.duties.saveSignature(dutyId, image, signerName);
    upsertDuty(saved);
    return saved;
  };

  const completeDutyAction = async (dutyId: string) => {
    const saved = await api.duties.complete(dutyId);
    upsertDuty(saved);
    return saved;
  };

  const saveDriver = async (row: Driver, isExisting = false) => {
    const { id, ...body } = row;
    const saved = isExisting ? await api.drivers.update(id, body) : await api.drivers.create(body);
    setDrivers((rows) =>
      rows.some((d) => d.id === saved.id)
        ? rows.map((d) => (d.id === saved.id ? saved : d))
        : [...rows, saved],
    );
    return saved;
  };

  const removeDriver = async (id: string) => {
    await api.drivers.remove(id);
    setDrivers((rows) => rows.filter((d) => d.id !== id));
  };

  const saveVehicle = async (row: Vehicle, isExisting = false) => {
    const { id, ...body } = row;
    const saved = isExisting
      ? await api.vehicles.update(id, body)
      : await api.vehicles.create(body);
    setVehicles((rows) =>
      rows.some((v) => v.id === saved.id)
        ? rows.map((v) => (v.id === saved.id ? saved : v))
        : [...rows, saved],
    );
    return saved;
  };

  const removeVehicle = async (id: string) => {
    await api.vehicles.remove(id);
    setVehicles((rows) => rows.filter((v) => v.id !== id));
  };

  const saveCustomer = async (row: Customer, isExisting = false) => {
    const { id, ...body } = row;
    const saved = isExisting
      ? await api.customers.update(id, body)
      : await api.customers.create(body);
    setCustomers((rows) =>
      rows.some((c) => c.id === saved.id)
        ? rows.map((c) => (c.id === saved.id ? saved : c))
        : [...rows, saved],
    );
    return saved;
  };

  const removeCustomer = async (id: string) => {
    await api.customers.remove(id);
    setCustomers((rows) => rows.filter((c) => c.id !== id));
  };

  const fetchNextDutyCode = () => api.duties.nextCode().then((r) => r.id);

  return {
    duties,
    drivers,
    vehicles,
    customers,
    loading,
    error,
    refresh,
    driverId,
    setDriverId,
    saveDuty,
    cancelDuty,
    removeDuty,
    startDutyAction,
    stopDutyAction,
    addFuel,
    deleteFuel,
    addExpense,
    deleteExpense,
    saveSignature,
    completeDutyAction,
    saveDriver,
    removeDriver,
    saveVehicle,
    removeVehicle,
    saveCustomer,
    removeCustomer,
    fetchNextDutyCode,
  };
}

const RepositoryContext = createContext<ReturnType<typeof useRepository> | null>(null);

export function TravelsProvider({ children }: { children: ReactNode }) {
  const value = useRepository();
  return <RepositoryContext.Provider value={value}>{children}</RepositoryContext.Provider>;
}

export function useTravels() {
  const value = useContext(RepositoryContext);
  if (!value) throw new Error("Travel repository is unavailable.");
  return value;
}
