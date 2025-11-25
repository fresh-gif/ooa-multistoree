const db = require('./db');

const migrateDatabase = () => {
    return new Promise((resolve, reject) => {
        console.log('Running database migrations...');
        
        const migrations = [
            // Add new tables
            `CREATE TABLE IF NOT EXISTS store_admins (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                store_id INTEGER NOT NULL,
                user_id INTEGER NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (store_id) REFERENCES stores(id),
                FOREIGN KEY (user_id) REFERENCES users(id)
            )`,
            
            `CREATE TABLE IF NOT EXISTS appointments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                store_id INTEGER NOT NULL,
                user_name VARCHAR(100),
                user_email VARCHAR(100),
                user_phone VARCHAR(20),
                service_type VARCHAR(100),
                appointment_date DATE,
                appointment_time TIME,
                duration INTEGER,
                status VARCHAR(50) DEFAULT 'pending',
                notes TEXT,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (store_id) REFERENCES stores(id)
            )`,
            
            `CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                store_id INTEGER NOT NULL,
                user_name VARCHAR(100),
                user_email VARCHAR(100),
                user_phone VARCHAR(20),
                user_address TEXT,
                items TEXT,
                total_amount DECIMAL(10, 2),
                payment_method VARCHAR(50),
                payment_status VARCHAR(50) DEFAULT 'pending',
                order_status VARCHAR(50) DEFAULT 'pending',
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (store_id) REFERENCES stores(id)
            )`,
            
            // Add new columns to products table
            `ALTER TABLE products ADD COLUMN external_link TEXT`,
            `ALTER TABLE products ADD COLUMN product_type VARCHAR(50)`,
            `ALTER TABLE products ADD COLUMN available BOOLEAN DEFAULT TRUE`,
            
            // Add fashion and tech stores
            `INSERT OR IGNORE INTO stores (name, slug, description, theme_color) VALUES
            ('OOA Fashion', 'fashion', 'Curated luxury fashion and accessories.', '#8B4513'),
            ('OOA Tech', 'tech', 'Cutting-edge technology and gadgets.', '#2E8B57')`,
            
            // Update existing products with images and data
            `UPDATE products SET 
            image_url = '/images/nigerian-jollof-rice-gourmet.jpg',
            external_link = 'https://www.ubereats.com/store/ooa-restaurant',
            product_type = 'food',
            available = 1
            WHERE store_id = 2 AND name = 'Jollof Rice'`,
            
            `UPDATE products SET 
            image_url = '/images/nigerian-egusi-soup.jpg',
            external_link = 'https://www.ubereats.com/store/ooa-restaurant',
            product_type = 'food',
            available = 1
            WHERE store_id = 2 AND name = 'Egusi Soup'`,
            
            `UPDATE products SET 
            image_url = '/images/grilled-suya-spicy.jpg',
            external_link = 'https://www.ubereats.com/store/ooa-restaurant',
            product_type = 'food',
            available = 1
            WHERE store_id = 2 AND name = 'Grilled Suya'`,
            
            // Add store admins
            `INSERT OR IGNORE INTO users (full_name, email, password_hash, role, store_id) VALUES
            ('Restaurant Manager', 'restaurant@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 2),
            ('Beauty Manager', 'beauty@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 1),
            ('Studio Manager', 'studio@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 3),
            ('Fashion Manager', 'fashion@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 4),
            ('Tech Manager', 'tech@ooa.com', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'store_admin', 5)`,
            
            // Add fashion products
            `INSERT OR IGNORE INTO products (store_id, name, description, price, image_url, external_link, product_type, category, is_active, available) VALUES
            (4, 'Minimalist Beige Dress', 'Elegant minimalist dress for any occasion', 89.99, '/images/fashion-model-minimalist-beige-dress.jpg', 'https://ooa-fashion.myshopify.com/products/minimalist-dress', 'fashion', 'dresses', 1, 1),
            (4, 'Luxury Handbag', 'Premium leather handbag', 299.99, '/images/fashion-luxury-bag.jpg', 'https://ooa-fashion.myshopify.com/products/luxury-handbag', 'fashion', 'accessories', 1, 1),
            (4, 'Designer Shoes', 'Handcrafted designer shoes', 199.99, '/images/fashion-designer-shoes.jpg', 'https://ooa-fashion.myshopify.com/products/designer-shoes', 'fashion', 'shoes', 1, 1)`,
            
            // Add tech products
            `INSERT OR IGNORE INTO products (store_id, name, description, price, image_url, product_type, category, is_active, available) VALUES
            (5, 'Wireless Headphones', 'Premium noise-cancelling headphones', 349.99, '/images/tech-headphones.jpg', 'tech', 'audio', 1, 1),
            (5, 'Smart Watch', 'Latest generation smartwatch', 399.99, '/images/tech-smartwatch.jpg', 'tech', 'wearables', 1, 1),
            (5, 'Ultra-slim Laptop', 'High-performance ultra-slim laptop', 1299.99, '/images/tech-laptop-workspace.jpg', 'tech', 'computers', 1, 1)`,
            
            // Update spa services
            `UPDATE products SET 
            image_url = '/images/spa-massage-relax.jpg',
            product_type = 'service',
            available = 1
            WHERE store_id = 1 AND name = 'Signature Massage'`,
            
            `UPDATE products SET 
            image_url = '/images/spa-facial-treatment-luxury.jpg',
            product_type = 'service',
            available = 1
            WHERE store_id = 1 AND name = 'Organic Facial'`,
            
            `UPDATE products SET 
            image_url = '/images/spa-manicure.jpg',
            product_type = 'service',
            available = 1
            WHERE store_id = 1 AND name = 'Manicure & Pedicure'`,
            
            // Update studio services
            `UPDATE products SET 
            image_url = '/images/studio-photography-setup.jpg',
            product_type = 'studio',
            available = 1
            WHERE store_id = 3 AND name = 'Photography Suite'`,
            
            `UPDATE products SET 
            image_url = '/images/studio-podcast-mic.jpg',
            product_type = 'studio',
            available = 1
            WHERE store_id = 3 AND name = 'Podcast Room'`,
            
            `UPDATE products SET 
            image_url = '/images/studio-coworking-space.jpg',
            product_type = 'studio',
            available = 1
            WHERE store_id = 3 AND name = 'Co-working Space'`
        ];

        let currentIndex = 0;

        const executeNextMigration = () => {
            if (currentIndex >= migrations.length) {
                console.log('All migrations completed successfully!');
                resolve();
                return;
            }

            const migration = migrations[currentIndex];
            console.log(`Executing migration ${currentIndex + 1}/${migrations.length}`);

            db.run(migration, (err) => {
                if (err) {
                    // Ignore "duplicate column" errors for SQLite
                    if (err.message.includes('duplicate column name') || 
                        err.message.includes('table already exists')) {
                        console.log(`Migration ${currentIndex + 1} skipped (already applied)`);
                        currentIndex++;
                        executeNextMigration();
                    } else {
                        console.error(`Migration ${currentIndex + 1} failed:`, err.message);
                        reject(err);
                    }
                } else {
                    console.log(`Migration ${currentIndex + 1} completed successfully`);
                    currentIndex++;
                    executeNextMigration();
                }
            });
        };

        executeNextMigration();
    });
};

// Run migrations if called directly
if (require.main === module) {
    migrateDatabase()
        .then(() => {
            console.log('Database migrations completed!');
            process.exit(0);
        })
        .catch(err => {
            console.error('Database migrations failed:', err);
            process.exit(1);
        });
}

module.exports = migrateDatabase;