const db = require('./database/db');

// Authentication middleware
const requireAuth = (req, res, next) => {
    console.log('requireAuth check - Session user:', req.session.user);
    
    if (!req.session.user) {
        console.log('No user in session, redirecting to login');
        req.session.returnTo = req.originalUrl;
        return res.redirect('/login');
    }
    console.log('User authenticated:', req.session.user.email);
    next();
};

const requireSuperAdmin = (req, res, next) => {
    console.log('requireSuperAdmin check - User role:', req.session.user?.role);
    
    if (req.session.user && req.session.user.role === 'super_admin') {
        return next();
    }
    console.log('Super admin access denied');
    return res.status(403).send("Access Denied: Super Admin Only");
};

const requireStoreAdmin = (req, res, next) => {
    const user = req.session.user;
    const storeId = req.params.storeId;
    
    console.log('requireStoreAdmin check - User:', user?.email, 'Store ID:', storeId);
    
    if (!user) {
        req.session.returnTo = req.originalUrl;
        return res.redirect('/login');
    }

    // Check if store exists
    db.get('SELECT * FROM stores WHERE id = ?', [storeId], (err, store) => {
        if (err) {
            console.error('Error checking store:', err);
            return res.status(500).send('Server error');
        }

        if (!store) {
            console.log('Store not found:', storeId);
            return res.status(404).send('Store not found');
        }

        const isSuper = user.role === 'super_admin';
        const isStoreAdmin = user.role === 'store_admin' && parseInt(user.store_id) === parseInt(storeId);

        console.log('Access check - isSuper:', isSuper, 'isStoreAdmin:', isStoreAdmin);

        if (isSuper || isStoreAdmin) {
            res.locals.currentStore = store;
            req.session.currentStore = store;
            console.log('Store admin access granted');
            return next();
        }
        
        console.log('Store admin access denied');
        return res.status(403).send("Access Denied: You don't have permission to access this store's admin panel.");
    });
};

// Set current store in session
const setCurrentStore = async (req, res, next) => {
    const storeSlug = req.params.storeSlug;
    if (storeSlug) {
        db.get('SELECT * FROM stores WHERE slug = ? AND is_active = true', [storeSlug], (err, store) => {
            if (err) {
                console.error('Error setting current store:', err);
                return next();
            }
            
            if (store) {
                req.session.currentStore = store;
                res.locals.currentStore = store;
            }
            next();
        });
    } else {
        next();
    }
};

module.exports = {
    requireAuth,
    requireSuperAdmin,
    requireStoreAdmin,
    setCurrentStore
};