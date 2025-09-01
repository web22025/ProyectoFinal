// Configurar variables de entorno desde el archivo .env
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

// Importar funciones de base de datos y rutas de la API
const { initializeDatabase, closeConnection } = require('./db/connection');
const routes = require('./routes/api');

const app = express();
const PORT = process.env.PORT || 5001;

// Configurar medidas de seguridad y procesamiento de requests
app.use(helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: false
}));
app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));
if (process.env.NODE_ENV !== 'production') {
    app.use(morgan('dev'));
}
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Añadir marca de tiempo a cada petición para log y seguimiento
app.use((req, res, next) => {
    req.requestTime = new Date().toISOString();
    next();
});

// Registrar todas las rutas bajo el prefijo /api
app.use('/api', routes);

// Endpoint principal que muestra información de la API
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: 'API Centro de Adultos Mayores',
        version: '1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
            auth: '/api/auth',
            adultosMayores: '/api/adultos-mayores',
            medicamentos: '/api/medicamentos',
            visitas: '/api/visitas',
            pagos: '/api/pagos',
            trabajadores: '/api/trabajadores',
            roles: '/api/roles',
            auditoria: '/api/auditoria',
            health: '/api/health'
        }
    });
});

// Manejo centralizado de errores no capturados
app.use((error, req, res, next) => {
    console.error('Error no manejado:', error);
    res.status(error.status || 500).json({
        success: false,
        message: error.message || 'Error interno del servidor',
        ...(process.env.NODE_ENV !== 'production' && { stack: error.stack })
    });
});

// Responder 404 para rutas no definidas
app.use('*', (req, res) => {
    res.status(404).json({
        success: false,
        message: 'Endpoint no encontrado',
        path: req.originalUrl,
        method: req.method,
        availableEndpoints: [
            'GET /',
            'POST /api/auth/login',
            'GET /api/health',
            'GET /api/adultos-mayores',
            'GET /api/medicamentos',
            'GET /api/visitas',
            'GET /api/pagos',
            'GET /api/trabajadores',
            'GET /api/roles',
            'GET /api/auditoria'
        ]
    });
});

// Inicializar el servidor con conexión a base de datos
const startServer = async () => {
    try {
        await initializeDatabase();
        const server = app.listen(PORT, () => {
            console.log('==========================================');
            console.log('🚀 SERVIDOR INICIADO EXITOSAMENTE');
            console.log('==========================================');
            console.log(`📍 Puerto: ${PORT}`);
            console.log(`🌐 URL: http://localhost:${PORT}`);
            console.log(`🗄️  Base de datos: ${process.env.DB_DATABASE}`);
            console.log(`🔧 Entorno: ${process.env.NODE_ENV || 'development'}`);
            console.log('==========================================');
            console.log('📋 Endpoints disponibles:');
            console.log('   • GET  /api/health');
            console.log('   • POST /api/auth/login');
            console.log('   • GET  /api/adultos-mayores');
            console.log('   • GET  /api/medicamentos');
            console.log('   • GET  /api/visitas');
            console.log('   • GET  /api/pagos');
            console.log('   • GET  /api/trabajadores');
            console.log('   • GET  /api/roles');
            console.log('   • GET  /api/auditoria');
            console.log('==========================================');
        });
        
        // Configurar cierre limpio del servidor
        const gracefulShutdown = async (signal) => {
            console.log(`\n🛑 Recibida señal ${signal}, cerrando servidor...`);
            server.close(async () => {
                console.log('✅ Servidor HTTP cerrado');
                await closeConnection();
                console.log('👋 Proceso terminado exitosamente');
                process.exit(0);
            });
        };
        
        process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
        process.on('SIGINT', () => gracefulShutdown('SIGINT'));
    } catch (error) {
        console.error('❌ Error iniciando el servidor:', error);
        process.exit(1);
    }
};

// Manejar errores que no fueron capturados
process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Rechazo no manejado en:', promise, 'razón:', reason);
});
process.on('uncaughtException', (error) => {
    console.error('❌ Excepción no capturada:', error);
    process.exit(1);
});

startServer();
module.exports = app;
