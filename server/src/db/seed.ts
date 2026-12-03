import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { pool, withTransaction } from "./pool.js";

const BCRYPT_ROUNDS = 10;

async function seed() {
  const adminPasswordHash = await bcrypt.hash("Admin@123", BCRYPT_ROUNDS);
  const driverPasswordHash = await bcrypt.hash("Driver@123", BCRYPT_ROUNDS);

  const adminUserId = "11111111-1111-4111-8111-111111111101";
  const driverUsers = [
    {
      id: "11111111-1111-4111-8111-111111111102",
      driverId: "d1",
      name: "Rajesh Kumar",
      mobile: "9876500101",
      email: "rajesh@vaishnavitravels.com",
      license: "MH1220210045123",
    },
    {
      id: "11111111-1111-4111-8111-111111111103",
      driverId: "d2",
      name: "Suresh Patil",
      mobile: "9876500102",
      email: "suresh@vaishnavitravels.com",
      license: "MH1420200089321",
    },
    {
      id: "11111111-1111-4111-8111-111111111104",
      driverId: "d3",
      name: "Amit Sharma",
      mobile: "9876500103",
      email: "amit@vaishnavitravels.com",
      license: "MH1220220067812",
    },
    {
      id: "11111111-1111-4111-8111-111111111105",
      driverId: "d4",
      name: "Vijay More",
      mobile: "9876500104",
      email: "vijay@vaishnavitravels.com",
      license: "MH1420190076543",
    },
  ];

  const vehicles = [
    {
      id: "v1",
      model: "Toyota Innova Crysta",
      registration: "MH 12 AB 4582",
      category: "SUV",
      fuel: "Diesel",
      seats: 7,
    },
    {
      id: "v2",
      model: "Maruti Suzuki Dzire",
      registration: "MH 14 CD 7890",
      category: "Sedan",
      fuel: "CNG",
      seats: 4,
    },
    {
      id: "v3",
      model: "Toyota Innova Hycross",
      registration: "MH 12 EF 2341",
      category: "SUV",
      fuel: "Hybrid",
      seats: 7,
    },
    {
      id: "v4",
      model: "Force Urbania",
      registration: "MH 14 GH 9012",
      category: "Traveller",
      fuel: "Diesel",
      seats: 17,
    },
  ];

  const customers = [
    {
      id: "c1",
      company: "Infosys Limited",
      contact: "Priya Deshmukh",
      mobile: "9876600101",
      email: "travel@infosys-client.example.com",
      address: "Hinjewadi, Pune",
    },
    {
      id: "c2",
      company: "Tata Consultancy Services",
      contact: "Ankit Mehta",
      mobile: "9876600102",
      email: "tcs@client.example.com",
      address: "Hinjewadi Phase 3, Pune",
    },
    {
      id: "c3",
      company: "Wipro Technologies",
      contact: "Neha Joshi",
      mobile: "9876600103",
      email: "wipro@client.example.com",
      address: "Rajiv Gandhi Infotech Park, Pune",
    },
    {
      id: "c4",
      company: "Tech Mahindra",
      contact: "Rahul Shah",
      mobile: "9876600104",
      email: "techm@client.example.com",
      address: "Viman Nagar, Pune",
    },
  ];

  const duties = [
    {
      id: "VT-2026-0108",
      customerId: "c1",
      company: "Infosys Limited",
      passenger: "Priya Deshmukh",
      mobile: "9876543210",
      driverId: "d1",
      vehicleId: "v1",
      pickup: "Pune Airport",
      destination: "Hinjewadi, Pune",
      status: "ongoing",
      date: "2026-12-02",
      time: "09:00",
      startKm: 24580,
      endKm: null,
      startedAt: "2026-12-02 09:00:00",
      endedAt: null,
    },
    {
      id: "VT-2026-0109",
      customerId: "c2",
      company: "Tata Consultancy Services",
      passenger: "Ankit Mehta",
      mobile: "9876543210",
      driverId: "d2",
      vehicleId: "v2",
      pickup: "Hinjewadi Phase 3",
      destination: "Mumbai Airport",
      status: "upcoming",
      date: "2026-12-02",
      time: "14:30",
      startKm: null,
      endKm: null,
      startedAt: null,
      endedAt: null,
    },
    {
      id: "VT-2026-0110",
      customerId: "c3",
      company: "Wipro Technologies",
      passenger: "Neha Joshi",
      mobile: "9876543210",
      driverId: "d3",
      vehicleId: "v3",
      pickup: "Wakad, Pune",
      destination: "Nashik",
      status: "upcoming",
      date: "2026-12-03",
      time: "09:00",
      startKm: null,
      endKm: null,
      startedAt: null,
      endedAt: null,
    },
    {
      id: "VT-2026-0111",
      customerId: "c4",
      company: "Tech Mahindra",
      passenger: "Rahul Shah",
      mobile: "9876543210",
      driverId: "d1",
      vehicleId: "v1",
      pickup: "Viman Nagar, Pune",
      destination: "Lonavala",
      status: "upcoming",
      date: "2026-12-04",
      time: "14:30",
      startKm: null,
      endKm: null,
      startedAt: null,
      endedAt: null,
    },
    {
      id: "VT-2026-0107",
      customerId: "c1",
      company: "Infosys Limited",
      passenger: "Vivek Rao",
      mobile: "9876543210",
      driverId: "d4",
      vehicleId: "v4",
      pickup: "Hinjewadi, Pune",
      destination: "Mahabaleshwar",
      status: "completed",
      date: "2026-12-01",
      time: "09:00",
      startKm: 24580,
      endKm: 24800,
      startedAt: "2026-12-01 09:00:00",
      endedAt: "2026-12-01 17:30:00",
    },
    {
      id: "VT-2026-0106",
      customerId: "c2",
      company: "Tata Consultancy Services",
      passenger: "Sneha Kulkarni",
      mobile: "9876543210",
      driverId: "d2",
      vehicleId: "v2",
      pickup: "Pune Station",
      destination: "Baner, Pune",
      status: "completed",
      date: "2026-12-01",
      time: "14:30",
      startKm: 24580,
      endKm: 24810,
      startedAt: "2026-12-01 09:00:00",
      endedAt: "2026-12-01 17:30:00",
    },
    {
      id: "VT-2026-0105",
      customerId: "c4",
      company: "Tech Mahindra",
      passenger: "Aditya Shah",
      mobile: "9876543210",
      driverId: "d1",
      vehicleId: "v3",
      pickup: "Pune Airport",
      destination: "Magarpatta, Pune",
      status: "completed",
      date: "2026-11-30",
      time: "09:00",
      startKm: 24580,
      endKm: 24820,
      startedAt: "2026-11-30 09:00:00",
      endedAt: "2026-11-30 17:30:00",
    },
    {
      id: "VT-2026-0104",
      customerId: "c3",
      company: "Wipro Technologies",
      passenger: "Rohan Verma",
      mobile: "9876543210",
      driverId: "d3",
      vehicleId: "v1",
      pickup: "Pune",
      destination: "Mumbai",
      status: "completed",
      date: "2026-11-29",
      time: "14:30",
      startKm: 24580,
      endKm: 24830,
      startedAt: "2026-11-29 09:00:00",
      endedAt: "2026-11-29 17:30:00",
    },
  ];

  await withTransaction(async (conn) => {
    await conn.execute(
      `INSERT IGNORE INTO users (id, full_name, email, password_hash, role, is_active)
       VALUES (?, ?, ?, ?, 'admin', TRUE)`,
      [adminUserId, "Vaishnavi Travels Admin", "admin@vaishnavitravels.com", adminPasswordHash],
    );

    for (const d of driverUsers) {
      await conn.execute(
        `INSERT IGNORE INTO users (id, full_name, email, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, 'driver', TRUE)`,
        [d.id, d.name, d.email, driverPasswordHash],
      );
      await conn.execute(
        `INSERT IGNORE INTO drivers (id, user_id, full_name, mobile, email, license_number, is_active)
         VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
        [d.driverId, d.id, d.name, d.mobile, d.email, d.license],
      );
    }

    for (const v of vehicles) {
      await conn.execute(
        `INSERT IGNORE INTO vehicles (id, model, registration_number, fuel_type, category, seating_capacity, is_active)
         VALUES (?, ?, ?, ?, ?, ?, TRUE)`,
        [v.id, v.model, v.registration, v.fuel, v.category, v.seats],
      );
    }

    for (const c of customers) {
      await conn.execute(
        `INSERT IGNORE INTO customers (id, company_name, contact_person, contact_number, email, address)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [c.id, c.company, c.contact, c.mobile, c.email, c.address],
      );
    }

    let slipSeq = 1;
    for (const duty of duties) {
      await conn.execute(
        `INSERT IGNORE INTO duties (
          id, customer_id, company_name, passenger_name, passenger_mobile,
          driver_id, vehicle_id, reporting_date, reporting_time, start_date, end_date,
          pickup_location, destination, route_summary, special_instructions,
          status, start_km, end_km, actual_start_at, actual_end_at, created_by
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          duty.id,
          duty.customerId,
          duty.company,
          duty.passenger,
          duty.mobile,
          duty.driverId,
          duty.vehicleId,
          duty.date,
          duty.time,
          duty.date,
          duty.date,
          duty.pickup,
          duty.destination,
          `${duty.pickup} → ${duty.destination}`,
          "Please arrive 15 minutes before reporting time.",
          duty.status,
          duty.startKm,
          duty.endKm,
          duty.startedAt,
          duty.endedAt,
          adminUserId,
        ],
      );

      if (duty.status === "completed") {
        await conn.execute(
          `INSERT IGNORE INTO fuel_transactions (id, duty_id, vehicle_id, litres, amount, fueled_at, station_name, receipt_url, created_by)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            `seed-fuel-${duty.id}`,
            duty.id,
            duty.vehicleId,
            20,
            1900,
            `${duty.date}T12:00`,
            "Fuel station",
            "",
            adminUserId,
          ],
        );

        await conn.execute(
          `INSERT IGNORE INTO duty_expenses (id, duty_id, kind, amount, description, receipt_url, created_by)
           VALUES (?, ?, 'Toll', ?, ?, '', ?)`,
          [`seed-toll-${duty.id}`, duty.id, 320, "Highway toll", adminUserId],
        );

        await conn.execute(
          `INSERT IGNORE INTO duty_expenses (id, duty_id, kind, amount, description, receipt_url, created_by)
           VALUES (?, ?, 'Parking', ?, ?, '', ?)`,
          [`seed-park-${duty.id}`, duty.id, 100, "Customer parking", adminUserId],
        );

        await conn.execute(
          `INSERT IGNORE INTO duty_slips (id, duty_id, slip_number, generated_by)
           VALUES (?, ?, ?, ?)`,
          [
            crypto.randomUUID(),
            duty.id,
            `VS-2026-${String(slipSeq++).padStart(4, "0")}`,
            adminUserId,
          ],
        );
      }
    }
  });

  console.log("MySQL database seeded successfully.");
  console.log("Seeded credentials:");
  console.log("  Admin  -> admin@vaishnavitravels.com / Admin@123");
  console.log("  Driver -> rajesh@vaishnavitravels.com / Driver@123");
  await pool.end();
}

seed().catch((err) => {
  console.error("Failed to seed MySQL database:", err instanceof Error ? err.message : err);
  process.exit(1);
});
