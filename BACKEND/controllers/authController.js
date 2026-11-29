const PerfilModel = require('../models/perfilModel');

// Lee el header "Authorization: Bearer <token>" y busca en la BD al usuario de esa sesión.
async function obtenerSesion(req) {
    const header = req.headers.authorization || '';
    const [tipo, token] = header.split(' ');
    if (tipo !== 'Bearer' || !token) return null;

    const usuario = await PerfilModel.obtenerPorToken(token);
    return usuario ? { usuario, token } : null;
}

const AuthController = {
    // ---------- Middlewares de sesión (se usan en las rutas) ----------

    // Para rutas que SOLO funcionan con sesión iniciada (perfil, favoritos, guardar puntuación).
    async requiereSesion(req, res, next) {
        const sesion = await obtenerSesion(req);
        if (!sesion) {
            return res.status(401).json({ ok: false, mensaje: 'Debes iniciar sesión para realizar esta acción.' });
        }
        req.usuario = sesion.usuario;
        req.token = sesion.token;
        next();
    },

    // Para rutas públicas que muestran algo extra si hay sesión (ej. "tu posición" en rankings).
    async sesionOpcional(req, res, next) {
        const sesion = await obtenerSesion(req);
        req.usuario = sesion ? sesion.usuario : null;
        req.token = sesion ? sesion.token : null;
        next();
    },

    // ---------- Rutas /api/auth ----------
    async registro(req, res) {
        const { nombre, email, password } = req.body || {};

        if (!PerfilModel.esTextoValido(nombre, 3, 25)) {
            return res.status(400).json({ ok: false, mensaje: 'El nombre de usuario debe tener entre 3 y 25 caracteres.' });
        }
        if (!PerfilModel.esEmailValido(email)) {
            return res.status(400).json({ ok: false, mensaje: 'El correo electrónico no es válido.' });
        }
        if (typeof password !== 'string' || password.length < 6 || password.length > 64) {
            return res.status(400).json({ ok: false, mensaje: 'La contraseña debe tener entre 6 y 64 caracteres.' });
        }
        if (await PerfilModel.obtenerPorEmail(email)) {
            return res.status(409).json({ ok: false, mensaje: 'Ya existe una cuenta con ese correo.' });
        }
        if (await PerfilModel.nombreEnUso(nombre)) {
            return res.status(409).json({ ok: false, mensaje: 'Ese nombre de usuario ya está en uso.' });
        }

        const usuario = await PerfilModel.crear({ nombre, email, password });
        const token = await PerfilModel.crearSesion(usuario._id);
        res.status(201).json({
            ok: true,
            mensaje: '¡Cuenta creada con éxito!',
            token,
            usuario
        });
    },

    async login(req, res) {
        const { email, password } = req.body || {};
        if (!PerfilModel.esEmailValido(email) || typeof password !== 'string' || !password) {
            return res.status(400).json({ ok: false, mensaje: 'Escribe un correo válido y tu contraseña.' });
        }

        const usuario = await PerfilModel.obtenerPorEmail(email);
        if (!usuario || !PerfilModel.passwordCorrecta(password, usuario.password)) {
            return res.status(401).json({ ok: false, mensaje: 'Correo o contraseña incorrectos.' });
        }

        const token = await PerfilModel.crearSesion(usuario._id);
        res.json({
            ok: true,
            mensaje: `¡Bienvenido, ${usuario.nombre}!`,
            token,
            usuario
        });
    },

    // Usa sesionOpcional: si el token ya no existe, igual responde ok
    async logout(req, res) {
        if (req.token) {
            await PerfilModel.cerrarSesion(req.token);
        }
        res.json({ ok: true, mensaje: 'Sesión cerrada.' });
    }
};

module.exports = AuthController;