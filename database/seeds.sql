-- Insert store admins
INSERT INTO users (full_name, email, password_hash, role, store_id) VALUES
('Restaurant Manager', 'restaurant@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 2),
('Beauty Manager', 'beauty@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 1),
('Studio Manager', 'studio@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 3);

-- Update products with images and external links
UPDATE products SET 
image_url = '/images/nigerian-jollof-rice-gourmet.jpg',
external_link = 'https://www.ubereats.com/store/ooa-restaurant',
product_type = 'food'
WHERE store_id = 2 AND name = 'Jollof Rice';

UPDATE products SET 
image_url = '/images/nigerian-egusi-soup.jpg',
external_link = 'https://www.ubereats.com/store/ooa-restaurant',
product_type = 'food'
WHERE store_id = 2 AND name = 'Egusi Soup';

UPDATE products SET 
image_url = '/images/grilled-suya-spicy.jpg',
external_link = 'https://www.ubereats.com/store/ooa-restaurant',
product_type = 'food'
WHERE store_id = 2 AND name = 'Grilled Suya';

-- Add fashion products
INSERT INTO products (store_id, name, description, price, image_url, external_link, product_type, category) VALUES
(4, 'Minimalist Beige Dress', 'Elegant minimalist dress for any occasion', 89.99, '/images/fashion-model-minimalist-beige-dress.jpg', 'https://ooa-fashion.myshopify.com/products/minimalist-dress', 'fashion', 'dresses'),
(4, 'Luxury Handbag', 'Premium leather handbag', 299.99, '/images/fashion-luxury-bag.jpg', 'https://ooa-fashion.myshopify.com/products/luxury-handbag', 'fashion', 'accessories'),
(4, 'Designer Shoes', 'Handcrafted designer shoes', 199.99, '/images/fashion-designer-shoes.jpg', 'https://ooa-fashion.myshopify.com/products/designer-shoes', 'fashion', 'shoes');

-- Add tech products
INSERT INTO products (store_id, name, description, price, image_url, product_type, category) VALUES
(5, 'Wireless Headphones', 'Premium noise-cancelling headphones', 349.99, '/images/tech-headphones.jpg', 'tech', 'audio'),
(5, 'Smart Watch', 'Latest generation smartwatch', 399.99, '/images/tech-smartwatch.jpg', 'tech', 'wearables'),
(5, 'Ultra-slim Laptop', 'High-performance ultra-slim laptop', 1299.99, '/images/tech-laptop-workspace.jpg', 'tech', 'computers');

-- Add more spa services
UPDATE products SET 
image_url = '/images/spa-massage-relax.jpg',
product_type = 'service'
WHERE store_id = 1 AND name = 'Signature Massage';

UPDATE products SET 
image_url = '/images/spa-facial-treatment-luxury.jpg',
product_type = 'service'
WHERE store_id = 1 AND name = 'Organic Facial';

UPDATE products SET 
image_url = '/images/spa-manicure.jpg',
product_type = 'service'
WHERE store_id = 1 AND name = 'Manicure & Pedicure';

-- Add more studio services
UPDATE products SET 
image_url = '/images/studio-photography-setup.jpg',
product_type = 'studio'
WHERE store_id = 3 AND name = 'Photography Suite';

UPDATE products SET 
image_url = '/images/studio-podcast-mic.jpg',
product_type = 'studio'
WHERE store_id = 3 AND name = 'Podcast Room';

UPDATE products SET 
image_url = '/images/studio-coworking-space.jpg',
product_type = 'studio'
WHERE store_id = 3 AND name = 'Co-working Space';

-- Add fashion and tech stores
INSERT INTO stores (name, slug, description, theme_color) VALUES
('OOA Fashion', 'fashion', 'Curated luxury fashion and accessories.', '#8B4513'),
('OOA Tech', 'tech', 'Cutting-edge technology and gadgets.', '#2E8B57');