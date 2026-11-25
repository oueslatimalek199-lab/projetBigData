require('dotenv').config();
const path = require('path');
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors(), express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/students', require('./routes/students'));
app.use('/api/dashboards', require('./routes/dashboards'));
app.use('/api/portal', require('./routes/portal'));
app.use('/api/admin', require('./routes/admin'));

// Sert le site React (copié dans /public par le Dockerfile) et gère les pages comme /previsions
app.use(express.static(path.join(__dirname, 'public')));
app.use((req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

mongoose.connect(process.env.MONGO_URI).then(() =>
  app.listen(process.env.PORT || 5000, () => console.log('API prête'))
);