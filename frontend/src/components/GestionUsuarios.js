import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { trabajadorService } from '../services/trabajadorService';
import { rolesService } from '../services/rolesService';

const GestionUsuarios = () => {
    const { user, hasRole } = useAuth();
    const [trabajadores, setTrabajadores] = useState([]);
    const [roles, setRoles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    
    // Estados para modales
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [selectedTrabajador, setSelectedTrabajador] = useState(null);
    
    // Formulario
    const [formData, setFormData] = useState({
        nombre: '',
        apellido: '',
        usuario: '',
        email: '',
        telefono: '',
        direccion: '',
        roles_id: '',
        rutas_id: 1, // Por defecto
        password: ''
    });

    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    // Solo administradores pueden acceder
    const canAccess = hasRole('admin');

    useEffect(() => {
        if (canAccess) {
            loadData();
        }
    }, [canAccess]);

    const loadData = async () => {
        try {
            setLoading(true);
            setError(null);
            
            const [trabajadoresRes, rolesRes] = await Promise.all([
                trabajadorService.getAll(),
                trabajadorService.getRoles()
            ]);

            if (trabajadoresRes.success) {
                setTrabajadores(trabajadoresRes.data.trabajadores || trabajadoresRes.data);
            }
            
            if (rolesRes.success) {
                setRoles(rolesRes.data || []);
            }

        } catch (error) {
            console.error('Error cargando datos:', error);
            setError('Error cargando los datos del sistema');
        } finally {
            setLoading(false);
        }
    };

    const getRoleInfo = (roleId) => {
        const role = roles.find(r => r.id === roleId);
        return role || { nombre: 'Desconocido', descripcion: '' };
    };

    const getRoleBadgeClass = (roleName) => {
        switch (roleName?.toLowerCase()) {
            case 'admin':
            case 'administrador': 
                return 'bg-danger';
            case 'enfermeria':
            case 'enfermería': 
                return 'bg-warning';
            case 'consulta': 
                return 'bg-info';
            default: 
                return 'bg-secondary';
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handlePasswordChange = (e) => {
        const { name, value } = e.target;
        setPasswordData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const resetForm = () => {
        setFormData({
            nombre: '',
            apellido: '',
            usuario: '',
            email: '',
            telefono: '',
            direccion: '',
            roles_id: '',
            rutas_id: 1,
            password: ''
        });
        setSelectedTrabajador(null);
    };

    const resetPasswordForm = () => {
        setPasswordData({
            currentPassword: '',
            newPassword: '',
            confirmPassword: ''
        });
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        
        try {
            const response = await trabajadorService.create(formData);
            if (response.success) {
                alert('Trabajador creado exitosamente');
                setShowCreateModal(false);
                resetForm();
                loadData();
            } else {
                alert('Error: ' + response.message);
            }
        } catch (error) {
            console.error('Error creando trabajador:', error);
            alert('Error creando el trabajador');
        }
    };

    const handleUpdate = async (e) => {
        e.preventDefault();
        
        try {
            const { password, ...updateData } = formData; // Remover password del update
            const response = await trabajadorService.update(selectedTrabajador.id, updateData);
            if (response.success) {
                alert('Trabajador actualizado exitosamente');
                setShowEditModal(false);
                resetForm();
                loadData();
            } else {
                alert('Error: ' + response.message);
            }
        } catch (error) {
            console.error('Error actualizando trabajador:', error);
            alert('Error actualizando el trabajador');
        }
    };

    const handleDelete = async (trabajador) => {
        if (trabajador.id === user?.id) {
            alert('No puedes eliminar tu propio usuario');
            return;
        }

        if (window.confirm(`¿Estás seguro de que deseas eliminar al trabajador ${trabajador.nombre} ${trabajador.apellido}?`)) {
            try {
                const response = await trabajadorService.delete(trabajador.id);
                if (response.success) {
                    alert('Trabajador eliminado exitosamente');
                    loadData();
                } else {
                    alert('Error: ' + response.message);
                }
            } catch (error) {
                console.error('Error eliminando trabajador:', error);
                alert('Error eliminando el trabajador');
            }
        }
    };

    const handleReactivate = async (trabajador) => {
        try {
            const response = await trabajadorService.reactivate(trabajador.id);
            if (response.success) {
                alert('Trabajador reactivado exitosamente');
                loadData();
            } else {
                alert('Error: ' + response.message);
            }
        } catch (error) {
            console.error('Error reactivando trabajador:', error);
            alert('Error reactivando el trabajador');
        }
    };

    const handlePasswordUpdate = async (e) => {
        e.preventDefault();
        
        if (passwordData.newPassword !== passwordData.confirmPassword) {
            alert('Las contraseñas no coinciden');
            return;
        }

        try {
            const response = await trabajadorService.changePassword(selectedTrabajador.id, {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            
            if (response.success) {
                alert('Contraseña actualizada exitosamente');
                setShowPasswordModal(false);
                resetPasswordForm();
            } else {
                alert('Error: ' + response.message);
            }
        } catch (error) {
            console.error('Error cambiando contraseña:', error);
            alert('Error cambiando la contraseña');
        }
    };

    const openEditModal = (trabajador) => {
        setSelectedTrabajador(trabajador);
        setFormData({
            nombre: trabajador.nombre || '',
            apellido: trabajador.apellido || '',
            usuario: trabajador.usuario || '',
            email: trabajador.email || '',
            telefono: trabajador.telefono || '',
            direccion: trabajador.direccion || '',
            roles_id: trabajador.rol_id || '',
            rutas_id: trabajador.ruta_id || 1,
            password: ''
        });
        setShowEditModal(true);
    };

    const openPasswordModal = (trabajador) => {
        setSelectedTrabajador(trabajador);
        resetPasswordForm();
        setShowPasswordModal(true);
    };

    if (!canAccess) {
        return (
            <div className="container-fluid">
                <div className="alert alert-danger">
                    <h4>Acceso Denegado</h4>
                    <p>No tienes permisos para acceder a esta sección. Solo los administradores pueden gestionar usuarios.</p>
                </div>
            </div>
        );
    }

    if (loading) {
        return (
            <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '400px' }}>
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Cargando...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="container-fluid">
                <div className="alert alert-danger">
                    <h4>Error</h4>
                    <p>{error}</p>
                    <button className="btn-standard-primary" onClick={loadData}>
                        Reintentar
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="container-fluid">
            <div className="d-flex justify-content-between align-items-center mb-4">
                <h2>
                    <i className="bi bi-people-fill me-2"></i>
                    Gestión de Trabajadores
                </h2>
                <div className="d-flex gap-2">
                    <div className="badge bg-success">
                        {trabajadores.filter(t => t.activo).length} Activos
                    </div>
                    <button 
                        className="btn-standard-success btn-add"
                        onClick={() => setShowCreateModal(true)}
                    >
                        <i className="bi bi-plus-circle me-2"></i>
                        Nuevo Trabajador
                    </button>
                </div>
            </div>

            {/* Estadísticas rápidas */}
            <div className="row mb-4">
                <div className="col-md-3">
                    <div className="card">
                        <div className="card-body text-center">
                            <h5 className="card-title">Total</h5>
                            <h2 className="text-primary">{trabajadores.length}</h2>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card">
                        <div className="card-body text-center">
                            <h5 className="card-title">Activos</h5>
                            <h2 className="text-success">{trabajadores.filter(t => t.activo).length}</h2>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card">
                        <div className="card-body text-center">
                            <h5 className="card-title">Inactivos</h5>
                            <h2 className="text-warning">{trabajadores.filter(t => !t.activo).length}</h2>
                        </div>
                    </div>
                </div>
                <div className="col-md-3">
                    <div className="card">
                        <div className="card-body text-center">
                            <h5 className="card-title">Roles</h5>
                            <h2 className="text-info">{roles.length}</h2>
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabla de trabajadores */}
            <div className="card">
                <div className="card-header">
                    <h5 className="mb-0">Lista de Trabajadores</h5>
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-striped table-hover">
                            <thead className="table-dark">
                                <tr>
                                    <th>Nombre</th>
                                    <th>Usuario</th>
                                    <th>Email</th>
                                    <th>Rol</th>
                                    <th>Teléfono</th>
                                    <th>Estado</th>
                                    <th>Acciones</th>
                                </tr>
                            </thead>
                            <tbody>
                                {trabajadores.map(trabajador => (
                                    <tr key={trabajador.id}>
                                        <td>
                                            <strong>{trabajador.nombre} {trabajador.apellido}</strong>
                                        </td>
                                        <td>{trabajador.usuario}</td>
                                        <td>
                                            <small>{trabajador.email}</small>
                                        </td>
                                        <td>
                                            <span className={`badge ${getRoleBadgeClass(trabajador.rol_nombre)}`}>
                                                {trabajador.rol_nombre}
                                            </span>
                                        </td>
                                        <td>
                                            <small>{trabajador.telefono || '-'}</small>
                                        </td>
                                        <td>
                                            {trabajador.activo ? (
                                                <span className="badge bg-success">Activo</span>
                                            ) : (
                                                <span className="badge bg-secondary">Inactivo</span>
                                            )}
                                        </td>
                                        <td>
                                            <div className="btn-group" role="group">
                                                <button
                                                    className="btn-standard-primary btn-edit"
                                                    title="Editar trabajador"
                                                    onClick={() => openEditModal(trabajador)}
                                                >
                                                    <i className="bi bi-pencil"></i>
                                                </button>
                                                
                                                <button
                                                    className="btn-standard-primary btn-edit"
                                                    title="Cambiar contraseña"
                                                    onClick={() => openPasswordModal(trabajador)}
                                                >
                                                    <i className="bi bi-key"></i>
                                                </button>

                                                {trabajador.activo ? (
                                                    trabajador.id !== user?.id && (
                                                        <button
                                                            className="btn-standard-danger btn-delete"
                                                            title="Desactivar trabajador"
                                                            onClick={() => handleDelete(trabajador)}
                                                        >
                                                            <i className="bi bi-x-circle"></i>
                                                        </button>
                                                    )
                                                ) : (
                                                    <button
                                                        className="btn-standard-success btn-add"
                                                        title="Reactivar trabajador"
                                                        onClick={() => handleReactivate(trabajador)}
                                                    >
                                                        <i className="bi bi-check-circle"></i>
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Modal Crear Trabajador */}
            {showCreateModal && (
                <div className="modal show" style={{ display: 'block' }}>
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">Crear Nuevo Trabajador</h5>
                                <button 
                                    type="button" 
                                    className="btn-close"
                                    onClick={() => { setShowCreateModal(false); resetForm(); }}
                                ></button>
                            </div>
                            <form onSubmit={handleCreate}>
                                <div className="modal-body">
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Nombre *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="nombre"
                                                    value={formData.nombre}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Apellido *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="apellido"
                                                    value={formData.apellido}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Usuario *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="usuario"
                                                    value={formData.usuario}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Email *</label>
                                                <input
                                                    type="email"
                                                    className="form-control"
                                                    name="email"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Contraseña *</label>
                                                <input
                                                    type="password"
                                                    className="form-control"
                                                    name="password"
                                                    value={formData.password}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Teléfono</label>
                                                <input
                                                    type="tel"
                                                    className="form-control"
                                                    name="telefono"
                                                    value={formData.telefono}
                                                    onChange={handleInputChange}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Rol *</label>
                                                <select
                                                    className="form-control"
                                                    name="roles_id"
                                                    value={formData.roles_id}
                                                    onChange={handleInputChange}
                                                    required
                                                >
                                                    <option value="">Seleccionar rol</option>
                                                    {roles.map(role => (
                                                        <option key={role.id} value={role.id}>
                                                            {role.nombre}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Dirección</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="direccion"
                                                    value={formData.direccion}
                                                    onChange={handleInputChange}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button 
                                        type="button" 
                                        className="btn-standard-secondary"
                                        onClick={() => { setShowCreateModal(false); resetForm(); }}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-standard-success">
                                        Crear Trabajador
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Editar Trabajador */}
            {showEditModal && selectedTrabajador && (
                <div className="modal show" style={{ display: 'block' }}>
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    Editar Trabajador: {selectedTrabajador.nombre} {selectedTrabajador.apellido}
                                </h5>
                                <button 
                                    type="button" 
                                    className="btn-close"
                                    onClick={() => { setShowEditModal(false); resetForm(); }}
                                ></button>
                            </div>
                            <form onSubmit={handleUpdate}>
                                <div className="modal-body">
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Nombre *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="nombre"
                                                    value={formData.nombre}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Apellido *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="apellido"
                                                    value={formData.apellido}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Usuario *</label>
                                                <input
                                                    type="text"
                                                    className="form-control"
                                                    name="usuario"
                                                    value={formData.usuario}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Email *</label>
                                                <input
                                                    type="email"
                                                    className="form-control"
                                                    name="email"
                                                    value={formData.email}
                                                    onChange={handleInputChange}
                                                    required
                                                />
                                            </div>
                                        </div>
                                    </div>
                                    <div className="row">
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Teléfono</label>
                                                <input
                                                    type="tel"
                                                    className="form-control"
                                                    name="telefono"
                                                    value={formData.telefono}
                                                    onChange={handleInputChange}
                                                />
                                            </div>
                                        </div>
                                        <div className="col-md-6">
                                            <div className="mb-3">
                                                <label className="form-label">Rol *</label>
                                                <select
                                                    className="form-control"
                                                    name="roles_id"
                                                    value={formData.roles_id}
                                                    onChange={handleInputChange}
                                                    required
                                                >
                                                    <option value="">Seleccionar rol</option>
                                                    {roles.map(role => (
                                                        <option key={role.id} value={role.id}>
                                                            {role.nombre}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Dirección</label>
                                        <input
                                            type="text"
                                            className="form-control"
                                            name="direccion"
                                            value={formData.direccion}
                                            onChange={handleInputChange}
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button 
                                        type="button" 
                                        className="btn-standard-secondary"
                                        onClick={() => { setShowEditModal(false); resetForm(); }}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-standard-success">
                                        Actualizar Trabajador
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Cambiar Contraseña */}
            {showPasswordModal && selectedTrabajador && (
                <div className="modal show" style={{ display: 'block' }}>
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    Cambiar Contraseña: {selectedTrabajador.nombre} {selectedTrabajador.apellido}
                                </h5>
                                <button 
                                    type="button" 
                                    className="btn-close"
                                    onClick={() => { setShowPasswordModal(false); resetPasswordForm(); }}
                                ></button>
                            </div>
                            <form onSubmit={handlePasswordUpdate}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label">Contraseña Actual *</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            name="currentPassword"
                                            value={passwordData.currentPassword}
                                            onChange={handlePasswordChange}
                                            required
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Nueva Contraseña *</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            name="newPassword"
                                            value={passwordData.newPassword}
                                            onChange={handlePasswordChange}
                                            required
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Confirmar Nueva Contraseña *</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            name="confirmPassword"
                                            value={passwordData.confirmPassword}
                                            onChange={handlePasswordChange}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button 
                                        type="button" 
                                        className="btn-standard-secondary"
                                        onClick={() => { setShowPasswordModal(false); resetPasswordForm(); }}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-standard-primary btn-edit">
                                        <i className="bi bi-key me-2"></i>
                                        Cambiar Contraseña
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GestionUsuarios;