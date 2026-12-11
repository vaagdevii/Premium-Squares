const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { env } = require('./config/env');
const apiRoutes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { LOCAL_UPLOAD_ROOT } = require('./services/storage');

const app = express();

app.disable('x-powered-by');
// Behind a hosting provider's proxy the visitor's address arrives in a
// header; rate limiting needs the real one.
if (env.isProduction) app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Requests without an Origin header (server-side rendering, curl,
      // health checks) are not cross-site browser requests.
      if (!origin || env.frontendUrls.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
  })
);
app.use(express.json({ limit: '200kb' }));
app.use(cookieParser());

// Images saved by the local storage provider. They are shown on the
// frontend, which is a different origin, so cross-origin embedding is allowed.
app.use(
  '/uploads',
  express.static(LOCAL_UPLOAD_ROOT, {
    index: false,
    dotfiles: 'deny',
    maxAge: env.isProduction ? '30d' : 0,
    setHeaders(res) {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('X-Content-Type-Options', 'nosniff');
    }
  })
);

app.use('/api', apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
