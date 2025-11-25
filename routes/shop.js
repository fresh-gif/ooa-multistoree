const express = require('express');
const router = express.Router();
const db = require('../database/db');
const { setCurrentStore } = require('../middleware');

// Apply store context to all store routes
router.use('/:storeSlug', setCurrentStore);

// Individual store home pages
router.get('/:storeSlug', async (req, res) => {
    try {
        const store = res.locals.currentStore;
        if (!store) {
            return res.status(404).send('Store not found');
        }

        // Get products for this store
        db.all(
            'SELECT * FROM products WHERE store_id = ? AND is_active = true',
            [store.id],
            (err, products) => {
                if (err) {
                    console.error('Error fetching products:', err);
                    return res.status(500).send('Server error');
                }

                // Pass all necessary data to the template
                res.render('pages/store-home', {
                    store: store,
                    products: products,
                    success_message: req.session.success_message,
                    error_message: req.session.error_message
                });

                // Clear session messages after displaying
                if (req.session.success_message) {
                    delete req.session.success_message;
                }
                if (req.session.error_message) {
                    delete req.session.error_message;
                }
            }
        );
    } catch (error) {
        console.error('Error loading store:', error);
        res.status(500).send('Server error');
    }
});

// Booking page for spa and studio
router.get('/:storeSlug/book', async (req, res) => {
    try {
        const store = res.locals.currentStore;
        if (!store) {
            return res.status(404).send('Store not found');
        }

        // Get services for booking
        db.all(
            'SELECT * FROM products WHERE store_id = ? AND is_active = true',
            [store.id],
            (err, services) => {
                if (err) {
                    console.error('Error fetching services:', err);
                    return res.status(500).send('Server error');
                }

                res.render('pages/book', { 
                    store: store,
                    services: services,
                    success_message: req.session.success_message,
                    error_message: req.session.error_message
                });

                // Clear session messages after displaying
                if (req.session.success_message) {
                    delete req.session.success_message;
                }
                if (req.session.error_message) {
                    delete req.session.error_message;
                }
            }
        );
    } catch (error) {
        console.error('Error loading booking page:', error);
        res.status(500).send('Server error');
    }
});

// Handle appointment booking (Spa & Studio)
router.post('/:storeSlug/book-appointment', async (req, res) => {
    try {
        const store = res.locals.currentStore;
        if (!store) {
            return res.status(404).send('Store not found');
        }

        const { name, email, phone, service_type, appointment_date, appointment_time, duration, notes } = req.body;

        // Validate required fields
        if (!name || !email || !phone || !service_type || !appointment_date || !appointment_time) {
            req.session.error_message = 'Please fill in all required fields.';
            return res.redirect(`/${store.slug}/book`);
        }

        db.run(
            `INSERT INTO appointments (store_id, user_name, user_email, user_phone, service_type, appointment_date, appointment_time, duration, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [store.id, name, email, phone, service_type, appointment_date, appointment_time, duration || 60, notes || ''],
            function(err) {
                if (err) {
                    console.error('Error creating appointment:', err);
                    req.session.error_message = 'Error submitting appointment. Please try again.';
                    return res.redirect(`/${store.slug}/book`);
                }

                req.session.success_message = 'Appointment booked successfully! We will contact you to confirm.';
                res.redirect(`/${store.slug}/book`);
            }
        );
    } catch (error) {
        console.error('Error creating appointment:', error);
        req.session.error_message = 'Error submitting appointment. Please try again.';
        res.redirect(`/${req.params.storeSlug}/book`);
    }
});

// Handle restaurant table booking
router.post('/:storeSlug/book', async (req, res) => {
    try {
        const store = res.locals.currentStore;
        if (!store) {
            return res.status(404).send('Store not found');
        }

        const { first_name, last_name, email, booking_date, booking_time, guests } = req.body;

        // Validate required fields
        if (!first_name || !last_name || !email || !booking_date || !booking_time || !guests) {
            req.session.error_message = 'Please fill in all required fields.';
            return res.redirect(`/${store.slug}/book`);
        }

        // For restaurant, we'll store it in appointments table as well for consistency
        db.run(
            `INSERT INTO appointments (store_id, user_name, user_email, service_type, appointment_date, appointment_time, duration, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                store.id, 
                `${first_name} ${last_name}`, 
                email, 
                'Table Reservation', 
                booking_date, 
                booking_time, 
                120, // 2 hours default for restaurant
                `Table for ${guests} guests`
            ],
            function(err) {
                if (err) {
                    console.error('Error creating booking:', err);
                    req.session.error_message = 'Error submitting booking. Please try again.';
                    return res.redirect(`/${store.slug}/book`);
                }

                req.session.success_message = 'Table booked successfully! You will receive a confirmation email.';
                res.redirect(`/${store.slug}/book`);
            }
        );
    } catch (error) {
        console.error('Error creating booking:', error);
        req.session.error_message = 'Error submitting booking. Please try again.';
        res.redirect(`/${req.params.storeSlug}/book`);
    }
});

