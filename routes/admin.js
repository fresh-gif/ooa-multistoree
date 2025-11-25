const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { requireAuth, requireSuperAdmin } = require('../middleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for image uploads
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadDir = 'public/images/uploads';
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024
    },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'), false);
        }
    }
});
// Add this test route to check if admin routes are working
router.get('/test', (req, res) => {
    res.send('Admin routes are working!');
});

router.get('/check-users', (req, res) => {
    db.all('SELECT id, email, role, store_id FROM users', [], (err, users) => {
        if (err) {
            return res.status(500).send('Database error: ' + err.message);
        }
        res.json(users);
    });
});
// Admin dashboard
router.get('/dashboard', requireAuth, requireSuperAdmin, async (req, res) => {
    try {
        const stores = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM stores ORDER BY created_at DESC', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const users = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM users ORDER BY created_at DESC', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const appointments = await new Promise((resolve, reject) => {
            db.all('SELECT a.*, s.name as store_name FROM appointments a LEFT JOIN stores s ON a.store_id = s.id ORDER BY a.created_at DESC LIMIT 10', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const orders = await new Promise((resolve, reject) => {
            db.all('SELECT o.*, s.name as store_name FROM orders o LEFT JOIN stores s ON o.store_id = s.id ORDER BY o.created_at DESC LIMIT 10', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.render('pages/admin-dashboard', {
            stores: stores,
            users: users,
            appointments: appointments,
            orders: orders,
            success_message: req.session.success_message,
            error_message: req.session.error_message
        });

        delete req.session.success_message;
        delete req.session.error_message;

    } catch (error) {
        console.error('Error loading admin dashboard:', error);
        res.status(500).send('Server error');
    }
});

// Store management
router.get('/stores', requireAuth, requireSuperAdmin, (req, res) => {
    db.all('SELECT * FROM stores ORDER BY created_at DESC', [], (err, stores) => {
        if (err) {
            console.error('Error fetching stores:', err);
            return res.status(500).send('Server error');
        }

        res.render('pages/admin-stores', {
            stores: stores,
            success_message: req.session.success_message,
            error_message: req.session.error_message
        });

        delete req.session.success_message;
        delete req.session.error_message;
    });
});

// Create store form
router.get('/stores/new', requireAuth, requireSuperAdmin, (req, res) => {
    res.render('pages/store-form', { 
        store: null,
        success_message: req.session.success_message,
        error_message: req.session.error_message
    });

    delete req.session.success_message;
    delete req.session.error_message;
});

// Create store
router.post('/stores', requireAuth, requireSuperAdmin, upload.single('hero_image'), async (req, res) => {
    try {
        const { name, slug, description, theme_color } = req.body;
        
        let hero_image = null;
        if (req.file) {
            hero_image = '/images/uploads/' + req.file.filename;
        }

        await new Promise((resolve, reject) => {
            db.run(
                'INSERT INTO stores (name, slug, description, theme_color, hero_image) VALUES (?, ?, ?, ?, ?)',
                [name, slug, description, theme_color, hero_image],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });

        req.session.success_message = 'Store created successfully!';
        res.redirect('/admin/stores');

    } catch (error) {
        console.error('Error creating store:', error);
        req.session.error_message = 'Error creating store. Slug might already exist.';
        res.redirect('/admin/stores/new');
    }
});

// Edit store form
router.get('/stores/:id/edit', requireAuth, requireSuperAdmin, (req, res) => {
    const storeId = req.params.id;

    db.get('SELECT * FROM stores WHERE id = ?', [storeId], (err, store) => {
        if (err) {
            console.error('Error fetching store:', err);
            return res.status(500).send('Server error');
        }

        if (!store) {
            return res.status(404).send('Store not found');
        }

        res.render('pages/store-form', { 
            store: store,
            success_message: req.session.success_message,
            error_message: req.session.error_message
        });

        delete req.session.success_message;
        delete req.session.error_message;
    });
});

// Update store
router.post('/stores/:id', requireAuth, requireSuperAdmin, upload.single('hero_image'), async (req, res) => {
    try {
        const storeId = req.params.id;
        const { name, slug, description, theme_color } = req.body;

        const currentStore = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM stores WHERE id = ?', [storeId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        let hero_image = currentStore.hero_image;
        if (req.file) {
            hero_image = '/images/uploads/' + req.file.filename;
            
            if (currentStore.hero_image && !currentStore.hero_image.includes('placeholder')) {
                const oldImagePath = 'public' + currentStore.hero_image;
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
        }

        await new Promise((resolve, reject) => {
            db.run(
                'UPDATE stores SET name = ?, slug = ?, description = ?, theme_color = ?, hero_image = ? WHERE id = ?',
                [name, slug, description, theme_color, hero_image, storeId],
                function(err) {
                    if (err) reject(err);
                    else resolve();
                }
            );
        });

        req.session.success_message = 'Store updated successfully!';
        res.redirect('/admin/stores');

    } catch (error) {
        console.error('Error updating store:', error);
        req.session.error_message = 'Error updating store.';
        res.redirect(`/admin/stores/${req.params.id}/edit`);
    }
});

// Product management
router.get('/products', requireAuth, requireSuperAdmin, (req, res) => {
    db.all(`
        SELECT p.*, s.name as store_name 
        FROM products p 
        LEFT JOIN stores s ON p.store_id = s.id 
        ORDER BY p.created_at DESC
    `, [], (err, products) => {
        if (err) {
            console.error('Error fetching products:', err);
            return res.status(500).send('Server error');
        }

        db.all('SELECT * FROM stores WHERE is_active = true', [], (err, stores) => {
            if (err) {
                console.error('Error fetching stores:', err);
                return res.status(500).send('Server error');
            }

            res.render('pages/admin-products', {
                products: products,
                stores: stores,
                success_message: req.session.success_message,
                error_message: req.session.error_message
            });

            delete req.session.success_message;
            delete req.session.error_message;
        });
    });
});

// Add product form
router.get('/products/new', requireAuth, requireSuperAdmin, (req, res) => {
    db.all('SELECT * FROM stores WHERE is_active = true', [], (err, stores) => {
        if (err) {
            console.error('Error fetching stores:', err);
            return res.status(500).send('Server error');
        }

        res.render('pages/product-form', {
            product: null,
            stores: stores,
            success_message: req.session.success_message,
            error_message: req.session.error_message
        });

        delete req.session.success_message;
        delete req.session.error_message;
    });
});

// Create product
router.post('/products', requireAuth, requireSuperAdmin, upload.single('image_url'), async (req, res) => {
    try {
        const { store_id, name, description, price, duration, category, product_type, external_link } = req.body;
        
        let image_url = null;
        if (req.file) {
            image_url = '/images/uploads/' + req.file.filename;
        }

        await new Promise((resolve, reject) => {
            db.run(
                `INSERT INTO products (store_id, name, description, price, duration, category, product_type, external_link, image_url) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [store_id, name, description, price, duration, category, product_type, external_link, image_url],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });

        req.session.success_message = 'Product created successfully!';
        res.redirect('/admin/products');

    } catch (error) {
        console.error('Error creating product:', error);
        req.session.error_message = 'Error creating product.';
        res.redirect('/admin/products/new');
    }
});

// Edit product form
router.get('/products/:id/edit', requireAuth, requireSuperAdmin, (req, res) => {
    const productId = req.params.id;

    db.get('SELECT * FROM products WHERE id = ?', [productId], (err, product) => {
        if (err) {
            console.error('Error fetching product:', err);
            return res.status(500).send('Server error');
        }

        if (!product) {
            return res.status(404).send('Product not found');
        }

        db.all('SELECT * FROM stores WHERE is_active = true', [], (err, stores) => {
            if (err) {
                console.error('Error fetching stores:', err);
                return res.status(500).send('Server error');
            }

            res.render('pages/product-form', {
                product: product,
                stores: stores,
                success_message: req.session.success_message,
                error_message: req.session.error_message
            });

            delete req.session.success_message;
            delete req.session.error_message;
        });
    });
});

// Update product
router.post('/products/:id', requireAuth, requireSuperAdmin, upload.single('image_url'), async (req, res) => {
    try {
        const productId = req.params.id;
        const { store_id, name, description, price, duration, category, product_type, external_link } = req.body;

        const currentProduct = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM products WHERE id = ?', [productId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        let image_url = currentProduct.image_url;
        if (req.file) {
            image_url = '/images/uploads/' + req.file.filename;
            
            if (currentProduct.image_url && !currentProduct.image_url.includes('placeholder')) {
                const oldImagePath = 'public' + currentProduct.image_url;
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
        }

        await new Promise((resolve, reject) => {
            db.run(
                `UPDATE products SET store_id = ?, name = ?, description = ?, price = ?, duration = ?, category = ?, product_type = ?, external_link = ?, image_url = ? WHERE id = ?`,
                [store_id, name, description, price, duration, category, product_type, external_link, image_url, productId],
                function(err) {
                    if (err) reject(err);
                    else resolve();
                }
            );
        });

        req.session.success_message = 'Product updated successfully!';
        res.redirect('/admin/products');

    } catch (error) {
        console.error('Error updating product:', error);
        req.session.error_message = 'Error updating product.';
        res.redirect(`/admin/products/${req.params.id}/edit`);
    }
});

// Delete product
router.post('/products/:id/delete', requireAuth, requireSuperAdmin, async (req, res) => {
    try {
        const productId = req.params.id;

        await new Promise((resolve, reject) => {
            db.run('DELETE FROM products WHERE id = ?', [productId], function(err) {
                if (err) reject(err);
                else resolve();
            });
        });

        req.session.success_message = 'Product deleted successfully!';
        res.redirect('/admin/products');

    } catch (error) {
        console.error('Error deleting product:', error);
        req.session.error_message = 'Error deleting product.';
        res.redirect('/admin/products');
    }
});

module.exports = router;