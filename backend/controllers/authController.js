const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { executeQuery } = require('../db/connection');

const authController = {
    // Maneja el proceso de autenticación de usuarios
    login: async (req, res) => {
        try {
            const { username, password } = req.body;
            // Intentar login con credenciales proporcionadas

            if (!username || !password) {
                // Validar que se proporcionen ambas credenciales
                return res.status(400).json({
                    success: false,
                    message: 'Usuario y contraseña son requeridos'
                });
            }

            // Buscar usuario en la base de datos
            const query = 'SELECT * FROM trabajador WHERE usuario = @username';
            const result = await executeQuery(query, { username });
            // Verificar resultado de la consulta
            
            if (!result.recordset || result.recordset.length === 0) {
                // Usuario no existe en el sistema
                return res.status(401).json({
                    success: false,
                    message: 'Credenciales inválidas'
                });
            }
            
            const user = result.recordset[0];
            // Usuario encontrado, proceder con verificación
            
            // Validar contraseña usando bcrypt
            let isValidPassword = false;
            if (user.password_hash) {
                // Comparar contraseña ingresada con hash almacenado
                isValidPassword = await bcrypt.compare(password, user.password_hash);
            } else {
                // Usuario sin contraseña configurada
                return res.status(401).json({
                    success: false,
                    message: 'Usuario sin contraseña configurada'
                });
            }
            
            if (!isValidPassword) {
                // Contraseña incorrecta
                return res.status(401).json({
                    success: false,
                    message: 'Credenciales inválidas'
                });
            }

            // Crear objeto con datos del usuario para el token JWT
            const userData = {
                id: user.id,
                username: user.usuario,
                role: user.rol,
                name: `${user.nombre} ${user.apellido}`
            };

            // Generar token JWT válido por 24 horas
            const token = jwt.sign(userData, process.env.JWT_SECRET, { expiresIn: '24h' });

            res.json({
                success: true,
                message: 'Login exitoso',
                data: {
                    token,
                    user: userData
                }
            });

        } catch (error) {
            console.error('Error en login:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Valida si el token JWT es válido
    verifyToken: async (req, res) => {
        try {
            res.json({
                success: true,
                message: 'Token válido',
                data: {
                    user: req.user
                }
            });
        } catch (error) {
            console.error('Error verificando token:', error);
            res.status(500).json({
                success: false,
                message: 'Error interno del servidor'
            });
        }
    },

    // Obtiene lista de trabajadores usando vista de la base de datos
    getWorkers: async (req, res) => {
        try {
            const query = 'SELECT * FROM vista_trabajadores';
            const result = await executeQuery(query);

            res.json({
                success: true,
                message: 'Trabajadores obtenidos exitosamente',
                data: result.recordset
            });

        } catch (error) {
            console.error('Error obteniendo trabajadores:', error);
            res.status(500).json({
                success: false,
                message: 'Error obteniendo trabajadores'
            });
        }
    }
};

module.exports = authController;
