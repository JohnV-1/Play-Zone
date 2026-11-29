# Play-Zone
Nuestro proyecto consiste en el desarrollo de una plataforma web interactiva de
videojuegos casuales (inspirada en conceptos híbridos de portales tipo Friv y
launchers minimalistas como Steam). La aplicación permite a los usuarios
registrarse, iniciar sesión de forma segura, explorar un catálogo de juegos
web, jugarlos directamente desde la plataforma, guardar sus juegos favoritos,
competir en las clasificaciones y gestionar su perfil de usuario.

# Tecnologías
* **Frontend:** HTML, Bootstrap 5.3 y JavaScript (`fetch` para las llamadas al servidor)
* **Backend:** Node.js con Express 5
* **Base de datos:** MongoDB Atlas con Mongoose

# Estructura del Proyecto
```
Play Zone/
├── BACKEND/
│   ├── controllers/        # Lógica de cada ruta (auth, perfil, favoritos, juegos, rankings)
│   ├── database/           # Conexión con MongoDB y datos iniciales (db.js)
│   ├── models/             # Esquemas de Mongoose y consultas a la base de datos
│   ├── node_modules/       # (Se genera automáticamente con npm install)
│   ├── routes/             # Rutas del API (/api/...)
│   ├── .env                # Cadena de conexión a MongoDB (no se sube a GitHub)
│   ├── package.json        # Dependencias del proyecto
│   ├── package-lock.json
│   └── server.js           # Archivo principal del servidor
├── FRONTEND/
│   ├── assets/             # Estilos e imágenes
│   ├── controllers/        # JavaScript de cada pantalla
│   └── views/              # Archivos HTML (pantallas y juegos)
└── README.md
```

# Guía de Instalación y Ejecución
Requisitos: Node.js 20.19 o mayor (revisa tu versión con `node --version`) y una cuenta de MongoDB Atlas.

* Clonar el repositorio
    - git clone https://github.com/JohnV-1/Play-Zone.git
    - cd Play-Zone/BACKEND
* Instalar las dependencias
    - npm install
* Crear el archivo `.env` dentro de la carpeta `BACKEND` con la cadena de conexión de MongoDB Atlas:
    ```
    MONGO_URI=mongodb+srv://USUARIO:CONTRASEÑA@cluster0.xxxxx.mongodb.net/PlayZone
    ```
    - La cadena se obtiene en Atlas desde **Connect → Drivers**.
    - En Atlas, en **Network Access**, tu IP debe estar permitida.
    - El archivo `.env` está en `.gitignore`; no lo subas al repositorio porque contiene la contraseña.
* Iniciar el servidor
    - node server.js<br>
Se recomienda correr el servidor con nodemon:<br>
    - npx nodemon server.js<br>
De esta manera no se tiene que volver a correr el servidor con cada cambio<br>

Si la conexión es correcta, la consola muestra `¡Conectado exitosamente a MongoDB!` y
`Servidor corriendo en http://localhost:3000`.

# Cómo usar el proyecto
Con el servidor corriendo, abre **http://localhost:3000** en el navegador. El servidor muestra
directamente el catálogo (`Home.html`). Bootstrap y algunas imágenes se cargan desde internet.

La primera vez que el servidor se conecta a una base de datos vacía, carga los juegos y estos usuarios
de prueba (contraseña `123456` para todos):

| Usuario | Correo |
| --- | --- |
| David | david@playzone.com |
| John | john@p.com |
| Luna | luna@playzone.com |
| RetroMax | retromax@playzone.com |
| Astro | astro@playzone.com |

También puedes crear tu propia cuenta desde **Registrarse**.

Pantallas:
- **Login y Registro:** inicio de sesión y creación de cuenta.
- **Catálogo (Home):** lista de juegos con búsqueda por nombre y filtro por categoría.
- **Detalle:** información del juego, agregar a favoritos y reseñas.
- **Perfil:** ver y editar tu perfil, tus favoritos y récords, y eliminar tu cuenta.
- **Clasificaciones:** ranking de cada juego; al hacer clic en un jugador se abre su perfil.

# Juegos disponibles
| Juego | Archivo | Cómo se juega |
| --- | --- | --- |
| Gato Jump | `FRONTEND/views/Game_01.html` | Salta los obstáculos con Espacio, W, flecha arriba o tocando la pantalla |
| Atrapa la estrella | `FRONTEND/views/Game_02.html` | Haz clic en la estrella tantas veces como puedas en 20 segundos |
| Esquiva bloques | `FRONTEND/views/Game_03.html` | Cambia de carril con las flechas para evitar los bloques rojos |
| Gato Snake | `FRONTEND/views/Game_04.html` | Guía a la serpiente con flechas, WASD o deslizando el dedo; come para crecer |

Los juegos se pueden jugar sin iniciar sesión. Con sesión iniciada, tu récord se guarda en la base de
datos y apareces en las clasificaciones; como invitado, el récord solo se guarda en tu navegador.
