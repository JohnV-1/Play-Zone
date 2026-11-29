const JuegoModel = require('../models/juegoModel');

const JuegosController = {
    async listarJuegos(req, res) {
        res.json(await JuegoModel.obtenerTodos());
    },

    async obtenerJuego(req, res) {
        const juego = await JuegoModel.obtenerPorId(req.params.id);
        if (!juego) {
            return res.status(404).json({ ok: false, mensaje: 'Juego no encontrado.' });
        }
        res.json(juego);
    }
};

module.exports = JuegosController;