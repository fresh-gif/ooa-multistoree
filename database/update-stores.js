const db = require('./db');

const updateStores = () => {
    console.log('Updating store data...');
    
    const updates = [
        // Update store names to remove "OOA" prefix
        `UPDATE stores SET name = 'Restaurant' WHERE slug = 'restaurant'`,
        `UPDATE stores SET name = 'Beauty & Spa' WHERE slug = 'beauty'`,
        `UPDATE stores SET name = 'Studio' WHERE slug = 'studio'`,
        `UPDATE stores SET name = 'Fashion' WHERE slug = 'fashion'`,
        `UPDATE stores SET name = 'Tech Services' WHERE slug = 'tech'`,
        
        // Update store descriptions
        `UPDATE stores SET description = 'Premium Nigerian cuisine and international flavors' WHERE slug = 'restaurant'`,
        `UPDATE stores SET description = 'Luxury beauty treatments and spa experiences' WHERE slug = 'beauty'`,
        `UPDATE stores SET description = 'Creative workspace for photography and production' WHERE slug = 'studio'`,
        `UPDATE stores SET description = 'Curated luxury fashion and accessories collection' WHERE slug = 'fashion'`,
        `UPDATE stores SET description = 'Professional IT solutions and tech support services' WHERE slug = 'tech'`,
        
        // Update tech products to be services
        `UPDATE products SET 
            description = 'Professional device repair and maintenance service',
            product_type = 'service',
            duration = '1-2 hours'
        WHERE store_id = 5 AND name = 'Wireless Headphones'`,

        `UPDATE products SET 
            name = 'Smart Device Setup',
            description = 'Professional setup and configuration for smart devices and wearables',
            product_type = 'service', 
            duration = '1 hour',
            price = 75.00
        WHERE store_id = 5 AND name = 'Smart Watch'`,

        `UPDATE products SET 
            name = 'Computer Optimization',
            description = 'Complete computer optimization, cleaning, and performance enhancement',
            product_type = 'service',
            duration = '2-3 hours',
            price = 120.00
        WHERE store_id = 5 AND name = 'Ultra-slim Laptop'`,

        // Add more tech services
        `INSERT OR IGNORE INTO products (store_id, name, description, price, duration, product_type, category, is_active) VALUES
        (5, 'Virus Removal', 'Complete virus and malware removal service', 89.00, '1-2 hours', 'service', 'security', 1),
        (5, 'Data Recovery', 'Professional data recovery from damaged devices', 150.00, '2-4 hours', 'service', 'recovery', 1),
        (5, 'Network Setup', 'Home or office network installation and configuration', 200.00, '3-4 hours', 'service', 'networking', 1)`
    ];
    
    let completed = 0;
    
    updates.forEach((update, index) => {
        db.run(update, (err) => {
            if (err) {
                console.error(`Update ${index + 1} failed:`, err);
            } else {
                console.log(`Update ${index + 1} completed`);
            }
            
            completed++;
            if (completed === updates.length) {
                console.log('All store updates completed!');
                process.exit(0);
            }
        });
    });
};

// Run if called directly
if (require.main === module) {
    updateStores();
}

module.exports = updateStores;