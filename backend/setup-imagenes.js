// Script para crear la tabla de imágenes
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { initializeDatabase } = require('./db/connection');

const createImagenesTable = async () => {
    try {
        console.log('🔧 Conectando a la base de datos...');
        const pool = await initializeDatabase();
        
        console.log('📋 Verificando si la tabla "imagenes" existe...');
        
        // Verificar si la tabla existe
        const checkTableQuery = `
            SELECT COUNT(*) as count 
            FROM INFORMATION_SCHEMA.TABLES 
            WHERE TABLE_NAME = 'imagenes'
        `;
        
        const tableExists = await pool.request().query(checkTableQuery);
        
        if (tableExists.recordset[0].count > 0) {
            console.log('✅ La tabla "imagenes" ya existe');
            return;
        }
        
        console.log('🏗️ Creando tabla "imagenes"...');
        
        // Crear la tabla
        const createTableQuery = `
            CREATE TABLE imagenes (
                id INT IDENTITY(1,1) PRIMARY KEY,
                nombre NVARCHAR(100) NOT NULL,
                descripcion NVARCHAR(255) NULL,
                imagen NTEXT NOT NULL,
                mime NVARCHAR(50) NOT NULL,
                fecha_creacion DATETIME2 DEFAULT GETDATE(),
                fecha_actualizacion DATETIME2 DEFAULT GETDATE()
            );
        `;
        
        await pool.request().query(createTableQuery);
        console.log('✅ Tabla "imagenes" creada exitosamente');
        
        // Crear índices
        console.log('🔍 Creando índices...');
        
        const createIndexes = [
            'CREATE INDEX IX_imagenes_nombre ON imagenes (nombre);',
            'CREATE INDEX IX_imagenes_fecha_creacion ON imagenes (fecha_creacion DESC);'
        ];
        
        for (const indexQuery of createIndexes) {
            await pool.request().query(indexQuery);
        }
        console.log('✅ Índices creados exitosamente');
        
        // Crear trigger para actualizar fecha_actualizacion
        console.log('⚙️ Creando trigger para fecha_actualizacion...');
        
        const createTriggerQuery = `
            CREATE TRIGGER tr_imagenes_update
            ON imagenes
            AFTER UPDATE
            AS
            BEGIN
                UPDATE imagenes 
                SET fecha_actualizacion = GETDATE()
                WHERE id IN (SELECT DISTINCT id FROM inserted)
            END
        `;
        
        await pool.request().query(createTriggerQuery);
        console.log('✅ Trigger creado exitosamente');
        
        console.log('🎉 Configuración de tabla de imágenes completada');
        
    } catch (error) {
        console.error('❌ Error creando la tabla de imágenes:', error);
        throw error;
    }
};

// Ejecutar el script si se llama directamente
if (require.main === module) {
    createImagenesTable()
        .then(() => {
            console.log('✅ Script completado exitosamente');
            process.exit(0);
        })
        .catch((error) => {
            console.error('❌ Error en el script:', error);
            process.exit(1);
        });
}

module.exports = { createImagenesTable };
