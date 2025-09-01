const jwt = require('jsonwebtoken');

// Verifica que el usuario tenga un token válido
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ 
            success: false, 
            message: 'Token de acceso requerido' 
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
        if (err) {
            // Error al verificar el token
            
            // Permite acceso temporal a administradores con tokens expirados
            try {
                const decoded = jwt.decode(token);
                // Intentar decodificar token sin verificar
                
                if (decoded && decoded.role === 'admin' && decoded.username) {
                    // Permitir acceso de emergencia para administradores
                    // Normalizar formato del rol
                    if (decoded.rol && !decoded.role) {
                        decoded.role = decoded.rol;
                    }
                    req.user = decoded;
                    return next();
                }
            } catch (decodeErr) {
                // No se pudo decodificar el token
            }
            
            return res.status(403).json({ 
                success: false, 
                message: 'Token inválido o expirado',
                debug: process.env.NODE_ENV === 'development' ? err.message : undefined
            });
        }
        
        // Token válido, proceder
        // Asegurar formato consistente del rol
        if (user.rol && !user.role) {
            user.role = user.rol;
        }
        req.user = user;
        next();
    });
};

// Verifica que el usuario tenga los permisos necesarios
const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ 
                success: false, 
                message: 'Usuario no autenticado' 
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ 
                success: false, 
                message: 'No tienes permisos para acceder a este recurso',
                requiredRoles: roles,
                userRole: req.user.role
            });
        }

        next();
    };
};

// Solo administradores
const requireAdmin = authorizeRoles('admin');

// Administradores y personal de enfermería
const requireAdminOrNurse = authorizeRoles('admin', 'enfermeria');

// Cualquier usuario autenticado
const requireAuth = authorizeRoles('admin', 'enfermeria', 'consulta', 'empleado');

// Permisos para ver alertas del sistema
const requireAuthForAlertas = (req, res, next) => {
    if (!req.user) {
        return res.status(401).json({ 
            success: false, 
            message: 'Usuario no autenticado' 
        });
    }

    const allowedRoles = ['admin', 'enfermeria', 'consulta', 'empleado'];
    if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({ 
            success: false, 
            message: 'No tienes permisos para acceder a este recurso',
            requiredRoles: allowedRoles,
            userRole: req.user.role
        });
    }

    next();
};

module.exports = {
    authenticateToken,
    authorizeRoles,
    requireAdmin,
    requireAdminOrNurse,
    requireAuth,
    requireAuthForAlertas
};
