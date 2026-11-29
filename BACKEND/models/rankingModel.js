const mongoose = require('mongoose');
const JuegoModel = require('./juegoModel');

// Una puntuación = el récord de un usuario en un juego
const puntuacionSchema = new mongoose.Schema({
    usuario: { type: mongoose.Schema.Types.ObjectId, ref: 'Usuario', required: true },
    juego: { type: String, ref: 'Juego', required: true },
    puntuacion: {
        type: Number,
        required: true,
        min: [0, 'La puntuación no puede ser negativa.'],
        max: [100000, 'La puntuación máxima es 100000.'],
        validate: { validator: Number.isInteger, message: 'La puntuación debe ser un número entero.' }
    },
    fecha: { type: Date, default: Date.now }
}, { versionKey: false });

// Un solo récord por usuario y juego; y un índice para ordenar rápido la tabla de cada juego
puntuacionSchema.index({ usuario: 1, juego: 1 }, { unique: true });
puntuacionSchema.index({ juego: 1, puntuacion: -1 });

const Puntuacion = mongoose.model('Puntuacion', puntuacionSchema, 'puntuaciones');

function formatearFecha(fecha) {
    return new Date(fecha).toLocaleDateString('es-MX', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
    }).replace('.', '');
}

const RankingModel = {
    Puntuacion,

    // usuarioActualId puede ser null cuando no hay sesión
    async obtenerPorJuego(juegoId, usuarioActualId = null) {
        const juego = await JuegoModel.obtenerPorId(juegoId);
        if (!juego) return null;

        const registros = await Puntuacion.find({ juego: juegoId })
            .sort({ puntuacion: -1, fecha: 1 })
            .populate('usuario', 'nombre avatar');

        const tabla = registros
            .filter((item) => item.usuario) // por si el usuario ya no existe
            .map((item, indice) => ({
                posicion: indice + 1,
                usuarioId: item.usuario.id,
                nombre: item.usuario.nombre,
                avatar: item.usuario.avatar,
                puntuacion: item.puntuacion,
                fecha: formatearFecha(item.fecha),
                esUsuarioActual: usuarioActualId !== null && item.usuario.id === String(usuarioActualId)
            }));

        const registroUsuario = tabla.find((item) => item.esUsuarioActual);

        return {
            juego,
            tabla,
            mejorPuntaje: registroUsuario ? registroUsuario.puntuacion : 0,
            posicionActual: registroUsuario ? registroUsuario.posicion : null
        };
    },

    // Solo se guarda si es mejor que el récord anterior del usuario
    async registrarPuntuacion(usuarioId, juegoId, puntuacion) {
        if (!(await JuegoModel.obtenerPorId(juegoId))) return null;

        const existente = await Puntuacion.findOne({ usuario: usuarioId, juego: juegoId });

        let nuevoRecord = false;
        if (!existente) {
            await Puntuacion.create({ usuario: usuarioId, juego: juegoId, puntuacion });
            nuevoRecord = puntuacion > 0;
        } else if (puntuacion > existente.puntuacion) {
            existente.puntuacion = puntuacion;
            existente.fecha = new Date();
            await existente.save();
            nuevoRecord = true;
        }

        return {
            guardado: true,
            nuevoRecord,
            ...(await this.obtenerPorJuego(juegoId, usuarioId))
        };
    }
};

module.exports = RankingModel;