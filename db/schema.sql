-- WARNING: this file resets the database (drops all tables, including orders).
-- Run it once on first setup. Do not re-run it on a live shop.
CREATE DATABASE IF NOT EXISTS halaal_market CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE halaal_market;

DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS product_images;
DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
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
  origin VARCHAR(40) NOT NULL,          -- where the stock is held, drives delivery rules
  note VARCHAR(200),                    -- e.g. "Sent unripe."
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

CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE product_variants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  label VARCHAR(60) NOT NULL,           -- e.g. 500g, 1kg, Bucket
  price DECIMAL(12,2) NOT NULL,
  stock INT NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_no VARCHAR(20) NOT NULL UNIQUE,
  customer_name VARCHAR(120) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(150),
  city VARCHAR(40) NOT NULL,
  address VARCHAR(300) NOT NULL,
  notes VARCHAR(500),
  subtotal DECIMAL(12,2) NOT NULL,
  delivery_method VARCHAR(20) NOT NULL,  -- home, courier, arrange, mixed
  delivery_note TEXT,
  payment_method ENUM('cod','mobile_money') NOT NULL,
  payment_provider VARCHAR(20),
  payment_ref VARCHAR(60),
  payment_status ENUM('unpaid','pending','paid') NOT NULL DEFAULT 'unpaid',
  status ENUM('pending','confirmed','packed','out_for_delivery','delivered','cancelled') NOT NULL DEFAULT 'pending',
  cancel_note VARCHAR(100),
  transport_fee DECIMAL(12,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_phone (phone)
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

INSERT INTO categories (id, name, slug, image_url) VALUES
(1, 'Dates',          'dates',          '/products/medjool-dates.jpg'),
(2, 'Fresh Fruit',    'fresh-fruit',    '/products/soursop.jpg'),
(3, 'Flours & Staples','flours-staples','/products/nsinjiro.jpg');

INSERT INTO products (id, category_id, name, slug, subtitle, description, origin, note, image_url, is_deal) VALUES
(1, 1, 'Medjool Dates', 'medjool-dates', 'Sold by weight', 'Large Medjool dates, sold by weight and dispatched from Blantyre.', 'Blantyre', NULL, '/products/medjool-dates.jpg', 0),
(2, 1, 'Sukari Dates',  'sukari-dates',  'Sold by weight', 'Sukari dates, sold by weight and dispatched from Blantyre.',         'Blantyre', NULL, '/products/sukari-dates.jpg', 0),
(3, 2, 'Soursop',       'soursop',       'Bundle of 4 fruits', 'Soursop sold as a bundle of four fruits, dispatched from Ntcheu.', 'Ntcheu', 'Sent unripe.', '/products/soursop.jpg', 0),
(4, 3, 'Nsinjiro (Groundnut Flour)', 'nsinjiro', 'Container or bucket', 'Groundnut flour sold in a container or a bucket, dispatched from Ntcheu.', 'Ntcheu', NULL, '/products/nsinjiro.jpg', 0);

-- Prices and stock below are starting values taken from your Facebook posts. Check them.
INSERT INTO product_variants (product_id, label, price, stock) VALUES
(1, '500g',          17500, 20),
(1, '1kg',           35000, 20),
(2, '500g',          17500, 20),
(2, '1kg',           35000, 20),
(3, 'Bundle of 4',   32000, 20),
(4, 'Container',      5000, 20),
(4, 'Bucket',        15000, 20);

INSERT INTO product_images (product_id, url, sort) SELECT id, image_url, 0 FROM products WHERE image_url IS NOT NULL;
