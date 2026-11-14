-- Upgrade an existing Phase 2 database to Phase 3 WITHOUT losing orders.
-- For XAMPP (MariaDB). Run once in phpMyAdmin (SQL tab) with the halaal_market database selected.
USE halaal_market;

ALTER TABLE products ADD COLUMN IF NOT EXISTS is_active TINYINT(1) NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS product_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  url VARCHAR(500) NOT NULL,
  sort INT NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO product_images (product_id, url, sort)
SELECT id, image_url, 0 FROM products
WHERE image_url IS NOT NULL AND id NOT IN (SELECT product_id FROM product_images);
