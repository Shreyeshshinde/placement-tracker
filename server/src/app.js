const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');

const env = require('./config/env');
const { success } = require('./utils/apiResponse');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json({ limit: '100kb' }));
if (env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.get('/api/health', (req, res) => success(res, 200, 'OK', { status: 'up' }));

// Feature routes (auth, applications, rounds, dashboard) are mounted here in later tasks.

app.use(notFound);
app.use(errorHandler);

module.exports = app;
