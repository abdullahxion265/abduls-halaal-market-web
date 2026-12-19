-- Upgrade an existing Phase 4 / batch 1 database to accounts, delivery areas, riders and PayChangu payments.
-- Keeps your products, photos and old orders. Safe to run twice. For XAMPP (MariaDB).
-- Run in phpMyAdmin (SQL tab) with the halaal_market database selected.
USE halaal_market;

CREATE TABLE IF NOT EXISTS zones (
  id INT AUTO_INCREMENT PRIMARY KEY,
  city VARCHAR(60) NOT NULL,
  area VARCHAR(80) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 0,
  center_lat DECIMAL(9,6) NULL,
  center_lng DECIMAL(9,6) NULL,
  radius_m INT NOT NULL DEFAULT 3000,
  activated_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_zone (city, area)
);

CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  email VARCHAR(150) NULL,
  password_hash VARCHAR(100) NOT NULL,
  zone_id INT NOT NULL,
  address VARCHAR(300) NOT NULL,
  landmark VARCHAR(150) NULL,
  default_lat DECIMAL(9,6) NULL,
  default_lng DECIMAL(9,6) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (zone_id) REFERENCES zones(id)
);

CREATE TABLE IF NOT EXISTS riders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  last_lat DECIMAL(9,6) NULL,
  last_lng DECIMAL(9,6) NULL,
  last_seen DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS customer_id INT NULL,
  ADD COLUMN IF NOT EXISTS zone_id INT NULL,
  ADD COLUMN IF NOT EXISTS landmark VARCHAR(150) NULL,
  ADD COLUMN IF NOT EXISTS dest_lat DECIMAL(9,6) NULL,
  ADD COLUMN IF NOT EXISTS dest_lng DECIMAL(9,6) NULL,
  ADD COLUMN IF NOT EXISTS delivery_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS total DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS rider_id INT NULL,
  ADD COLUMN IF NOT EXISTS picked_up_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS paid_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS rider_confirmed_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS buyer_confirmed_at DATETIME NULL,
  ADD COLUMN IF NOT EXISTS completed_at DATETIME NULL;

ALTER TABLE orders MODIFY city VARCHAR(80) NOT NULL;
UPDATE orders SET total = subtotal WHERE total = 0;

ALTER TABLE orders MODIFY payment_method VARCHAR(20) NOT NULL;
UPDATE orders SET payment_method = 'online' WHERE payment_method = 'mobile_money';
ALTER TABLE orders MODIFY payment_method ENUM('cod','online') NOT NULL;

ALTER TABLE orders MODIFY status VARCHAR(20) NOT NULL DEFAULT 'pending';
UPDATE orders SET status = CASE
  WHEN status IN ('pending','cancelled','completed','with_rider') THEN status
  WHEN status = 'delivered' THEN 'completed'
  ELSE 'with_rider' END;
ALTER TABLE orders MODIFY status ENUM('pending','with_rider','completed','cancelled') NOT NULL DEFAULT 'pending';

CREATE TABLE IF NOT EXISTS payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  tx_ref VARCHAR(80) NOT NULL UNIQUE,
  amount DECIMAL(12,2) NOT NULL,
  currency VARCHAR(5) NOT NULL DEFAULT 'MWK',
  status ENUM('pending','success','failed') NOT NULL DEFAULT 'pending',
  checkout_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  verified_at DATETIME NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS customer_wishlist (
  customer_id INT NOT NULL,
  product_id INT NOT NULL,
  PRIMARY KEY (customer_id, product_id),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS waitlist (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(150) NULL,
  zone_id INT NULL,
  area_text VARCHAR(120) NOT NULL,
  notified_at DATETIME NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (zone_id) REFERENCES zones(id) ON DELETE SET NULL
);

-- Machinjiri's centre is an APPROXIMATE position (north-east of the city centre): set the real one in Admin, Delivery areas.
INSERT IGNORE INTO zones (city, area, active, center_lat, center_lng, radius_m, activated_at) VALUES
('Blantyre', 'Machinjiri', 1, -15.7167, 35.0500, 6000, NOW()),
('Blantyre', 'Chilobwe', 0, NULL, NULL, 3000, NULL),
('Blantyre', 'Manase', 0, NULL, NULL, 2500, NULL),
('Blantyre', 'Chileka', 0, NULL, NULL, 3500, NULL),
('Lilongwe', 'Area 25', 0, NULL, NULL, 3000, NULL);
