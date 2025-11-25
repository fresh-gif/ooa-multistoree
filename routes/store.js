const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { requireAuth, requireStoreAdmin } = require('../middleware');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure multer for store admin image uploads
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
        cb(null, 'store-' + req.params.storeId + '-' + uniqueSuffix + path.extname(file.originalname));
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

// Store admin dashboard
router.get('/:storeId/dashboard', requireAuth, requireStoreAdmin, async (req, res) => {
    try {
        const storeId = req.params.storeId;
        const store = res.locals.currentStore;

        if (!store) {
            return res.status(404).send('Store not found');
        }

        const products = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM products WHERE store_id = ? ORDER BY created_at DESC', [storeId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const appointments = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM appointments WHERE store_id = ? ORDER BY created_at DESC LIMIT 10', [storeId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const orders = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM orders WHERE store_id = ? ORDER BY created_at DESC LIMIT 10', [storeId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const totalRevenue = orders.reduce((sum, order) => sum + parseFloat(order.total_amount || 0), 0);

        res.render('pages/store-admin-dashboard', {
            store: store,
            products: products,
            appointments: appointments,
            orders: orders,
            totalRevenue: totalRevenue,
            success_message: req.session.success_message,
            error_message: req.session.error_message
        });

        delete req.session.success_message;
        delete req.session.error_message;

    } catch (error) {
        console.error('Error loading store dashboard:', error);
        res.status(500).send('Server error');
    }
});

// Store products management
router.get('/:storeId/products', requireAuth, requireStoreAdmin, (req, res) => {
    const storeId = req.params.storeId;

    db.all('SELECT * FROM products WHERE store_id = ? ORDER BY created_at DESC', [storeId], (err, products) => {
        if (err) {
            console.error('Error fetching products:', err);
            return res.status(500).send('Server error');
        }

        db.get('SELECT * FROM stores WHERE id = ?', [storeId], (err, store) => {
            if (err) {
                console.error('Error fetching store:', err);
                return res.status(500).send('Server error');
            }

            res.render('pages/store-products', {
                store: store,
                products: products,
                success_message: req.session.success_message,
                error_message: req.session.error_message
            });

            delete req.session.success_message;
            delete req.session.error_message;
        });
    });
});

// Add product form for store admin
router.get('/:storeId/products/new', requireAuth, requireStoreAdmin, (req, res) => {
    const storeId = req.params.storeId;

    db.get('SELECT * FROM stores WHERE id = ?', [storeId], (err, store) => {
        if (err) {
            console.error('Error fetching store:', err);
            return res.status(500).send('Server error');
        }

        res.render('pages/store-product-form', {
            store: store,
            product: null,
            success_message: req.session.success_message,
            error_message: req.session.error_message
        });

        delete req.session.success_message;
        delete req.session.error_message;
    });
});

// Create product for store
router.post('/:storeId/products', requireAuth, requireStoreAdmin, upload.single('image_url'), async (req, res) => {
    try {
        const storeId = req.params.storeId;
        const { name, description, price, duration, category, product_type, external_link } = req.body;
        
        let image_url = null;
        if (req.file) {
            image_url = '/images/uploads/' + req.file.filename;
        }

        await new Promise((resolve, reject) => {
            db.run(
                `INSERT INTO products (store_id, name, description, price, duration, category, product_type, external_link, image_url) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [storeId, name, description, price, duration, category, product_type, external_link, image_url],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });

        req.session.success_message = 'Product added successfully!';
        res.redirect(`/store/${storeId}/products`);

    } catch (error) {
        console.error('Error creating product:', error);
        req.session.error_message = 'Error adding product.';
        res.redirect(`/store/${storeId}/products/new`);
    }
});

// Edit product form for store admin
router.get('/:storeId/products/:productId/edit', requireAuth, requireStoreAdmin, (req, res) => {
    const storeId = req.params.storeId;
    const productId = req.params.productId;

    db.get('SELECT * FROM products WHERE id = ? AND store_id = ?', [productId, storeId], (err, product) => {
        if (err) {
            console.error('Error fetching product:', err);
            return res.status(500).send('Server error');
        }

        if (!product) {
            return res.status(404).send('Product not found');
        }

        db.get('SELECT * FROM stores WHERE id = ?', [storeId], (err, store) => {
            if (err) {
                console.error('Error fetching store:', err);
                return res.status(500).send('Server error');
            }

            res.render('pages/store-product-form', {
                store: store,
                product: product,
                success_message: req.session.success_message,
                error_message: req.session.error_message
            });

            delete req.session.success_message;
            delete req.session.error_message;
        });
    });
});

// Update product for store
router.post('/:storeId/products/:productId', requireAuth, requireStoreAdmin, upload.single('image_url'), async (req, res) => {
    try {
        const storeId = req.params.storeId;
        const productId = req.params.productId;
        const { name, description, price, duration, category, product_type, external_link } = req.body;

        const currentProduct = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM products WHERE id = ? AND store_id = ?', [productId, storeId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!currentProduct) {
            req.session.error_message = 'Product not found.';
            return res.redirect(`/store/${storeId}/products`);
        }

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
                `UPDATE products SET name = ?, description = ?, price = ?, duration = ?, category = ?, product_type = ?, external_link = ?, image_url = ? 
                 WHERE id = ? AND store_id = ?`,
                [name, description, price, duration, category, product_type, external_link, image_url, productId, storeId],
                function(err) {
                    if (err) reject(err);
                    else resolve();
                }
            );
        });

        req.session.success_message = 'Product updated successfully!';
        res.redirect(`/store/${storeId}/products`);

    } catch (error) {
        console.error('Error updating product:', error);
        req.session.error_message = 'Error updating product.';
        res.redirect(`/store/${storeId}/products/${req.params.productId}/edit`);
    }
});

// Delete product for store
router.post('/:storeId/products/:productId/delete', requireAuth, requireStoreAdmin, async (req, res) => {
    try {
        const storeId = req.params.storeId;
        const productId = req.params.productId;

        await new Promise((resolve, reject) => {
            db.run('DELETE FROM products WHERE id = ? AND store_id = ?', [productId, storeId], function(err) {
                if (err) reject(err);
                else resolve();
            });
        });

        req.session.success_message = 'Product deleted successfully!';
        res.redirect(`/store/${storeId}/products`);

    } catch (error) {
        console.error('Error deleting product:', error);
        req.session.error_message = 'Error deleting product.';
        res.redirect(`/store/${storeId}/products`);
    }
});

module.exports = router;