// Handle orders (Restaurant & Fashion)
router.post('/:storeSlug/order', async (req, res) => {
    try {
        const store = res.locals.currentStore;
        if (!store) {
            return res.status(404).send('Store not found');
        }

        const { name, email, phone, address, items, total_amount, payment_method } = req.body;

        // Validate required fields
        if (!name || !email || !items || !total_amount) {
            req.session.error_message = 'Please fill in all required fields.';
            return res.redirect(`/${store.slug}`);
        }

        db.run(
            `INSERT INTO orders (store_id, user_name, user_email, user_phone, user_address, items, total_amount, payment_method)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [store.id, name, email, phone || '', address || '', items, total_amount, payment_method || 'online'],
            function(err) {
                if (err) {
                    console.error('Error creating order:', err);
                    req.session.error_message = 'Error processing order. Please try again.';
                    return res.redirect(`/${store.slug}`);
                }

                req.session.success_message = 'Order placed successfully! You will receive a confirmation email.';
                res.redirect(`/${store.slug}`);
            }
        );
    } catch (error) {
        console.error('Error creating order:', error);
        req.session.error_message = 'Error processing order. Please try again.';
        res.redirect(`/${req.params.storeSlug}`);
    }
});

// Simple cart endpoint for tech store
router.get('/:storeSlug/cart', async (req, res) => {
    try {
        const store = res.locals.currentStore;
        if (!store) {
            return res.status(404).send('Store not found');
        }

        if (store.slug !== 'tech') {
            return res.redirect(`/${store.slug}`);
        }

        // Get cart items from query string or session
        const cartItems = req.query.items ? JSON.parse(decodeURIComponent(req.query.items)) : [];
        
        if (cartItems.length === 0) {
            return res.render('pages/cart', {
                store: store,
                cartItems: [],
                total: 0,
                success_message: req.session.success_message,
                error_message: req.session.error_message
            });
        }

        // Get product details for cart items
        const placeholders = cartItems.map(() => '?').join(',');
        db.all(
            `SELECT * FROM products WHERE id IN (${placeholders})`,
            cartItems,
            (err, products) => {
                if (err) {
                    console.error('Error fetching cart products:', err);
                    return res.status(500).send('Server error');
                }

                const total = products.reduce((sum, product) => sum + parseFloat(product.price), 0);

                res.render('pages/cart', {
                    store: store,
                    cartItems: products,
                    total: total,
                    success_message: req.session.success_message,
                    error_message: req.session.error_message
                });

                // Clear session messages after displaying
                if (req.session.success_message) {
                    delete req.session.success_message;
                }
                if (req.session.error_message) {
                    delete req.session.error_message;
                }
            }
        );
    } catch (error) {
        console.error('Error loading cart:', error);
        res.status(500).send('Server error');
    }
});

module.exports = router;