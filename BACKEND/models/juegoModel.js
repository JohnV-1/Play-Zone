const mongoose = require('mongoose');

// El _id de cada juego es un texto corto ('gato', 'atrapa', ...) para no cambiar las rutas ni el Frontend.
const juegoSchema = new mongoose.Schema({
    _id: { type: String, required: true, trim: true },
    orden: { type: Number, default: 0 },
    nombre: { type: String, required: [true, 'El nombre del juego es obligatorio.'], trim: true, maxlength: 50 },
    categoria: { type: String, required: true, trim: true },
    descripcion: { type: String, default: '', maxlength: 300 },
    controles: { type: String, default: '' },
    imagen: { type: String, default: '' },
    pagina: { type: String, required: true }
}, {
    versionKey: false,
    toJSON: {
        virtuals: true,
        transform: (doc, ret) => { delete ret._id; return ret; } // el Frontend recibe "id"
    }
});

const Juego = mongoose.model('Juego', juegoSchema);

const JuegoModel = {
    Juego,

    obtenerTodos() {
        return Juego.find().sort({ orden: 1, nombre: 1 });
    },

    // Regresa null si no existe
    obtenerPorId(id) {
        if (typeof id !== 'string') return null;
        return Juego.findById(id);
    }
};

module.exports = JuegoModel;