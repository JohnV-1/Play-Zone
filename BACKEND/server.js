const express = require('express');
const cors = require('cors');
const path = require('path');
// Carga las variables de BACKEND/.env (MONGO_URI) aunque se arranque con "node server.js"
try {
    process.loadEnvFile(path.join(__dirname, '.env'));
} catch {
    console.warn('No se encontró BACKEND/.env; se usarán las variables de entorno del sistema.');
}
const { conectar } = require('./database/db');

const authRoutes = require('./routes/authRoutes');
const perfilRoutes = require('./routes/perfilRoutes');
const favoritosRoutes = require('./routes/favoritosRoutes');
const juegosRoutes = require('./routes/juegosRoutes');
const rankingsRoutes = require('./routes/rankingsRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// 1. Servir la carpeta FRONTEND como archivos estáticos
app.use(express.static(path.join(__dirname, '../FRONTEND')));

// 2. Redirigir http://localhost:3000 al catálogo principal
app.get('/', (req, res) => {
    res.redirect('/views/Home.html');
});

app.get('/api/status', (req, res) => {
    res.json({ ok: true, mensaje: 'Servidor Play Zone activo' });
});

app.use('/api/auth', authRoutes);
app.use('/api/perfil', perfilRoutes);
app.use('/api/favoritos', favoritosRoutes);
app.use('/api/juegos', juegosRoutes);
app.use('/api/rankings', rankingsRoutes);

// 3. Cualquier ruta /api que no exista responde JSON (no una página HTML)
app.use('/api', (req, res) => {
    res.status(404).json({ ok: false, mensaje: `La ruta ${req.method} ${req.originalUrl} no existe.` });
});

// 4. Manejador global de errores: el Frontend siempre recibe JSON con "mensaje"
app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ ok: false, mensaje: 'Los datos enviados no son un JSON válido.' });
    }
    // Errores de MongoDB / Mongoose
    if (err.code === 11000) { // índice único: correo o nombre repetido, etc.
        const campo = Object.keys(err.keyPattern || {})[0];
        const mensajes = { email: 'Ya existe una cuenta con ese correo.', nombre: 'Ese nombre de usuario ya está en uso.' };
        return res.status(409).json({ ok: false, mensaje: mensajes[campo] || 'Ese registro ya existe.' });
    }
    if (err.name === 'ValidationError') { // no cumple las reglas del esquema
        const primero = Object.values(err.errors)[0];
        return res.status(400).json({ ok: false, mensaje: primero ? primero.message : 'Datos inválidos.' });
    }
    if (err.name === 'CastError') { // un id u otro dato con formato inválido
        return res.status(400).json({ ok: false, mensaje: 'Algún dato enviado tiene un formato inválido.' });
    }
    console.error(err);
    res.status(500).json({ ok: false, mensaje: 'Ocurrió un error en el servidor. Intenta de nuevo.' });
});

// 5. Primero se conecta a MongoDB y después se abre el servidor
conectar()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`Servidor corriendo en http://localhost:${PORT}`);
        });
    })
    .catch((err) => {
        console.error('No se pudo conectar a MongoDB:', err.message);
        process.exit(1);
    });