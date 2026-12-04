FROM node:latest

WORKDIR /usr/src/app

RUN npm install -g nodemon

COPY package.json package-lock.json ./
COPY backend/package.json backend/package-lock.json ./backend/
COPY frontend/package.json frontend/package-lock.json ./frontend/
RUN npm ci \
  && npm --prefix backend ci \
  && npm --prefix frontend ci

COPY . /usr/src/app

EXPOSE 3000 4200
