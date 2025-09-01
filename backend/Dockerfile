# Dockerfile para el backend
FROM node:18-alpine

# Crear directorio de trabajo
WORKDIR /app

# Copiar package.json y package-lock.json
COPY package*.json ./

# Instalar dependencias
RUN npm install

# Copiar el código fuente
COPY . .

# Crear directorio para uploads
RUN mkdir -p uploads

# Exponer el puerto
EXPOSE 5001

# Comando para ejecutar en desarrollo
CMD ["npm", "run", "dev"]
