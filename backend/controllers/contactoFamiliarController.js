const { executeQuery } = require('../db/connection');

const contactoFamiliarController = {
    // Obtener todos los contactos familiares
    getAll: async (req, res) => {
        try {
            const query = 'SELECT * FROM contacto_familiar ORDER BY nombre, apellido';
            const result = await executeQuery(query);
            res.json({ success: true, data: result.recordset });
        } catch (error) {
            console.error('Error obteniendo contactos familiares:', error);
            res.status(500).json({ success: false, message: 'Error obteniendo contactos familiares' });
        }
    },
    // Obtener contactos por adulto mayor
    getByAdulto: async (req, res) => {
        try {
            const { codigo_adulto } = req.params;
            const query = 'SELECT * FROM contacto_familiar WHERE adulto_mayor_codigo = @codigo_adulto ORDER BY nombre, apellido';
            const result = await executeQuery(query, { codigo_adulto });
            res.json({ success: true, data: result.recordset });
        } catch (error) {
            console.error('Error obteniendo contactos por adulto:', error);
            res.status(500).json({ success: false, message: 'Error obteniendo contactos del adulto mayor' });
        }
    },
    // Crear contacto
    create: async (req, res) => {
        try {
            const { nombre, apellido, telefono, parentesco, adulto_mayor_codigo, cedula } = req.body;
            // Validaciones avanzadas para contacto familiar
            if (!cedula || typeof cedula !== 'string' || cedula.length < 6 || cedula.length > 15) {
                return res.status(400).json({ success: false, message: 'La cédula debe ser un texto válido entre 6 y 15 caracteres' });
            }
            if (!nombre || !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s'-]+$/.test(nombre)) {
                return res.status(400).json({ success: false, message: 'El nombre solo puede contener letras y espacios' });
            }
            if (!apellido || !/^[a-zA-ZáéíóúÁÉÍÓÚñÑ\s'-]+$/.test(apellido)) {
                return res.status(400).json({ success: false, message: 'El apellido solo puede contener letras y espacios' });
            }
            if (telefono && !/^\+?\d{7,15}$/.test(telefono)) {
                return res.status(400).json({ success: false, message: 'El número de teléfono debe ser válido (7-15 dígitos)' });
            }
            // Validar que no exista un contacto duplicado para el mismo adulto y cédula
            const checkContactoQuery = `SELECT id_contacto FROM contacto_familiar WHERE adulto_mayor_codigo = @adulto_mayor_codigo AND cedula = @cedula`;
            const checkContactoResult = await executeQuery(checkContactoQuery, { adulto_mayor_codigo, cedula });
            if (checkContactoResult.recordset.length > 0) {
                return res.status(409).json({ success: false, message: 'Ya existe un contacto familiar con esta cédula para este adulto mayor' });
            }
            const insertQuery = `INSERT INTO contacto_familiar (nombre, apellido, telefono, parentesco, adulto_mayor_codigo, cedula) OUTPUT INSERTED.id_contacto VALUES (@nombre, @apellido, @telefono, @parentesco, @adulto_mayor_codigo, @cedula)`;
            const result = await executeQuery(insertQuery, { nombre, apellido, telefono, parentesco, adulto_mayor_codigo, cedula });
            res.status(201).json({ success: true, data: { id: result.recordset[0].id_contacto } });
        } catch (error) {
            console.error('Error creando contacto:', error);
            res.status(500).json({ success: false, message: 'Error creando contacto familiar' });
        }
    },
    // Actualizar contacto
    update: async (req, res) => {
        try {
            const { id } = req.params;
            const { nombre, apellido, telefono, parentesco } = req.body;
            const updateQuery = `UPDATE contacto_familiar SET nombre = @nombre, apellido = @apellido, telefono = @telefono, parentesco = @parentesco WHERE id_contacto = @id`;
            await executeQuery(updateQuery, { id, nombre, apellido, telefono, parentesco });
            res.json({ success: true, message: 'Contacto actualizado' });
        } catch (error) {
            console.error('Error actualizando contacto:', error);
            res.status(500).json({ success: false, message: 'Error actualizando contacto familiar' });
        }
    },
    // Eliminar contacto
    delete: async (req, res) => {
        try {
            const { id } = req.params;
            const deleteQuery = 'DELETE FROM contacto_familiar WHERE id_contacto = @id';
            await executeQuery(deleteQuery, { id });
            res.json({ success: true, message: 'Contacto eliminado' });
        } catch (error) {
            console.error('Error eliminando contacto:', error);
            res.status(500).json({ success: false, message: 'Error eliminando contacto familiar' });
        }
    }
};

module.exports = contactoFamiliarController;
