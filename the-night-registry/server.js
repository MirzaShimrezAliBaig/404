const express = require('express');
const helmet = require('helmet');
const path = require('path');
const rateLimit = require('express-rate-limit');

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      audioSrc: ["'self'", "data:", "blob:"],
      frameSrc: ["'self'"],
      connectSrc: ["'self'"]
    }
  },
  crossOriginEmbedderPolicy: false,
  frameguard: { action: 'sameorigin' }
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: 'Too many requests. Please try again later.'
});
app.use(limiter);

// Favicon
app.get('/favicon.ico', (req, res) => {
  res.type('image/svg+xml').sendFile(path.join(__dirname, 'public', 'favicon.svg'));
});
app.get('/favicon.svg', (req, res) => {
  res.type('image/svg+xml').sendFile(path.join(__dirname, 'public', 'favicon.svg'));
});

// Static files
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1d',
  etag: true
}));

// Homepage — HTTP 200
app.get('/', (req, res) => {
  res.status(200).sendFile(path.join(__dirname, 'views', 'home.html'));
});

// Judge Preview Studio — HTTP 200
app.get('/preview', (req, res) => {
  res.status(200).sendFile(path.join(__dirname, 'views', 'preview.html'));
});

// Catch-all: Custom 404 — HTTP 404
app.use((req, res) => {
  // Sanitize the pathname for safe display
  const rawPath = req.originalUrl || req.url || '/unknown';
  // Strip query strings and fragments for display, limit length
  const cleanPath = rawPath.split('?')[0].split('#')[0].substring(0, 200);
  // Escape HTML entities
  const safePath = cleanPath
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');

  // Read the 404 template and inject the path
  const fs = require('fs');
  const templatePath = path.join(__dirname, 'views', '404.html');
  
  fs.readFile(templatePath, 'utf8', (err, html) => {
    if (err) {
      res.status(404).send(`
        <html><head><title>404 — Not Found</title></head>
        <body style="font-family:sans-serif;text-align:center;padding:4rem;">
          <h1>404</h1><p>Page not found.</p>
          <a href="/">Return Home</a>
        </body></html>
      `);
      return;
    }
    // Replace placeholder with sanitized path
    const rendered = html.replace(/\{\{MISSING_PATH\}\}/g, safePath);
    res.status(404).send(rendered);
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`The Night Registry is open on port ${PORT}`);
  });
}

module.exports = app;
