-- Vaishnavi Travels - MySQL 8.0 Relational Schema
-- Database: project_db

CREATE DATABASE IF NOT EXISTS project_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE project_db;

-- 1. Users (Authentication & Role-Based Access Control)
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(40) NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(191) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'driver') NOT NULL DEFAULT 'driver',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role_active (role, is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Customers
CREATE TABLE IF NOT EXISTS customers (
  id VARCHAR(40) NOT NULL,
  company_name VARCHAR(180) NOT NULL,
  contact_person VARCHAR(120) NOT NULL,
  contact_number VARCHAR(20) NOT NULL,
  email VARCHAR(191) NULL,
  address VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_customers_company_name (company_name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Drivers
CREATE TABLE IF NOT EXISTS drivers (
  id VARCHAR(40) NOT NULL,
  user_id VARCHAR(40) NULL,
  full_name VARCHAR(120) NOT NULL,
  mobile VARCHAR(20) NOT NULL,
  email VARCHAR(191) NULL,
  license_number VARCHAR(64) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_drivers_user_id (user_id),
  KEY idx_drivers_active (is_active),
  KEY idx_drivers_mobile (mobile),
  CONSTRAINT fk_drivers_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Vehicles
CREATE TABLE IF NOT EXISTS vehicles (
  id VARCHAR(40) NOT NULL,
  model VARCHAR(120) NOT NULL,
  registration_number VARCHAR(40) NOT NULL,
  fuel_type VARCHAR(40) NOT NULL DEFAULT 'Diesel',
  category VARCHAR(40) NOT NULL DEFAULT 'Sedan',
  seating_capacity INT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_vehicles_registration (registration_number),
  KEY idx_vehicles_active (is_active),
  CONSTRAINT chk_vehicles_seats CHECK (seating_capacity > 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Duties
CREATE TABLE IF NOT EXISTS duties (
  id VARCHAR(40) NOT NULL,
  customer_id VARCHAR(40) NULL,
  company_name VARCHAR(180) NOT NULL,
  passenger_name VARCHAR(120) NOT NULL,
  passenger_mobile VARCHAR(20) NOT NULL,
  driver_id VARCHAR(40) NULL,
  vehicle_id VARCHAR(40) NULL,
  reporting_date DATE NOT NULL,
  reporting_time VARCHAR(10) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  pickup_location VARCHAR(255) NOT NULL,
  destination VARCHAR(255) NOT NULL,
  route_summary VARCHAR(500) NOT NULL,
  special_instructions TEXT NULL,
  duty_type ENUM('one_way', 'round_trip', 'local', 'outstation') NOT NULL DEFAULT 'local',
  status ENUM('upcoming', 'ongoing', 'completed', 'cancelled') NOT NULL DEFAULT 'upcoming',
  start_km DECIMAL(10,1) NULL,
  end_km DECIMAL(10,1) NULL,
  actual_start_at DATETIME NULL,
  actual_end_at DATETIME NULL,
  created_by VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_duties_driver_start (driver_id, start_date),
  KEY idx_duties_customer (customer_id),
  KEY idx_duties_vehicle (vehicle_id),
  KEY idx_duties_status_start (status, start_date),
  KEY idx_duties_reporting_date (reporting_date),
  CONSTRAINT chk_duties_dates CHECK (end_date >= start_date),
  CONSTRAINT chk_duties_start_km CHECK (start_km IS NULL OR start_km >= 0),
  CONSTRAINT chk_duties_end_km CHECK (end_km IS NULL OR end_km >= 0),
  CONSTRAINT fk_duties_customer
    FOREIGN KEY (customer_id) REFERENCES customers (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT fk_duties_driver
    FOREIGN KEY (driver_id) REFERENCES drivers (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_duties_vehicle
    FOREIGN KEY (vehicle_id) REFERENCES vehicles (id)
    ON DELETE RESTRICT
    ON UPDATE CASCADE,
  CONSTRAINT fk_duties_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Fuel Transactions
CREATE TABLE IF NOT EXISTS fuel_transactions (
  id VARCHAR(40) NOT NULL,
  duty_id VARCHAR(40) NOT NULL,
  vehicle_id VARCHAR(40) NULL,
  litres DECIMAL(8,2) NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  fueled_at VARCHAR(30) NOT NULL,
  station_name VARCHAR(160) NULL,
  receipt_url MEDIUMTEXT NULL,
  created_by VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_fuel_duty_at (duty_id, fueled_at),
  KEY idx_fuel_vehicle (vehicle_id),
  CONSTRAINT chk_fuel_litres CHECK (litres > 0),
  CONSTRAINT chk_fuel_amount CHECK (amount > 0),
  CONSTRAINT fk_fuel_duty
    FOREIGN KEY (duty_id) REFERENCES duties (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_fuel_vehicle
    FOREIGN KEY (vehicle_id) REFERENCES vehicles (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE,
  CONSTRAINT fk_fuel_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Duty Expenses (Parking, Toll, Other)
CREATE TABLE IF NOT EXISTS duty_expenses (
  id VARCHAR(40) NOT NULL,
  duty_id VARCHAR(40) NOT NULL,
  kind ENUM('Parking', 'Toll', 'Other') NOT NULL,
  amount DECIMAL(12,2) NOT NULL,
  description VARCHAR(255) NOT NULL,
  receipt_url MEDIUMTEXT NULL,
  created_by VARCHAR(40) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_expenses_duty_created (duty_id, created_at),
  CONSTRAINT chk_expenses_amount CHECK (amount > 0),
  CONSTRAINT fk_expenses_duty
    FOREIGN KEY (duty_id) REFERENCES duties (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_expenses_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Customer Signatures
CREATE TABLE IF NOT EXISTS customer_signatures (
  id VARCHAR(40) NOT NULL,
  duty_id VARCHAR(40) NOT NULL,
  image_data MEDIUMTEXT NOT NULL,
  signer_name VARCHAR(120) NOT NULL,
  signed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by VARCHAR(40) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_signatures_duty (duty_id),
  CONSTRAINT fk_signatures_duty
    FOREIGN KEY (duty_id) REFERENCES duties (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_signatures_created_by
    FOREIGN KEY (created_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Duty Slips
CREATE TABLE IF NOT EXISTS duty_slips (
  id VARCHAR(40) NOT NULL,
  duty_id VARCHAR(40) NOT NULL,
  slip_number VARCHAR(40) NOT NULL,
  generated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  generated_by VARCHAR(40) NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_slips_duty (duty_id),
  UNIQUE KEY uq_slips_number (slip_number),
  CONSTRAINT fk_slips_duty
    FOREIGN KEY (duty_id) REFERENCES duties (id)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT fk_slips_generated_by
    FOREIGN KEY (generated_by) REFERENCES users (id)
    ON DELETE SET NULL
    ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
