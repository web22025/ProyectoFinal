const sql = require('mssql');

const config = {
    server: process.env.DB_SERVER || 'localhost',
    database: process.env.DB_DATABASE || 'CentroAdultoMayores1',
    user: process.env.DB_USER || 'user_admin',
    password: process.env.DB_PASSWORD || 'Admin123!',
    port: parseInt(process.env.DB_PORT) || 1433,
    options: {
        encrypt: false, // Desactivado para desarrollo local
        trustServerCertificate: true,
        enableArithAbort: true,
        requestTimeout: 30000,
        connectionTimeout: 30000
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    }
};

let poolPromise;

const initializeDatabase = async () => {
    try {
        if (!poolPromise) {
            poolPromise = new sql.ConnectionPool(config);
            const pool = await poolPromise.connect();
            // Conexión establecida correctamente
            return pool;
        }
        return poolPromise;
    } catch (error) {
        // Error al conectar con SQL Server
        process.exit(1);
    }
};

const getPool = () => {
    if (!poolPromise) {
        throw new Error('Necesitas inicializar la base de datos primero');
    }
    return poolPromise;
};

// Ejecuta consultas SQL de forma segura con parámetros
const executeQuery = async (query, inputs = {}) => {
    try {
        const pool = await getPool();
        const request = pool.request();
        
        // Añadir parámetros de forma segura para evitar inyecciones SQL
        Object.keys(inputs).forEach(key => {
            request.input(key, inputs[key]);
        });
        
        const result = await request.query(query);
        return result;
    } catch (error) {
        console.error('Error ejecutando query:', error);
        throw error;
    }
};

// Cierra la conexión cuando la aplicación termina
const closeConnection = async () => {
    try {
        if (poolPromise) {
            await poolPromise.close();
            // Conexión cerrada correctamente
        }
    } catch (error) {
        console.error('Error cerrando conexión:', error);
    }
};

module.exports = {
    sql,
    initializeDatabase,
    getPool,
    executeQuery,
    closeConnection
};
