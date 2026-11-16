-- WARNING: this file resets the database (drops all tables, including orders and customers).
-- Run it once on first setup. Do not re-run it on a live shop.
CREATE DATABASE IF NOT EXISTS halaal_market CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE halaal_market;

DROP TABLE IF EXISTS waitlist;
DROP TABLE IF EXISTS customer_wishlist;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS riders;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS zones;
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS product_variants;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS categories;

CREATE TABLE categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  slug VARCHAR(80) NOT NULL UNIQUE,
  image_url VARCHAR(500)
);

CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  category_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  slug VARCHAR(160) NOT NULL UNIQUE,
  subtitle VARCHAR(150),
  description TEXT,
  origin VARCHAR(40) NOT NULL,          -- where the stock is held; only the hub town (Blantyre) can be ordered online for now
  note VARCHAR(200),
  image_url VARCHAR(500),
  is_deal TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE product_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  url VARCHAR(500) NOT NULL,
  sort INT NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE product_variants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  label VARCHAR(60) NOT NULL,
  price DECIMAL(12,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Delivery areas. Orders are only accepted for a pin inside an ACTIVE zone (a circle: centre + radius).
CREATE TABLE zones (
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

CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL UNIQUE,     -- normalised, e.g. 265999123456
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

CREATE TABLE riders (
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

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(20) NOT NULL UNIQUE,
  customer_id INT NULL,
  zone_id INT NULL,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(150),
  city VARCHAR(80) NOT NULL,             -- delivery area label, for example "Machinjiri, Blantyre"
  address VARCHAR(300) NOT NULL,
  landmark VARCHAR(150),
  notes VARCHAR(500),
  dest_lat DECIMAL(9,6) NULL,
  dest_lng DECIMAL(9,6) NULL,
  subtotal DECIMAL(12,2) NOT NULL,
  delivery_fee DECIMAL(12,2) NOT NULL DEFAULT 0,
  total DECIMAL(12,2) NOT NULL DEFAULT 0,
  delivery_method VARCHAR(20) NOT NULL DEFAULT 'rider',
  delivery_note TEXT,
  payment_method ENUM('cod','online') NOT NULL,
  payment_provider VARCHAR(20),
  payment_ref VARCHAR(60),
  payment_status ENUM('unpaid','pending','paid') NOT NULL DEFAULT 'unpaid',
  status ENUM('pending','with_rider','completed','cancelled') NOT NULL DEFAULT 'pending',
  rider_id INT NULL,
  picked_up_at DATETIME NULL,
  paid_at DATETIME NULL,
  rider_confirmed_at DATETIME NULL,
  buyer_confirmed_at DATETIME NULL,
  completed_at DATETIME NULL,
  cancel_note VARCHAR(100),
  transport_fee DECIMAL(12,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_phone (phone),
  INDEX idx_customer (customer_id),
  INDEX idx_status (status),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  FOREIGN KEY (rider_id) REFERENCES riders(id) ON DELETE SET NULL
);

CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  product_id INT NOT NULL,
  variant_id INT NOT NULL,
  name VARCHAR(150) NOT NULL,
  variant_label VARCHAR(60) NOT NULL,
  unit_price DECIMAL(12,2) NOT NULL,
  qty INT NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE payments (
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

CREATE TABLE customer_wishlist (
  customer_id INT NOT NULL,
  product_id INT NOT NULL,
  PRIMARY KEY (customer_id, product_id),
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- People outside the delivery areas who want to be told when we reach them.
CREATE TABLE waitlist (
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

-- Machinjiri is the first delivery area. The centre below is an APPROXIMATE guess:
-- open Admin, Delivery areas, and drag the pin to the real centre before you rely on it.
INSERT INTO zones (city, area, active, center_lat, center_lng, radius_m, activated_at) VALUES
('Blantyre', 'Machinjiri', 1, -15.8100, 35.0800, 5000, NOW()),
('Blantyre', 'Chilobwe', 0, NULL, NULL, 3000, NULL),
('Blantyre', 'Manase', 0, NULL, NULL, 2500, NULL),
('Blantyre', 'Chileka', 0, NULL, NULL, 3500, NULL),
('Lilongwe', 'Area 25', 0, NULL, NULL, 3000, NULL);

-- Starter catalogue. Stock numbers are placeholders: set the real stock in the admin panel before you go live.
-- Photos are uploaded in the admin panel.
INSERT INTO categories (id, name, slug, image_url) VALUES
(1, 'Dry Fruits & Nuts', 'dry-fruits-nuts', NULL),
(2, 'Fresh Produce', 'fresh-produce', NULL),
(3, 'Flours & Staples', 'flours-staples', NULL),
(4, 'Culinary Spices', 'culinary-spices', NULL),
(5, 'Apparel & Personal Care', 'apparel-personal-care', NULL),
(6, 'Home & Packaging', 'home-packaging', NULL);

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Medjool Dates', 'medjool-dates', 'Sold by weight', 'Large Medjool dates, sold by weight.', 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '500g', 17500, 10 FROM products p WHERE p.slug = 'medjool-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '500g');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 35000, 10 FROM products p WHERE p.slug = 'medjool-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Sukari Dates', 'sukari-dates', 'Sold by weight', 'Sukari dates, sold by weight.', 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '500g', 17500, 10 FROM products p WHERE p.slug = 'sukari-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '500g');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 35000, 10 FROM products p WHERE p.slug = 'sukari-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Soursop', 'soursop', 'Bundle of 4 fruits', 'Soursop sold as a bundle of four fruits.', 'Ntcheu', 'Sent unripe.', NULL, 0, 1 FROM categories c WHERE c.slug = 'fresh-produce';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Bundle of 4', 32000, 10 FROM products p WHERE p.slug = 'soursop' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Bundle of 4');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Nsinjiro (Groundnut Flour)', 'nsinjiro', 'Container or bucket', 'Groundnut flour sold in a container or a bucket.', 'Ntcheu', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'flours-staples';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Container', 5000, 10 FROM products p WHERE p.slug = 'nsinjiro' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Container');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Bucket', 15000, 10 FROM products p WHERE p.slug = 'nsinjiro' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Bucket');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Doormats and Bathroom Mats', 'doormats-bathroom-mats', 'Sold per piece', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'home-packaging';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Piece', 16500, 10 FROM products p WHERE p.slug = 'doormats-bathroom-mats' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Piece');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Brown Kraft Paper Bags (Large)', 'brown-kraft-paper-bags-large', 'Large, pack of 80', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'home-packaging';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Pack of 80', 40000, 10 FROM products p WHERE p.slug = 'brown-kraft-paper-bags-large' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Pack of 80');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Al-Haramain Miswak', 'al-haramain-miswak', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'apparel-personal-care';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Each', 3700, 10 FROM products p WHERE p.slug = 'al-haramain-miswak' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Each');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Thobe / Kanzu', 'thobe-kanzu', 'Price depends on size', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'apparel-personal-care';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Size 50 and above', 85000, 10 FROM products p WHERE p.slug = 'thobe-kanzu' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Size 50 and above');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Below size 50', 60000, 10 FROM products p WHERE p.slug = 'thobe-kanzu' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Below size 50');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Men''s Loafers (Classic)', 'mens-loafers-classic', 'Classic style', 'Available in All-Black (sizes 7 and 8) and Black and White (sizes 8 and 9).', 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'apparel-personal-care';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'All-Black, size 7', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'All-Black, size 7');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'All-Black, size 8', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'All-Black, size 8');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Black and White, size 8', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Black and White, size 8');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Black and White, size 9', 130000, 1 FROM products p WHERE p.slug = 'mens-loafers-classic' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Black and White, size 9');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Lychees', 'lychees', 'Price changes daily', NULL, 'Blantyre', 'Price changes daily. Set today''s price in the admin before showing this product.', NULL, 0, 0 FROM categories c WHERE c.slug = 'fresh-produce';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 4000, 10 FROM products p WHERE p.slug = 'lychees' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cucumbers', 'cucumbers', 'Sold by the dozen', NULL, 'Lilongwe', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'fresh-produce';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Dozen', 5000, 10 FROM products p WHERE p.slug = 'cucumbers' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Dozen');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Garam Masala', 'garam-masala', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 14000, 10 FROM products p WHERE p.slug = 'garam-masala' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Chicken Spice', 'chicken-spice', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 14000, 10 FROM products p WHERE p.slug = 'chicken-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Braai Spice', 'braai-spice', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 14000, 10 FROM products p WHERE p.slug = 'braai-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'All-in-One Spice', 'all-in-one-spice', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 15000, 10 FROM products p WHERE p.slug = 'all-in-one-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Mix Masala', 'mix-masala', NULL, NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Standard', 16000, 10 FROM products p WHERE p.slug = 'mix-masala' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Standard');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Paprika', 'paprika', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 16000, 10 FROM products p WHERE p.slug = 'paprika' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Chilli Powder (Tsabola)', 'chilli-powder-tsabola', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 20000, 10 FROM products p WHERE p.slug = 'chilli-powder-tsabola' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Meat Spice (Met)', 'meat-spice-met', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 21000, 10 FROM products p WHERE p.slug = 'meat-spice-met' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'BBQ Spice', 'bbq-spice', 'Per kg or per pack', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 21000, 10 FROM products p WHERE p.slug = 'bbq-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, 'Pack', 15000, 10 FROM products p WHERE p.slug = 'bbq-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = 'Pack');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Beef Spice', 'beef-spice', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 24000, 10 FROM products p WHERE p.slug = 'beef-spice' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cinnamon', 'cinnamon', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 45000, 10 FROM products p WHERE p.slug = 'cinnamon' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cloves (Ma Clove)', 'cloves-ma-clove', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'culinary-spices';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 70000, 10 FROM products p WHERE p.slug = 'cloves-ma-clove' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Raisins', 'raisins', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 25000, 10 FROM products p WHERE p.slug = 'raisins' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Cashew Nuts', 'cashew-nuts', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 48500, 10 FROM products p WHERE p.slug = 'cashew-nuts' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');

INSERT IGNORE INTO products (category_id, name, slug, subtitle, description, origin, note, image_url, is_deal, is_active)
SELECT c.id, 'Barni Royal Deluxe Dates', 'barni-royal-deluxe-dates', 'Sold per kg', NULL, 'Blantyre', NULL, NULL, 0, 1 FROM categories c WHERE c.slug = 'dry-fruits-nuts';
INSERT INTO product_variants (product_id, label, price, stock)
SELECT p.id, '1kg', 34000, 10 FROM products p WHERE p.slug = 'barni-royal-deluxe-dates' AND NOT EXISTS (SELECT 1 FROM product_variants v WHERE v.product_id = p.id AND v.label = '1kg');
