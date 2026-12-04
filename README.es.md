# Cementerio de Sayausí

Sistema para administrar los registros del cementerio. El backend usa Node.js, Express y MongoDB; el frontend está construido con React.

## Requisitos

- Node.js 20 o superior y npm 9 o superior.
- MongoDB disponible localmente o una URI de conexión accesible.

## Instalación

Desde la carpeta raíz del proyecto, instala las dependencias de ambos paquetes:

```bash
npm install
npm --prefix react-src install
```

Configura la conexión a MongoDB en `.env`. Puedes crear ese archivo a partir de `.env.example` si aún no existe:

```bash
test -f .env || cp .env.example .env
```

En `.env`, define `DB` con tu URI de MongoDB. El valor predeterminado del backend es `mongodb://127.0.0.1:27017/mern-crud`. No subas el archivo `.env` al repositorio.

Configura `JWT_SECRET` con una clave aleatoria larga y completa `ADMIN_NOMBRE`, `ADMIN_APELLIDO`, `ADMIN_CORREO`, `ADMIN_USUARIO` y `ADMIN_PASSWORD` para aprovisionar la primera cuenta administradora. La contraseña inicial debe tener al menos 8 caracteres. Luego, desde la raíz, ejecuta una sola vez:

```bash
npm run create-admin
```

El comando crea un administrador o promueve la cuenta existente indicada por `ADMIN_USUARIO`. Después puedes borrar las variables `ADMIN_*` de `.env`. No existe registro público: los administradores crean y administran las demás cuentas desde la aplicación.

## Iniciar la aplicación

Con MongoDB en ejecución, desde la raíz ejecuta:

```bash
npm run dev
```

Este comando inicia conjuntamente el backend y el frontend. Si uno de los procesos termina, el otro también se detiene.

- Aplicación web: [http://localhost:4200](http://localhost:4200)
- API REST: [http://localhost:3000](http://localhost:3000)

Presiona `Ctrl+C` para detener ambos procesos.

El login entrega una sesión temporal y guarda las contraseñas nuevas con hash. Las contraseñas antiguas en texto claro se convierten automáticamente a hash al iniciar sesión correctamente por primera vez. En producción, configura `JWT_SECRET` con un valor privado y seguro.

## Administración de usuarios

Después de iniciar sesión como administrador, selecciona **Usuarios** para listar, crear, editar, activar/desactivar o eliminar cuentas. Las contraseñas nunca se muestran; al editar, déjalas vacías para conservarlas. El sistema impide eliminar la propia cuenta o dejar la aplicación sin un administrador activo.

## Compilar el frontend

```bash
npm --prefix react-src run build
```

Los archivos de producción se generan en la carpeta `public` de la raíz.

## Docker

El proyecto también incluye una configuración de Docker Compose:

```bash
docker-compose up
```

## Estructura principal

- `server.js`: servidor Express y montaje de las rutas.
- `routes/`: endpoints REST para clientes, pagos y usuarios.
- `models/`: modelos de MongoDB/Mongoose.
- `react-src/`: aplicación React.
- `config/db.js`: carga `DB` desde el entorno o usa MongoDB local como alternativa.
