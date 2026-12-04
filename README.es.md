# Cementerio de Sayausí

Sistema para administrar los registros del cementerio. El backend usa Node.js, Express y MongoDB; el frontend está construido con React.

## Requisitos

- Node.js 20 o superior y npm 9 o superior.
- MongoDB disponible localmente o una URI de conexión accesible.

## Instalación

Desde la carpeta raíz del proyecto, instala las dependencias del orquestador, del backend y del frontend:

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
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

## Configuración del título

Los administradores pueden abrir **Configuración** desde el menú para actualizar el título, la dirección, el teléfono, el correo electrónico y el logo del sistema. El título y el logo aparecen en el inicio de sesión y en el menú lateral; los datos de contacto aparecen en el pie del login.

## Bóvedas, responsables y difuntos

La aplicación administra bóvedas, responsables y difuntos en colecciones independientes. Una bóveda puede asociarse a varios difuntos y cada difunto tiene un responsable.

Para revisar la migración de los registros existentes, ejecuta desde la raíz:

```bash
npm run migrate:clients
```

El comando solo muestra el resumen y los conflictos; no crea ni modifica registros. Antes de aplicar la migración, realiza un respaldo de MongoDB y revisa que el resumen no reporte conflictos. Luego ejecuta:

```bash
npm run migrate:clients -- --apply
```

La aplicación crea los registros separados, actualiza las referencias de pagos a sus bóvedas y conserva la colección `clientes` como respaldo. No ejecutes `--apply` hasta validar el respaldo y el resultado del modo de revisión.

## Compilar el frontend

```bash
npm run build
```

Los archivos de producción se generan en `backend/public`, desde donde Express sirve la aplicación.

## Docker

El proyecto también incluye una configuración de Docker Compose:

```bash
docker-compose up
```

## Estructura del proyecto

- `backend/`: servidor Express, rutas, modelos, configuración, pruebas y scripts.
- `frontend/`: aplicación React y recursos públicos.
- `.env`: configuración local de base de datos y autenticación, en la raíz.
- `package.json`: comandos para iniciar, probar y compilar ambos paquetes.
