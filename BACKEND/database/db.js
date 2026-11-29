// Conexión con MongoDB Atlas (Mongoose) y carga de los datos iniciales.
// La cadena de conexión NO se escribe aquí: se lee de la variable MONGO_URI del archivo BACKEND/.env
// (ese archivo está en .gitignore para que la contraseña no se suba a GitHub).

const mongoose = require('mongoose');
const JuegoModel = require('../models/juegoModel');
const PerfilModel = require('../models/perfilModel');
const FavoritoModel = require('../models/favoritoModel');
const RankingModel = require('../models/rankingModel');

// ---------- Datos iniciales ----------
// Los juegos se sincronizan cada vez que arranca el servidor (si agregas uno aquí, aparece en la BD).
const juegosIniciales = [
    {
        _id: 'gato',
        orden: 1,
        nombre: 'Gato Jump',
        categoria: 'Arcade',
        descripcion: 'Salta los obstáculos y consigue tu mejor puntuación.',
        controles: 'Espacio, W, flecha arriba o toque en la pantalla.',
        imagen: '../assets/imagenes/Juego1.png',
        pagina: 'Game_01.html'
    },
    {
        _id: 'atrapa',
        orden: 2,
        nombre: 'Atrapa la estrella',
        categoria: 'Arcade',
        descripcion: 'Atrapa la estrella tantas veces como puedas en 20 segundos.',
        controles: 'Clic o toque sobre la estrella.',
        imagen: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect width='400' height='300' fill='%23131825'/><text x='50%25' y='54%25' font-size='110' text-anchor='middle' dominant-baseline='middle' fill='%23facc15'>★</text></svg>",
        pagina: 'Game_02.html'
    },
    {
        _id: 'esquiva',
        orden: 3,
        nombre: 'Esquiva bloques',
        categoria: 'Arcade',
        descripcion: 'Cambia de carril para evitar los bloques rojos.',
        controles: 'Flechas izquierda y derecha o botones en pantalla.',
        imagen: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect width='400' height='300' fill='%23131825'/><text x='50%25' y='54%25' font-size='85' text-anchor='middle' dominant-baseline='middle' fill='%239361ff'>▲ ▣</text></svg>",
        pagina: 'Game_03.html'
    },
    {
        _id: 'snake',
        orden: 4,
        nombre: 'Gato Snake',
        categoria: 'Arcade',
        descripcion: 'Guía a la serpiente, come para crecer y no choques con las paredes ni contigo mismo.',
        controles: 'Flechas, WASD, deslizar el dedo o botones en pantalla.',
        imagen: "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 400 300'><rect width='400' height='300' fill='%23131825'/><text x='50%25' y='54%25' font-size='70' text-anchor='middle' dominant-baseline='middle' fill='%239361ff'>■■■<tspan fill='%23facc15'>●</tspan></text></svg>",
        pagina: 'Game_04.html'
    }
];

// Usuarios de prueba: solo se crean si la colección de usuarios está vacía.
// La contraseña se guarda cifrada (ver cifrarPassword en perfilModel.js).
const usuariosIniciales = [
    { nombre: 'David', email: 'david@playzone.com', password: '123456', descripcion: 'Me gustan los juegos casuales y mejorar mis récords.' },
    { nombre: 'John', email: 'john@p.com', password: '123456', descripcion: 'Holaaaaaa' },
    { nombre: 'Luna', email: 'luna@playzone.com', password: '123456', descripcion: 'Especialista en reflejos rápidos y estrellas fugaces.', avatar: 'https://cdn-icons-png.flaticon.com/512/4140/4140047.png' },
    { nombre: 'RetroMax', email: 'retromax@playzone.com', password: '123456', descripcion: 'Fanático de los clásicos arcade de los 80 y 90.', avatar: 'https://cdn-icons-png.flaticon.com/512/4140/4140037.png' },
    { nombre: 'Astro', email: 'astro@playzone.com', password: '123456', descripcion: 'Explorando cada minijuego de Play Zone.', avatar: 'https://cdn-icons-png.flaticon.com/512/4140/4140051.png' }
];

