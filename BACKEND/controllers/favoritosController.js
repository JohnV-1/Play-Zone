const FavoritoModel = require('../models/favoritoModel');

const FavoritosController = {
    async listarFavoritos(req, res) {
        res.json(await FavoritoModel.obtenerTodos(req.usuario._id));
    },

    async agregarFavorito(req, res) {
        const { juegoId } = req.body || {};
        if (typeof juegoId !== 'string' || !juegoId.trim()) {
            return res.status(400).json({ ok: false, mensaje: 'Se requiere juegoId.' });
        }

        const favoritos = await FavoritoModel.agregar(req.usuario._id, juegoId.trim());
        if (!favoritos) {
            return res.status(404).json({ ok: false, mensaje: 'El juego no existe en el catálogo.' });
        }

        res.status(201).json({ ok: true, agregado: true, favoritos });
    },

    async eliminarFavorito(req, res) {
        const favoritos = await FavoritoModel.eliminar(req.usuario._id, req.params.juegoId);
        if (!favoritos) {
            return res.status(404).json({ ok: false, mensaje: 'Ese juego no está en tus favoritos.' });
        }
        res.json({ ok: true, eliminado: true, favoritos });
    }
};

module.exports = FavoritosController;