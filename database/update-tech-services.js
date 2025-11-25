const db = require('./db');

const updateTechServices = () => {
    console.log('Updating tech services...');
    
    const updates = [
        // Remove existing tech products
        `DELETE FROM products WHERE store_id = 5`,
        
        // Add new tech services
        `INSERT INTO products (store_id, name, description, price, duration, product_type, category, is_active) VALUES
        (5, 'Color Printing', 'High-quality color printing for documents and photos', 0.50, 'per page', 'service', 'printing', 1),
        (5, 'Black & White Printing', 'Cost-effective black and white document printing', 0.25, 'per page', 'service', 'printing', 1),
        (5, 'Document Copying', 'Fast document copying in various sizes', 0.15, 'per copy', 'service', 'copying', 1),
        (5, 'Large Format Printing', 'Poster and large format printing services', 15.00, 'per print', 'service', 'printing', 1),
        (5, 'Software Installation', 'Professional software installation and setup', 60.00, '1-2 hours', 'service', 'installation', 1),
        (5, 'Virus Removal', 'Complete virus and malware removal service', 89.00, '1-2 hours', 'service', 'security', 1),
        (5, 'Data Recovery', 'Professional data recovery from damaged devices', 150.00, '2-4 hours', 'service', 'recovery', 1),
        (5, 'IT Support', 'Comprehensive IT support and troubleshooting', 80.00, 'per hour', 'service', 'support', 1)`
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
                console.log('All tech service updates completed!');
                process.exit(0);
            }
        });
    });
};

if (require.main === module) {
    updateTechServices();
}

module.exports = updateTechServices;