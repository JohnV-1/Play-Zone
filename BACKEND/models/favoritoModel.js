const mongoose = require('mongoose');
const JuegoModel = require('./juegoModel');

// Un favorito liga a un usuario con un juego
const favoritoSchema = new mongoose.Schema({
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
    juego: { type: String, ref: 'Juego', required: true }
}, { timestamps: true, versionKey: false });

// Un usuario no puede tener el mismo juego dos veces en favoritos
favoritoSchema.index({ usuario: 1, juego: 1 }, { unique: true });

const Favorito = mongoose.model('Favorito', favoritoSchema);

const FavoritoModel = {
    Favorito,

    // Lista de juegos favoritos del usuario (con toda la información del juego)
    async obtenerTodos(usuarioId) {
        const favoritos = await Favorito.find({ usuario: usuarioId }).sort({ createdAt: 1 }).populate('juego');
        return favoritos.map((f) => f.juego).filter(Boolean);
    },

    // Regresa null si el juego no existe
    async agregar(usuarioId, juegoId) {
        if (!(await JuegoModel.obtenerPorId(juegoId))) return null;
        try {
            await Favorito.create({ usuario: usuarioId, juego: juegoId });
        } catch (err) {
            if (err.code !== 11000) throw err; // 11000 = ya estaba en favoritos: no pasa nada
        }
        return this.obtenerTodos(usuarioId);
    },

    // Regresa null si el juego no estaba en favoritos
    async eliminar(usuarioId, juegoId) {
        const resultado = await Favorito.deleteOne({ usuario: usuarioId, juego: juegoId });
        if (resultado.deletedCount === 0) return null;
        return this.obtenerTodos(usuarioId);
    }
};

module.exports = FavoritoModel;