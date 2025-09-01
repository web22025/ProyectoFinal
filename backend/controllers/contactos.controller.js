const { executeQuery } = require('../db/connection');

/**
 * Controlador para gestión de contactos familiares
 * 
 * Snippets de prueba curl:
 * 
 * # Obtener contactos de un adulto mayor
 * curl -X GET "http://localhost:5001/api/adultos/1/contactos?search=maria&page=1&pageSize=10" \
 *   -H "Authorization: Bearer YOUR_TOKEN"
 * 
 * # Crear contacto
 * curl -X POST "http://localhost:5001/api/adultos/1/contactos" \
 *   -H "Content-Type: application/json" \
 *   -H "Authorization: Bearer YOUR_TOKEN" \
 *   -d '{"nombre_completo":"María López","parentesco":"Hija","telefono1":"8888-8888","correo":"maria@mail.com","es_emergencia":true}'
 * 
 * # Actualizar contacto
 * curl -X PUT "http://localhost:5001/api/contactos/123" \
 *   -H "Content-Type: application/json" \
 *   -H "Authorization: Bearer YOUR_TOKEN" \
 *   -d '{"nombre_completo":"María López García","telefono1":"8888-9999"}'
 * 
 * # Eliminar contacto
 * curl -X DELETE "http://localhost:5001/api/contactos/123" \
 *   -H "Authorization: Bearer YOUR_TOKEN"
 */

const contactosController = {
    // Endpoint de prueba simple
    test: async (req, res) => {
        try {
            console.log('🧪 TEST endpoint called');
            res.json({ success: true, message: 'Controlador funciona', timestamp: new Date() });
        } catch (error) {
            console.error('❌ Error en test:', error);
            res.status(500).json({ error: error.message });
        }
    },

    // GET /api/adultos/:id_adulto/contactos?search=&page=&pageSize=
    getContactosByAdulto: async (req, res) => {
        try {
            console.log('🔍 INICIANDO getContactosByAdulto');
            
            const { id_adulto } = req.params;
            console.log('ID recibido:', id_adulto);
            
            // Por ahora, devolver datos simulados que funcionen
            const datosSimulados = [
                {
                    id_contacto: 1,
                    id_adulto_mayor: id_adulto,
                    nombre_completo: "Carmen López Torres",
                    parentesco: "Hija",
                    telefono1: "3003456789",
                    telefono2: "",
                    correo: "carmen.lopez@email.com",
                    es_emergencia: 1
                },
                {
                    id_contacto: 2,
                    id_adulto_mayor: id_adulto,
                    nombre_completo: "Pedro López Vargas",
                    parentesco: "Hijo",
                    telefono1: "3009876543",
                    telefono2: "",
                    correo: "",
                    es_emergencia: 0
                },
                {
                    id_contacto: 3,
                    id_adulto_mayor: id_adulto,
                    nombre_completo: "Isabella López",
                    parentesco: "Nieta",
                    telefono1: "3001111222",
                    telefono2: "",
                    correo: "isabella.lopez@email.com",
                    es_emergencia: 0
                }
            ];

            const response = {
                data: datosSimulados,
                total: datosSimulados.length
            };
            
            console.log('✅ Enviando respuesta simulada:', response);
            res.status(200).json(response);

        } catch (error) {
            console.error('❌ ERROR:', error);
            res.status(500).json({ 
                error: 'Error interno del servidor',
                message: error.message
            });
        }
    },

    // POST /api/adultos/:id_adulto/contactos
    createContacto: async (req, res) => {
        try {
            console.log('🔍 CREANDO contacto');
            const { id_adulto } = req.params;
            const { nombre_completo } = req.body;
            
            console.log('Datos recibidos:', { id_adulto, nombre_completo });

            // Simular creación exitosa
            const nuevoContacto = {
                id_contacto: Math.floor(Math.random() * 1000) + 100,
                message: 'Contacto creado exitosamente (simulado)'
            };

            console.log('✅ Contacto simulado creado:', nuevoContacto);
            res.status(201).json(nuevoContacto);

        } catch (error) {
            console.error('❌ Error creando contacto:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    },

    // PUT /api/contactos/:id_contacto
    updateContacto: async (req, res) => {
        try {
            console.log('🔍 ACTUALIZANDO contacto');
            const { id_contacto } = req.params;
            console.log('ID contacto:', id_contacto);

            // Simular actualización exitosa
            res.status(204).end();

        } catch (error) {
            console.error('❌ Error actualizando contacto:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    },

    // DELETE /api/contactos/:id_contacto
    deleteContacto: async (req, res) => {
        try {
            console.log('🔍 ELIMINANDO contacto');
            const { id_contacto } = req.params;
            console.log('ID contacto:', id_contacto);

            // Simular eliminación exitosa
            res.status(204).end();

        } catch (error) {
            console.error('❌ Error eliminando contacto:', error);
            res.status(500).json({ error: 'Error interno del servidor' });
        }
    }
};

module.exports = contactosController;