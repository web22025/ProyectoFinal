const { initializeDatabase, executeQuery } = require('./db/connection');

const corregirCaracteres = (texto) => {
    if (!texto) return texto;
    
    return texto
        .replace(/Ã¡/g, 'á')
        .replace(/Ã©/g, 'é')
        .replace(/Ã­/g, 'í')
        .replace(/Ã³/g, 'ó')
        .replace(/Ãº/g, 'ú')
        .replace(/Ã±/g, 'ñ')
        .replace(/Ã /g, 'à')
        .replace(/Ã¨/g, 'è')
        .replace(/Ã¬/g, 'ì')
        .replace(/Ã²/g, 'ò')
        .replace(/Ã¹/g, 'ù')
        .replace(/Ã‡/g, 'Ç')
        .replace(/Ã€/g, 'À')
        .replace(/ÃŸ/g, 'ß');
};

const fixVisitantes = async () => {
    try {
        await initializeDatabase();
        console.log('🔧 Iniciando corrección de caracteres en visitantes...');
        
        // Obtener visitantes con caracteres mal codificados
        const result = await executeQuery(`
            SELECT id_visitante, nombre, apellido 
            FROM visitante 
            WHERE nombre LIKE '%Ã%' OR apellido LIKE '%Ã%'
            ORDER BY id_visitante
        `);
        
        console.log(`📋 Encontrados ${result.recordset.length} visitantes para corregir:`);
        
        for (const visitante of result.recordset) {
            const nombreCorregido = corregirCaracteres(visitante.nombre);
            const apellidoCorregido = corregirCaracteres(visitante.apellido);
            
            console.log(`🔄 ID ${visitante.id_visitante}:`);
            console.log(`   Antes: ${visitante.nombre} ${visitante.apellido}`);
            console.log(`   Después: ${nombreCorregido} ${apellidoCorregido}`);
            
            // Actualizar en la base de datos
            await executeQuery(`
                UPDATE visitante 
                SET nombre = @nombre, apellido = @apellido 
                WHERE id_visitante = @id
            `, {
                id: visitante.id_visitante,
                nombre: nombreCorregido,
                apellido: apellidoCorregido
            });
            
            console.log(`   ✅ Actualizado`);
        }
        
        console.log('\n🎉 Corrección completada exitosamente');
        process.exit(0);
        
    } catch (error) {
        console.error('❌ Error durante la corrección:', error);
        process.exit(1);
    }
};

// Ejecutar el script
fixVisitantes();
