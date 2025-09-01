const { executeQuery } = require('../db/connection');

const visitanteController = {
    // Obtener un visitante específico por ID
    getById: async (req, res) => {
        try {
            const { id } = req.params;
            const query = `
                SELECT 
                    id_visitante,
                    cedula,
                    nombre,
                    apellido,
                    direccion,
                    numero_de_telefono,
                    parentesco_id,
                    autorizacion,
                    adulto_mayor_codigo
                FROM visitante
                WHERE id_visitante = @id
            `;
            const result = await executeQuery(query, { id });
            
            if (result.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Visitante no encontrado'
                });
            }
            
            res.json({
                success: true,
                data: result.recordset[0]
            });
        } catch (error) {
            console.error('Error obteniendo visitante:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo visitante'
            });
        }
    },

    // Actualizar visitante
    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { 
                cedula, 
                nombre, 
                apellido, 
                direccion, 
                numero_de_telefono, 
                parentesco_id, 
                autorizacion, 
                adulto_mayor_codigo 
            } = req.body;

            const query = `
                UPDATE visitante 
                SET 
                    cedula = @cedula,
                    nombre = @nombre,
                    apellido = @apellido,
                    direccion = @direccion,
                    numero_de_telefono = @numero_de_telefono,
                    parentesco_id = @parentesco_id,
                    autorizacion = @autorizacion,
                    adulto_mayor_codigo = @adulto_mayor_codigo
                WHERE id_visitante = @id
            `;

            await executeQuery(query, { 
                id,
                cedula, 
                nombre, 
                apellido, 
                direccion, 
                numero_de_telefono, 
                parentesco_id, 
                autorizacion, 
                adulto_mayor_codigo 
            });

            res.json({
                success: true,
                message: 'Visitante actualizado exitosamente'
            });
        } catch (error) {
            console.error('Error actualizando visitante:', error);
            res.status(500).json({
                success: false,
                message: 'Error actualizando visitante'
            });
        }
    },

    // Listar visitantes (para seleccionar al registrar entrada)
    getVisitantes: async (req, res) => {
        try {
            const query = `
                SELECT 
                    id_visitante,
                    cedula,
                    nombre,
                    apellido,
                    numero_de_telefono,
                    parentesco_id,
                    autorizacion,
                    adulto_mayor_codigo
                FROM visitante
                ORDER BY nombre, apellido
            `;
            const result = await executeQuery(query);
            res.json({
                success: true,
                message: 'Visitantes obtenidos exitosamente',
                data: result.recordset
            });
        } catch (error) {
            console.error('Error listando visitantes:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo visitantes'
            });
        }
    },
    // Obtener todas las visitas
    getAll: async (req, res) => {
        try {
            const query = `
                SELECT 
                    r.id,
                    r.hora_entrada,
                    r.hora_salida,
                    r.visitante_id,
                    v.cedula,
                    v.nombre,
                    v.apellido,
                    v.direccion,
                    v.numero_de_telefono,
                    v.parentesco_id,
                    v.autorizacion,
                    v.adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_adulto,
                    p.nombre as parentesco
                FROM registro r
                JOIN visitante v ON r.visitante_id = v.id_visitante
                LEFT JOIN adulto_mayor a ON v.adulto_mayor_codigo = a.codigo
                LEFT JOIN parentesco p ON v.parentesco_id = p.id
                ORDER BY r.hora_entrada DESC
            `;
            const result = await executeQuery(query);

            res.json({
                success: true,
                message: 'Registro de visitas obtenido exitosamente',
                data: result.recordset
            });
        } catch (error) {
            console.error('Error obteniendo visitas:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo registro de visitas'
            });
        }
    },

    // Obtener visitantes por adulto mayor
    getByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            const query = `
                SELECT 
                    r.id,
                    r.hora_entrada,
                    r.hora_salida,
                    r.visitante_id,
                    v.cedula,
                    v.nombre,
                    v.apellido,
                    v.direccion,
                    v.numero_de_telefono,
                    v.parentesco_id,
                    v.autorizacion,
                    v.adulto_mayor_codigo,
                    a.nombre + ' ' + a.apellido as nombre_adulto
                FROM registro r
                JOIN visitante v ON r.visitante_id = v.id_visitante
                LEFT JOIN adulto_mayor a ON v.adulto_mayor_codigo = a.codigo
                WHERE v.adulto_mayor_codigo = @codigo_adulto 
                ORDER BY r.hora_entrada DESC
            `;
            const result = await executeQuery(query, { codigo_adulto });

            res.json({
                success: true,
                message: 'Visitas del adulto mayor obtenidas exitosamente',
                data: result.recordset
            });
        } catch (error) {
            console.error('Error obteniendo visitas por adulto:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo visitas del adulto mayor'
            });
        }
    },

    // Crear nuevo visitante
    createVisitante: async (req, res) => {
        try {
            const {
                cedula,
                nombre,
                apellido,
                direccion,
                numero_de_telefono,
                parentesco_id,
                autorizacion,
                adulto_mayor_codigo
            } = req.body;

            // Validaciones básicas
            if (!cedula || !nombre || !apellido || !parentesco_id || !adulto_mayor_codigo) {
                return res.status(400).json({
                    success: false,
                    message: 'Todos los campos obligatorios deben ser proporcionados'
                });
            }

            // Validaciones avanzadas para visitante
            if (typeof cedula !== 'string' || cedula.length < 6 || cedula.length > 15) {
                return res.status(400).json({
                    success: false,
                    message: 'La cédula debe ser un texto válido entre 6 y 15 caracteres'
                });
            }
            if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s'-]+$/.test(nombre)) {
                return res.status(400).json({
                    success: false,
                    message: 'El nombre solo puede contener letras y espacios'
                });
            }
            if (!/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s'-]+$/.test(apellido)) {
                return res.status(400).json({
                    success: false,
                    message: 'El apellido solo puede contener letras y espacios'
                });
            }
            if (numero_de_telefono && !/^\+?\d{7,15}$/.test(numero_de_telefono)) {
                return res.status(400).json({
                    success: false,
                    message: 'El número de teléfono debe ser válido (7-15 dígitos)'
                });
            }

            // Verificar que el adulto mayor existe
            const checkAdultoQuery = 'SELECT codigo FROM adulto_mayor WHERE codigo = @adulto_mayor_codigo';
            const checkAdultoResult = await executeQuery(checkAdultoQuery, { adulto_mayor_codigo });
            if (checkAdultoResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Adulto mayor no encontrado'
                });
            }

            // Verificar que el parentesco existe
            const checkParentescoQuery = 'SELECT id FROM parentesco WHERE id = @parentesco_id';
            const checkParentescoResult = await executeQuery(checkParentescoQuery, { parentesco_id });
            if (checkParentescoResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Tipo de parentesco no válido'
                });
            }

            // Validación: evitar cédulas duplicadas
            const checkCedulaQuery = 'SELECT id_visitante FROM visitante WHERE cedula = @cedula';
            const checkCedulaResult = await executeQuery(checkCedulaQuery, { cedula });
            if (checkCedulaResult.recordset.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'Ya existe un visitante registrado con esta cédula'
                });
            }

            const insertQuery = `
                INSERT INTO visitante (
                    cedula, nombre, apellido, direccion, numero_de_telefono,
                    parentesco_id, autorizacion, adulto_mayor_codigo
                ) OUTPUT INSERTED.id_visitante VALUES (
                    @cedula, @nombre, @apellido, @direccion, @numero_de_telefono,
                    @parentesco_id, @autorizacion, @adulto_mayor_codigo
                )
            `;

            const result = await executeQuery(insertQuery, {
                cedula,
                nombre,
                apellido,
                direccion: direccion || null,
                numero_de_telefono: numero_de_telefono || null,
                parentesco_id,
                autorizacion: autorizacion || 'Pendiente',
                adulto_mayor_codigo
            });

            res.status(201).json({
                success: true,
                message: 'Visitante registrado exitosamente',
                data: { id: result.recordset[0].id_visitante }
            });

        } catch (error) {
            console.error('Error creando visitante:', error);
            res.status(500).json({
                success: false,
                message: 'Error registrando visitante'
            });
        }
    },

    // Registrar entrada de visita
    registrarEntrada: async (req, res) => {
        try {
            const { visitante_id } = req.body;

            if (!visitante_id) {
                return res.status(400).json({
                    success: false,
                    message: 'ID del visitante es requerido'
                });
            }

            // Verificar que el visitante existe y está autorizado
            const checkVisitanteQuery = `
                SELECT id_visitante, autorizacion, nombre, apellido 
                FROM visitante 
                WHERE id_visitante = @visitante_id
            `;
            const checkResult = await executeQuery(checkVisitanteQuery, { visitante_id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Visitante no encontrado'
                });
            }

            const visitante = checkResult.recordset[0];
            if (visitante.autorizacion !== 'Autorizado') {
                return res.status(403).json({
                    success: false,
                    message: 'Visitante no autorizado para ingresar'
                });
            }

            // Verificar si ya tiene una visita activa (sin hora de salida)
            const visitaActivaQuery = `
                SELECT id FROM registro 
                WHERE visitante_id = @visitante_id 
                AND hora_salida IS NULL
            `;
            const visitaActivaResult = await executeQuery(visitaActivaQuery, { visitante_id });

            if (visitaActivaResult.recordset.length > 0) {
                return res.status(409).json({
                    success: false,
                    message: 'El visitante ya tiene una visita activa'
                });
            }

            // Registrar entrada
            const insertRegistroQuery = `
                INSERT INTO registro (hora_entrada, visitante_id)
                OUTPUT INSERTED.id
                VALUES (GETDATE(), @visitante_id)
            `;

            const result = await executeQuery(insertRegistroQuery, { visitante_id });

            res.status(201).json({
                success: true,
                message: `Entrada registrada para ${visitante.nombre} ${visitante.apellido}`,
                data: { 
                    registro_id: result.recordset[0].id,
                    visitante: visitante.nombre + ' ' + visitante.apellido,
                    hora_entrada: new Date()
                }
            });

        } catch (error) {
            console.error('Error registrando entrada:', error);
            res.status(500).json({
                success: false,
                message: 'Error registrando entrada de visita'
            });
        }
    },

    // Registrar salida de visita
    registrarSalida: async (req, res) => {
        try {
            const { registro_id } = req.body;

            if (!registro_id) {
                return res.status(400).json({
                    success: false,
                    message: 'ID del registro es requerido'
                });
            }

            // Verificar que el registro existe y no tiene hora de salida
            const checkRegistroQuery = `
                SELECT r.id, r.hora_entrada, v.nombre, v.apellido
                FROM registro r
                JOIN visitante v ON r.visitante_id = v.id_visitante
                WHERE r.id = @registro_id AND r.hora_salida IS NULL
            `;
            const checkResult = await executeQuery(checkRegistroQuery, { registro_id });

            if (checkResult.recordset.length === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Registro no encontrado o ya tiene hora de salida'
                });
            }

            const registro = checkResult.recordset[0];

            // Actualizar hora de salida
            const updateQuery = `
                UPDATE registro 
                SET hora_salida = GETDATE()
                WHERE id = @registro_id
            `;

            await executeQuery(updateQuery, { registro_id });

            res.json({
                success: true,
                message: `Salida registrada para ${registro.nombre} ${registro.apellido}`,
                data: { 
                    registro_id,
                    visitante: registro.nombre + ' ' + registro.apellido,
                    hora_salida: new Date()
                }
            });

        } catch (error) {
            console.error('Error registrando salida:', error);
            res.status(500).json({
                success: false,
                message: 'Error registrando salida de visita'
            });
        }
    },

    // Obtener visitas activas (sin hora de salida)
    getVisitasActivas: async (req, res) => {
        try {
            const query = `
                SELECT 
                    r.id as registro_id,
                    r.hora_entrada,
                    v.nombre + ' ' + v.apellido as nombre_visitante,
                    v.cedula,
                    v.numero_de_telefono,
                    p.nombre as parentesco,
                    v.adulto_mayor_codigo
                FROM registro r
                JOIN visitante v ON r.visitante_id = v.id_visitante
                JOIN parentesco p ON v.parentesco_id = p.id
                WHERE r.hora_salida IS NULL
                ORDER BY r.hora_entrada DESC
            `;
            const result = await executeQuery(query);

            res.json({
                success: true,
                message: 'Visitas activas obtenidas exitosamente',
                data: result.recordset
            });

        } catch (error) {
            console.error('Error obteniendo visitas activas:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo visitas activas'
            });
        }
    },

    // Obtener parentescos disponibles
    getParentescos: async (req, res) => {
        try {
            const query = 'SELECT * FROM parentesco ORDER BY nombre';
            const result = await executeQuery(query);

            res.json({
                success: true,
                message: 'Parentescos obtenidos exitosamente',
                data: result.recordset
            });

        } catch (error) {
            console.error('Error obteniendo parentescos:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo parentescos'
            });
        }
    },

    // Actualizar autorización de visitante
    updateAutorizacion: async (req, res) => {
        try {
            const { id } = req.params;
            const { autorizacion } = req.body;

            if (!autorizacion || !['Autorizado', 'No Autorizado', 'Pendiente'].includes(autorizacion)) {
                return res.status(400).json({
                    success: false,
                    message: 'Estado de autorización inválido'
                });
            }

            const updateQuery = `
                UPDATE visitante 
                SET autorizacion = @autorizacion
                WHERE id_visitante = @id
            `;

            const result = await executeQuery(updateQuery, { id, autorizacion });

            if (result.rowsAffected[0] === 0) {
                return res.status(404).json({
                    success: false,
                    message: 'Visitante no encontrado'
                });
            }

            res.json({
                success: true,
                message: 'Autorización actualizada exitosamente'
            });

        } catch (error) {
            console.error('Error actualizando autorización:', error);
            res.status(500).json({
                success: false,
                message: 'Error actualizando autorización'
            });
        }
    }
};

module.exports = visitanteController;