// Favoritos y puntuaciones de los usuarios de prueba (se ligan por correo)
const favoritosIniciales = [
    ['david@playzone.com', 'gato'],
    ['john@p.com', 'gato'], ['john@p.com', 'atrapa'],
    ['luna@playzone.com', 'atrapa'], ['luna@playzone.com', 'esquiva'],
    ['retromax@playzone.com', 'gato'], ['retromax@playzone.com', 'esquiva'],
    ['astro@playzone.com', 'esquiva']
];

const puntuacionesIniciales = [
    ['john@p.com', 'gato', 420, '2026-11-18'], ['luna@playzone.com', 'gato', 310, '2026-11-19'],
    ['david@playzone.com', 'gato', 250, '2026-11-20'], ['retromax@playzone.com', 'gato', 180, '2026-11-21'],
    ['luna@playzone.com', 'atrapa', 240, '2026-11-19'], ['david@playzone.com', 'atrapa', 190, '2026-11-20'],
    ['astro@playzone.com', 'atrapa', 150, '2026-11-21'], ['john@p.com', 'atrapa', 120, '2026-11-21'],
    ['david@playzone.com', 'esquiva', 350, '2026-11-20'], ['retromax@playzone.com', 'esquiva', 290, '2026-11-20'],
    ['john@p.com', 'esquiva', 210, '2026-11-21'], ['astro@playzone.com', 'esquiva', 140, '2026-11-22']
];

async function cargarDatosIniciales() {
    // 1) Juegos: inserta los que falten y actualiza los que cambiaron (upsert por su _id)
    await JuegoModel.Juego.bulkWrite(juegosIniciales.map((juego) => ({
        updateOne: { filter: { _id: juego._id }, update: { $set: juego }, upsert: true }
    })));

    // 2) Usuarios de prueba, favoritos y puntuaciones: solo la primera vez
    if (await PerfilModel.Usuario.countDocuments() > 0) return;

    const idPorCorreo = {};
    for (const datos of usuariosIniciales) {
        const usuario = await PerfilModel.crear(datos);
        idPorCorreo[usuario.email] = usuario._id;
    }

    await FavoritoModel.Favorito.insertMany(
        favoritosIniciales.map(([email, juego]) => ({ usuario: idPorCorreo[email], juego }))
    );
    await RankingModel.Puntuacion.insertMany(
        puntuacionesIniciales.map(([email, juego, puntuacion, fecha]) => ({
            usuario: idPorCorreo[email], juego, puntuacion, fecha: new Date(fecha + 'T12:00:00')
        }))
    );
    console.log('Datos iniciales cargados: usuarios de prueba, favoritos y puntuaciones.');
}

// Conecta con la BD, crea los índices (correo y nombre únicos, etc.) y carga los datos iniciales.
async function conectar() {
    const mongoConnection = process.env.MONGO_URI;
    if (!mongoConnection) {
        throw new Error('Falta la variable MONGO_URI. Crea el archivo BACKEND/.env con tu cadena de conexión de Atlas.');
    }

    const db = mongoose.connection;
    db.on('connecting', () => {
        console.log('Conectando a MongoDB...');
        console.log(mongoose.connection.readyState); // State 2: Connecting
    });
    db.on('connected', () => {
        console.log('¡Conectado exitosamente a MongoDB!');
        console.log(mongoose.connection.readyState); // State 1: Connected
    });
    db.on('disconnected', () => console.log('Se perdió la conexión con MongoDB.'));
    db.on('error', (err) => console.error('Error de MongoDB:', err.message));

    await mongoose.connect(mongoConnection);
    await mongoose.connection.syncIndexes();
    await cargarDatosIniciales();
}

module.exports = { conectar };