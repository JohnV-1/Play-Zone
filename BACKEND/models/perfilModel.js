const crypto = require('crypto');
const mongoose = require('mongoose');
const JuegoModel = require('./juegoModel');
const FavoritoModel = require('./favoritoModel');
const RankingModel = require('./rankingModel');

const AVATAR_DEFAULT = 'https://cdn-icons-png.flaticon.com/512/3135/3135768.png';
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ---------- Validaciones (reglas de los datos del usuario) ----------

// Revisa que el valor sea texto y que, sin espacios al inicio y final,
// tenga entre min y max caracteres.
function esTextoValido(valor, min, max) {
    if (typeof valor !== 'string') return false;
    const largo = valor.trim().length;
    return largo >= min && largo <= max;
}

function esEmailValido(valor) {
    return typeof valor === 'string' && REGEX_EMAIL.test(valor.trim());
}

// ---------- Contraseñas ----------
// Nunca se guarda la contraseña tal cual: se guarda "sal:hash" calculado con scrypt (incluido en Node).
function cifrarPassword(password) {
    const sal = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, sal, 64).toString('hex');
    return `${sal}:${hash}`;
}

function passwordCorrecta(password, guardada) {
    const [sal, hash] = String(guardada).split(':');
    if (!sal || !hash) return false;
    const calculado = crypto.scryptSync(password, sal, 64);
    return crypto.timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

// ---------- Esquemas ----------
const usuarioSchema = new mongoose.Schema({
    nombre: {
        type: String,
        required: [true, 'El nombre de usuario es obligatorio.'],
        trim: true,
        minlength: [3, 'El nombre debe tener entre 3 y 25 caracteres.'],
        maxlength: [25, 'El nombre debe tener entre 3 y 25 caracteres.']
    },
    email: {
        type: String,
        required: [true, 'El correo es obligatorio.'],
        trim: true,
        lowercase: true,
        match: [REGEX_EMAIL, 'El correo electrónico no es válido.']
    },
    password: { type: String, required: true, select: false }, // select:false = no se lee salvo que se pida
    descripcion: { type: String, trim: true, maxlength: [200, 'La descripción puede tener máximo 200 caracteres.'], default: '' },
    avatar: { type: String, default: AVATAR_DEFAULT }
}, {
    timestamps: true,
    versionKey: false,
    toJSON: {
        virtuals: true,
        // Lo que recibe el Frontend: "id" en lugar de "_id" y nunca la contraseña
        transform: (doc, ret) => { delete ret._id; delete ret.password; return ret; }
    }
});

// Correo único y nombre único (sin importar mayúsculas/minúsculas ni acentos)
usuarioSchema.index({ email: 1 }, { unique: true });
usuarioSchema.index({ nombre: 1 }, { unique: true, collation: { locale: 'es', strength: 1 } });

// Cada inicio de sesión guarda un token. MongoDB borra solo las sesiones con más de 7 días (índice TTL).
const sesionSchema = new mongoose.Schema({
    token: { type: String, required: true, unique: true },
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
    creada: { type: Date, default: Date.now, expires: '7d' }
}, { versionKey: false });

const Usuario = mongoose.model('Usuario', usuarioSchema);
const Sesion = mongoose.model('Sesion', sesionSchema, 'sesiones');

const PerfilModel = {
    avatares: [
        { nombre: 'Clásico', imagen: AVATAR_DEFAULT },
        { nombre: 'Luna', imagen: 'https://cdn-icons-png.flaticon.com/512/4140/4140047.png' },
        { nombre: 'RetroMax', imagen: 'https://cdn-icons-png.flaticon.com/512/4140/4140037.png' },
        { nombre: 'Astro', imagen: 'https://cdn-icons-png.flaticon.com/512/4140/4140051.png' }
    ],
    Usuario,
    Sesion,
    esTextoValido,
    esEmailValido,
    passwordCorrecta,

    // Regresa null si el id no tiene formato de Mongo o si no existe
    obtenerPorId(id) {
        if (!mongoose.isValidObjectId(id)) return null;
        return Usuario.findById(id);
    },

    // Datos públicos de un jugador (sin correo ni contraseña), sus favoritos y sus récords.
    // usuarioActualId es el usuario con sesión (o null) para saber si es su propio perfil.
    async obtenerPublico(id, usuarioActualId = null) {
        const usuario = await this.obtenerPorId(id);
        if (!usuario) return null;

        const [favoritos, juegos, marcas] = await Promise.all([
            FavoritoModel.obtenerTodos(usuario._id),
            JuegoModel.obtenerTodos(),
            RankingModel.Puntuacion.find({ usuario: usuario._id })
        ]);

        return {
            id: usuario.id,
            nombre: usuario.nombre,
            descripcion: usuario.descripcion,
            avatar: usuario.avatar,
            esPropio: usuarioActualId !== null && usuario.id === String(usuarioActualId),
            favoritos,
            puntajes: juegos.map((juego) => {
                const marca = marcas.find((p) => p.juego === juego.id);
                return { juego: juego.nombre, puntos: marca ? marca.puntuacion : null };
            })
        };
    },

    // Incluye la contraseña cifrada porque se usa en el login
    obtenerPorEmail(email) {
        return Usuario.findOne({ email: email.trim().toLowerCase() }).select('+password');
    },

    async nombreEnUso(nombre, excluirId = null) {
        const filtro = { nombre: nombre.trim() };
        if (excluirId) filtro._id = { $ne: excluirId };
        return Boolean(await Usuario.exists(filtro).collation({ locale: 'es', strength: 1 }));
    },

    crear({ nombre, email, password, descripcion, avatar }) {
        return Usuario.create({
            nombre,
            email,
            password: cifrarPassword(password),
            descripcion,
            avatar
        });
    },

    actualizar(id, { nombre, descripcion, avatar }) {
        const cambios = { nombre: nombre.trim() };
        if (descripcion !== undefined) cambios.descripcion = descripcion.trim();
        if (avatar !== undefined) cambios.avatar = avatar;
        // runValidators: aplica las reglas del esquema también al actualizar
        return Usuario.findByIdAndUpdate(id, cambios, { returnDocument: 'after', runValidators: true });
    },

    // Borra al usuario y todo lo que le pertenece
    async eliminar(id) {
        await Promise.all([
            FavoritoModel.Favorito.deleteMany({ usuario: id }),
            RankingModel.Puntuacion.deleteMany({ usuario: id }),
            Sesion.deleteMany({ usuario: id })
        ]);
        const resultado = await Usuario.deleteOne({ _id: id });
        return resultado.deletedCount > 0;
    },

    // ---------- Sesiones ----------
    async crearSesion(usuarioId) {
        const token = crypto.randomUUID();
        await Sesion.create({ token, usuario: usuarioId });
        return token;
    },

    async obtenerPorToken(token) {
        const sesion = await Sesion.findOne({ token }).populate('usuario');
        return sesion ? sesion.usuario : null;
    },

    cerrarSesion(token) {
        return Sesion.deleteOne({ token });
    }
};

module.exports = PerfilModel;