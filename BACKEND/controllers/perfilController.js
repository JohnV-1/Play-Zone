const PerfilModel = require('../models/perfilModel');

const PerfilController = {
    // GET /api/perfil (requiere sesión): tu perfil completo, con correo y favoritos
    async obtenerPerfil(req, res) {
        const perfil = await PerfilModel.obtenerPublico(req.usuario._id, req.usuario._id);
        res.json({ ...perfil, email: req.usuario.email, avatares: PerfilModel.avatares });
    },

    // GET /api/perfil/:id (sesión opcional): perfil público de cualquier jugador
    async obtenerPerfilPorId(req, res) {
        const usuarioActualId = req.usuario ? req.usuario._id : null;
        const perfil = await PerfilModel.obtenerPublico(req.params.id, usuarioActualId);
        if (!perfil) {
            return res.status(404).json({ ok: false, mensaje: 'Usuario no encontrado.' });
        }
        res.json(perfil.esPropio ? { ...perfil, avatares: PerfilModel.avatares } : perfil);
    },

    // Las siguientes rutas usan AuthController.requiereSesion, así que req.usuario siempre existe.

    async actualizarPerfil(req, res) {
        const { nombre, descripcion, avatar } = req.body || {};

        if (!PerfilModel.esTextoValido(nombre, 3, 25)) {
            return res.status(400).json({ ok: false, mensaje: 'El nombre debe tener entre 3 y 25 caracteres.' });
        }
        if (descripcion !== undefined && !PerfilModel.esTextoValido(descripcion, 0, 200)) {
            return res.status(400).json({ ok: false, mensaje: 'La descripción debe ser texto de máximo 200 caracteres.' });
        }
        if (avatar !== undefined && !PerfilModel.avatares.some((opcion) => opcion.imagen === avatar)) {
            return res.status(400).json({ ok: false, mensaje: 'Elige una de las fotos de perfil disponibles.' });
        }
        if (await PerfilModel.nombreEnUso(nombre, req.usuario._id)) {
            return res.status(409).json({ ok: false, mensaje: 'Ese nombre de usuario ya está en uso.' });
        }

        const actualizado = await PerfilModel.actualizar(req.usuario._id, { nombre, descripcion, avatar });
        res.json(actualizado);
    },

    async eliminarPerfil(req, res) {
        await PerfilModel.eliminar(req.usuario._id);
        res.json({ ok: true, eliminado: true, mensaje: 'Tu cuenta fue eliminada.' });
    }
};

module.exports = PerfilController;