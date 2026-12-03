// @vitest-environment node
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../app.js";
import { pool, verifyDatabaseConnection } from "../db/pool.js";

const app = createApp();

let dbAvailable = false;

beforeAll(async () => {
  try {
    await verifyDatabaseConnection();
    dbAvailable = true;
  } catch {
    dbAvailable = false;
  }
});

afterAll(async () => {
  await pool.end().catch(() => {});
});

describe("API Health, Auth & RBAC Integration", () => {
  it("rejects unauthenticated requests to protected routes with 401", async () => {
    const res = await request(app).get("/api/duties");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("validates login payload before hitting database", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "invalid", password: "" });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("returns 404 JSON for unknown API routes", async () => {
    const res = await request(app).get("/api/nonexistent-route");
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });

  it("connects to MySQL and runs full auth, CRUD, RBAC, and duty workflow when DB is configured", async () => {
    if (!dbAvailable) {
      throw new Error(
        "MySQL connection unavailable. Set DB_PASSWORD in .env and run npm run db:setup.",
      );
    }

    const health = await request(app).get("/api/health");
    expect(health.status).toBe(200);
    expect(health.body.data.database).toBe("connected");

    // 1. Admin login
    const adminLogin = await request(app)
      .post("/api/auth/login")
      .send({ email: "admin@vaishnavitravels.com", password: "Admin@123" });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.data.token as string;
    expect(adminToken).toBeTruthy();
    expect(adminLogin.body.data.user.role).toBe("admin");

    // 2. Register a new driver & test RBAC
    const uniqueEmail = `driver.${Date.now()}@vaishnavitravels.com`;
    const reg = await request(app).post("/api/auth/register").send({
      fullName: "QA Test Driver",
      email: uniqueEmail,
      password: "Password@123",
      mobile: "9876599999",
      license: "MH12QA20260001",
    });
    expect(reg.status).toBe(201);
    const driverToken = reg.body.data.token as string;
    const createdDriverId = reg.body.data.user.driverId as string;
    expect(createdDriverId).toBeTruthy();

    // Driver cannot create customers (RBAC 403)
    const forbiddenCustomer = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        name: "Unauthorized Corp",
        contact: "Test",
        mobile: "9876543210",
        email: "",
        address: "",
      });
    expect(forbiddenCustomer.status).toBe(403);

    // 3. Admin creates Customer, Vehicle, and Duty
    const custRes = await request(app)
      .post("/api/customers")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "QA Enterprise",
        contact: "QA Contact",
        mobile: "9876500999",
        email: "qa@enterprise.example.com",
        address: "Pune",
      });
    expect(custRes.status).toBe(201);
    const customerId = custRes.body.data.id as string;

    const vehRes = await request(app)
      .post("/api/vehicles")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        name: "QA Sedan",
        registration: `MH 12 QA ${String(Date.now()).slice(-4)}`,
        category: "Sedan",
        fuel: "Petrol",
        seats: 4,
        active: true,
      });
    expect(vehRes.status).toBe(201);
    const vehicleId = vehRes.body.data.id as string;

    const dutyId = `VT-QA-${String(Date.now()).slice(-4)}`;
    const dutyCreate = await request(app)
      .post("/api/duties")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({
        id: dutyId,
        customerId,
        company: "QA Enterprise",
        passenger: "QA Passenger",
        mobile: "9876543210",
        driverId: createdDriverId,
        vehicleId,
        reportingDate: "2026-12-05",
        reportingTime: "10:00",
        startDate: "2026-12-05",
        endDate: "2026-12-05",
        pickup: "Pune Station",
        destination: "Mumbai Airport",
        route: "",
        instructions: "QA flow",
      });
    expect(dutyCreate.status).toBe(201);

    // 4. Assigned driver runs full duty workflow: start -> fuel -> expense -> stop -> signature -> complete
    const startRes = await request(app)
      .post(`/api/duties/${dutyId}/start`)
      .set("Authorization", `Bearer ${driverToken}`)
      .send({ km: 1000 });
    expect(startRes.status).toBe(200);
    expect(startRes.body.data.status).toBe("ongoing");

    const fuelRes = await request(app)
      .post(`/api/duties/${dutyId}/fuel`)
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        litres: 15,
        amount: 1500,
        date: "2026-12-05T11:30",
        station: "HP Pump",
        receipt: "",
      });
    expect(fuelRes.status).toBe(201);
    expect(fuelRes.body.data.fuel).toHaveLength(1);

    const expRes = await request(app)
      .post(`/api/duties/${dutyId}/expenses`)
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        kind: "Toll",
        amount: 250,
        description: "Expressway toll",
        receipt: "",
      });
    expect(expRes.status).toBe(201);
    expect(expRes.body.data.expenses).toHaveLength(1);

    const stopRes = await request(app)
      .post(`/api/duties/${dutyId}/stop`)
      .set("Authorization", `Bearer ${driverToken}`)
      .send({ km: 1180 });
    expect(stopRes.status).toBe(200);
    expect(stopRes.body.data.endKm).toBe(1180);

    const sigRes = await request(app)
      .put(`/api/duties/${dutyId}/signature`)
      .set("Authorization", `Bearer ${driverToken}`)
      .send({
        image:
          "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        signerName: "QA Passenger",
      });
    expect(sigRes.status).toBe(200);
    expect(sigRes.body.data.signature).toContain("data:image/png;base64,");

    const completeRes = await request(app)
      .post(`/api/duties/${dutyId}/complete`)
      .set("Authorization", `Bearer ${driverToken}`);
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe("completed");
    expect(completeRes.body.data.slipNumber).toMatch(/^VS-\d{4}-\d{4}$/);

    // 5. Admin checks expense report
    const reportRes = await request(app)
      .get("/api/reports/expenses?from=2026-12-05&to=2026-12-05")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(reportRes.status).toBe(200);
    const qaRow = reportRes.body.data.rows.find((r: { id: string }) => r.id === dutyId);
    expect(qaRow).toBeDefined();
    expect(qaRow.distanceKm).toBe(180);
    expect(qaRow.total).toBe(1750);

    // 6. Cleanup QA test records (clean up in FK order)
    await pool.execute("DELETE FROM duties WHERE id = ?", [dutyId]);
    await pool.execute("DELETE FROM vehicles WHERE id = ?", [vehicleId]);
    await pool.execute("DELETE FROM customers WHERE id = ?", [customerId]);
    await pool.execute("DELETE FROM drivers WHERE id = ?", [createdDriverId]);
    await pool.execute("DELETE FROM users WHERE email = ?", [uniqueEmail]);
  });
});
