-- For a shop database that is already running. Adds dispatch districts and couriers. Nothing is deleted.
-- Run it once in phpMyAdmin (SQL tab) with the halaal_market database selected.
-- Safe to run again: it only fills the starter couriers when the couriers table is empty, so it will not undo your edits.
USE halaal_market;

CREATE TABLE IF NOT EXISTS couriers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort INT NOT NULL DEFAULT 0
);

-- Districts a courier delivers to. A district with no courier gets "we arrange delivery with you" at checkout.
CREATE TABLE IF NOT EXISTS courier_districts (
  courier_id INT NOT NULL,
  district VARCHAR(40) NOT NULL,
  PRIMARY KEY (courier_id, district),
  FOREIGN KEY (courier_id) REFERENCES couriers(id) ON DELETE CASCADE
);

-- Couriers that can carry each product. A product with none is delivered by arrangement on WhatsApp.
CREATE TABLE IF NOT EXISTS product_couriers (
  product_id INT NOT NULL,
  courier_id INT NOT NULL,
  PRIMARY KEY (product_id, courier_id),
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  FOREIGN KEY (courier_id) REFERENCES couriers(id) ON DELETE CASCADE
);

-- Mzuzu is a city inside Mzimba district.
UPDATE products SET origin = 'Mzimba (Mzuzu)' WHERE origin = 'Mzuzu';

-- Starter couriers. PLACEHOLDER DATA: every courier is set to deliver to all 28 districts and every product to use
-- all four couriers. Fix this in Admin: Couriers (districts each one really serves) and Admin: Products (couriers per product).
SET @fresh = (SELECT COUNT(*) = 0 FROM couriers);
INSERT IGNORE INTO couriers (name, sort)
SELECT n.name, n.sort FROM (
  SELECT 'CTS Courier' AS name, 1 AS sort UNION ALL SELECT 'Speed Courier', 2 UNION ALL SELECT 'Smart Courier', 3 UNION ALL SELECT 'Post Office Courier', 4
) n WHERE @fresh = 1;
INSERT IGNORE INTO courier_districts (courier_id, district)
SELECT c.id, d.name FROM couriers c CROSS JOIN (
  SELECT 'Balaka' AS name
  UNION ALL SELECT 'Blantyre' AS name
  UNION ALL SELECT 'Chikwawa' AS name
  UNION ALL SELECT 'Chiradzulu' AS name
  UNION ALL SELECT 'Chitipa' AS name
  UNION ALL SELECT 'Dedza' AS name
  UNION ALL SELECT 'Dowa' AS name
  UNION ALL SELECT 'Karonga' AS name
  UNION ALL SELECT 'Kasungu' AS name
  UNION ALL SELECT 'Likoma' AS name
  UNION ALL SELECT 'Lilongwe' AS name
  UNION ALL SELECT 'Machinga' AS name
  UNION ALL SELECT 'Mangochi' AS name
  UNION ALL SELECT 'Mchinji' AS name
  UNION ALL SELECT 'Mulanje' AS name
  UNION ALL SELECT 'Mwanza' AS name
  UNION ALL SELECT 'Mzimba (Mzuzu)' AS name
  UNION ALL SELECT 'Neno' AS name
  UNION ALL SELECT 'Nkhata Bay' AS name
  UNION ALL SELECT 'Nkhotakota' AS name
  UNION ALL SELECT 'Nsanje' AS name
  UNION ALL SELECT 'Ntcheu' AS name
  UNION ALL SELECT 'Ntchisi' AS name
  UNION ALL SELECT 'Phalombe' AS name
  UNION ALL SELECT 'Rumphi' AS name
  UNION ALL SELECT 'Salima' AS name
  UNION ALL SELECT 'Thyolo' AS name
  UNION ALL SELECT 'Zomba' AS name
) d WHERE @fresh = 1;
INSERT IGNORE INTO product_couriers (product_id, courier_id)
SELECT p.id, c.id FROM products p CROSS JOIN couriers c WHERE @fresh = 1;
