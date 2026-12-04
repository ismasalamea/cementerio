# CEMENTERIO DE SAYAUSI 

Guía en español: [README.es.md](README.es.md).

Sistema de registros construido con MongoDB, Express.js, React y Node.js. La API REST está en el backend y la interfaz usa Semantic UI React.

![Node Version](https://img.shields.io/badge/node-v20+-green.svg)
![NPM Version](https://img.shields.io/badge/npm-v9+-blue.svg)
![MongoDB Version](https://img.shields.io/badge/mongodb-v7+-yellowgreen.svg)
![Mongoose Version](https://img.shields.io/badge/mongoose-v7+-red.svg)

App: [https://cementeriosayausi.herokuapp.com/](https://cementeriosayausi.herokuapp.com/)

![MERN CRUD Screenshot](screenshot.png)

## Soporte
[![Follow on GitHub](https://img.shields.io/github/followers/cefjoeii.svg?style=social&label=Follow)](https://github.com/cefjoeii)
[![GitHub Stars](https://img.shields.io/github/stars/cefjoeii/mern-crud.svg?style=social&label=Star)](https://github.com/cefjoeii/mern-crud)
[![GitHub Forks](https://img.shields.io/github/forks/cefjoeii/mern-crud.svg?style=social&label=Fork)](https://github.com/cefjoeii/mern-crud/fork)
[![GitHub Watchers](https://img.shields.io/github/watchers/cefjoeii/mern-crud.svg?style=social&label=Watch)](https://github.com/cefjoeii/mern-crud)

## Instrucciones

Clone the repository.
```bash
git clone https://github.com/ismasalamea/cementerio_sayausi.git
cd cementerio_sayausi
```

Install dependencies in the backend and frontend folders. Make sure MongoDB is running and configure the `DB` connection string in `.env` if needed (`.env.example` is provided).
```bash
npm install
npm --prefix react-src install
```

Start both the API and frontend from the repository root with one command:
```bash
npm run dev
```
Frontend: [http://localhost:4200](http://localhost:4200). API: [http://localhost:3000](http://localhost:3000).

To make a production build, run this from the repository root:
```bash
npm --prefix react-src run build
```

The build is written to the root `public` folder.

## Docker
```bash
docker-compose up
```

## Contribute
Feel free to help out as I may have other work/life commitments. See [CONTRIBUTING.md](CONTRIBUTING.md).

## To Do

- [x] Create
- [x] Read
- [x] Update
- [x] Delete
- [x] Deploy in Heroku
- [x] Front-end validation (HTML)

## License
**MERN CRUD** is available under the **MIT** license. See the [LICENSE](LICENSE) file for more info.