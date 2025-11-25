const express = require('express');
const session = require('express-session');
const methodOverride = require('method-override');
const path = require('path');
const db = require('./database/db');
const migrateDatabase = require('./database/migrate');

const app = express();

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));
app.use(express.static('public'));

// Serve static images from public folder
app.use('/images', express.static(path.join(__dirname, 'public/images')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'ooa-super-secret-key',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Make user data available to all templates
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.currentStore = req.session.currentStore || null;
  
  // Add success/error messages from session
  if (req.session.success_message) {
    res.locals.success_message = req.session.success_message;
    delete req.session.success_message;
  }
  if (req.session.error_message) {
    res.locals.error_message = req.session.error_message;
    delete req.session.error_message;
  }
  
  next();
});

// Add image mapping helper to res.locals
app.use((req, res, next) => {
  res.locals.getProductImage = (product) => {
    const imageMap = {
      'Jollof Rice': '/images/nigerian-jollof-rice-gourmet.jpg',
      'Egusi Soup': '/images/nigerian-egusi-soup.jpg',
      'Grilled Suya': '/images/grilled-suya-spicy.jpg',
      'Signature Massage': '/images/spa-massage-relax.jpg',
      'Organic Facial': '/images/spa-facial-treatment-luxury.jpg',
      'Manicure & Pedicure': '/images/spa-manicure.jpg',
      'Photography Suite': '/images/studio-photography-setup.jpg',
      'Podcast Room': '/images/studio-podcast-mic.jpg',
      'Co-working Space': '/images/studio-coworking-space.jpg',
      'Minimalist Beige Dress': '/images/fashion-model-minimalist-beige-dress.jpg',
      'Luxury Handbag': '/images/fashion-luxury-bag.jpg',
      'Designer Shoes': '/images/fashion-designer-shoes.jpg',
      'Wireless Headphones': '/images/tech-headphones.jpg',
      'Smart Watch': '/images/tech-smartwatch.jpg',
      'Ultra-slim Laptop': '/images/tech-laptop-workspace.jpg'
    };
    
    return imageMap[product.name] || (product.image_url || '/images/placeholder.jpg');
  };
  next();
});

// Routes
app.use('/', require('./routes/shop'));
app.use('/admin', require('./routes/admin'));
app.use('/store', require('./routes/store'));

// Home page
app.get('/', async (req, res) => {
  db.all('SELECT * FROM stores WHERE is_active = true', [], (err, stores) => {
    if (err) {
      console.error('Error fetching stores:', err);
      return res.render('pages/landing', { stores: [] });
    }
    res.render('pages/landing', { stores: stores });
  });
});
// Update the login POST route in app.js
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    
    console.log('Login attempt for:', email); // Debug log
    
    if (!email || !password) {
        return res.redirect('/login?error=Please fill in all fields');
    }

    // Check against database
    db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
        if (err) {
            console.error('Login database error:', err);
            return res.redirect('/login?error=Login failed');
        }
        
        if (user) {
            console.log('User found:', user); // Debug log
            
            // Store user in session
            req.session.user = user;
            res.locals.user = user;
            
            // Redirect based on role
            if (user.role === 'super_admin') {
                console.log('Redirecting to super admin dashboard');
                return res.redirect('/admin/dashboard');
            } else if (user.role === 'store_admin') {
                console.log('Redirecting to store admin dashboard for store:', user.store_id);
                return res.redirect(`/store/${user.store_id}/dashboard`);
            } else {
                console.log('Redirecting to home for regular user');
                return res.redirect('/');
            }
        } else {
            console.log('No user found with email:', email);
            return res.redirect('/login?error=Invalid credentials');
        }
    });
});

// Also update the login GET route to show available accounts
app.get('/login', (req, res) => {
    const error = req.query.error;
    res.render('pages/login', { 
        error: error,
        email: req.query.email 
    });
});


app.post('/login', (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.redirect('/login?error=Please fill in all fields');
  }

  // Check against database - for demo, we'll accept any password
  db.get('SELECT * FROM users WHERE email = ?', [email], (err, user) => {
    if (err) {
      console.error('Login error:', err);
      return res.redirect('/login?error=Login failed');
    }
    
    if (user) {
      req.session.user = user;
      
      // Store user in locals for templates
      res.locals.user = user;
      
      // Redirect based on role and returnTo URL
      const returnTo = req.session.returnTo || '/';
      delete req.session.returnTo;
      
      if (user.role === 'super_admin') {
        res.redirect('/admin/dashboard');
      } else if (user.role === 'store_admin') {
        // Get store information first
        db.get('SELECT * FROM stores WHERE id = ?', [user.store_id], (err, store) => {
          if (err) {
            console.error('Error fetching store:', err);
            return res.redirect('/login?error=Store not found');
          }
          
          if (store) {
            res.redirect(`/store/${user.store_id}/dashboard`);
          } else {
            res.redirect('/login?error=Store not found');
          }
        });
      } else {
        res.redirect(returnTo);
      }
    } else {
      res.redirect('/login?error=Invalid credentials');
    }
  });
});

app.get('/logout', (req, res) => {
  req.session.destroy();
  res.redirect('/');
});

// Initialize database on startup
const initDatabaseOnStartup = () => {
  console.log('Checking database migrations...');
  
  migrateDatabase()
    .then(() => {
      console.log('Database migrations completed successfully!');
    })
    .catch(err => {
      console.error('Database migrations failed:', err);
    });
};

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`OOA Multistore app running on port ${PORT}`);
  initDatabaseOnStartup();
});