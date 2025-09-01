import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { trabajadorService } from '../services/trabajadorService';
import { rolesService } from '../services/rolesService';

const GestionPersonal = () => {
    const { user, hasRole, hasAnyRole } = useAuth();
    const [personal, setPersonal] = useState([]);
    const [roles, setRoles] = useState([]);
    const [rutas, setRutas] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterStatus, setFilterStatus] = useState('all');
    
    // Estados para modales
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showPasswordModal, setShowPasswordModal] = useState(false);
    const [showDetailsModal, setShowDetailsModal] = useState(false);
    const [selectedPersonal, setSelectedPersonal] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    
    // Formulario para crear/editar personal
    const [formData, setFormData] = useState({
        nombre: '',
        apellido: '',
        usuario: '',
        email: '',
        telefono: '',
        direccion: '',
        roles_id: '',
        rutas_id: 1,
        password: '',
        confirmPassword: ''
    });

    // Formulario para cambio de contraseña
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });

    // Permisos basados en roles
    const canView = hasAnyRole(['admin', 'enfermeria', 'consulta']);
    const canCreate = hasAnyRole(['admin']);
    const canEdit = hasAnyRole(['admin']);
    const canDelete = hasAnyRole(['admin']);
    const canManagePasswords = hasAnyRole(['admin']);

    useEffect(() => {
        if (canView) {
            loadData();
        }
    }, [canView, currentPage, searchTerm, filterRole, filterStatus]);

    const loadData = async () => {
        try {
            setLoading(true);
            setError(null);

            // Cargar personal con filtros
            const personalParams = {
                page: currentPage,
                limit: 10,
                search: searchTerm,
                role: filterRole,
                status: filterStatus
            };

            const [personalRes, rolesRes, rutasRes] = await Promise.all([
                trabajadorService.getAll(personalParams),
                trabajadorService.getRoles(),
                trabajadorService.getRutas()
            ]);

            if (personalRes.success) {
                setPersonal(personalRes.data.trabajadores || []);
                setTotalPages(Math.ceil((personalRes.data.total || 0) / 10));
            }

            if (rolesRes.success) {
                setRoles(rolesRes.data || []);
            }

            if (rutasRes.success) {
                setRutas(rutasRes.data || []);
            }

        } catch (error) {
            console.error('Error cargando datos:', error);
            setError('Error al cargar los datos del personal');
        } finally {
            setLoading(false);
        }
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();

        if (formData.password !== formData.confirmPassword) {
            setError('Las contraseñas no coinciden');
            return;
        }

        try {
            const response = await trabajadorService.create({
                ...formData,
                confirmPassword: undefined // No enviar confirmPassword al backend
            });

            if (response.success) {
                setShowCreateModal(false);
                resetForm();
                loadData();
                alert('Personal creado exitosamente');
            } else {
                setError(response.message || 'Error al crear el personal');
            }
        } catch (error) {
            console.error('Error creando personal:', error);
            setError('Error al crear el personal');
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();

        try {
            const dataToUpdate = { ...formData };
            delete dataToUpdate.password;
            delete dataToUpdate.confirmPassword;

            const response = await trabajadorService.update(selectedPersonal.id, dataToUpdate);

            if (response.success) {
                setShowEditModal(false);
                resetForm();
                loadData();
                alert('Personal actualizado exitosamente');
            } else {
                setError(response.message || 'Error al actualizar el personal');
            }
        } catch (error) {
            console.error('Error actualizando personal:', error);
            setError('Error al actualizar el personal');
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            setError('Las contraseñas nuevas no coinciden');
            return;
        }

        try {
            const response = await trabajadorService.changePassword(selectedPersonal.id, {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });

            if (response.success) {
                setShowPasswordModal(false);
                setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
                alert('Contraseña cambiada exitosamente');
            } else {
                setError(response.message || 'Error al cambiar la contraseña');
            }
        } catch (error) {
            console.error('Error cambiando contraseña:', error);
            setError('Error al cambiar la contraseña');
        }
    };

    const handleDelete = async (personalId) => {
        if (window.confirm('¿Está seguro de desactivar este miembro del personal?')) {
            try {
                const response = await trabajadorService.delete(personalId);
                if (response.success) {
                    loadData();
                    alert('Personal desactivado exitosamente');
                } else {
                    setError(response.message || 'Error al desactivar el personal');
                }
            } catch (error) {
                console.error('Error desactivando personal:', error);
                setError('Error al desactivar el personal');
            }
        }
    };

    const handleReactivate = async (personalId) => {
        if (window.confirm('¿Está seguro de reactivar este miembro del personal?')) {
            try {
                const response = await trabajadorService.reactivate(personalId);
                if (response.success) {
                    loadData();
                    alert('Personal reactivado exitosamente');
                } else {
                    setError(response.message || 'Error al reactivar el personal');
                }
            } catch (error) {
                console.error('Error reactivando personal:', error);
                setError('Error al reactivar el personal');
            }
        }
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
            password: '',
            confirmPassword: ''
        });
        setSelectedPersonal(null);
        setError(null);
    };

    const openEditModal = (personalData) => {
        setSelectedPersonal(personalData);
        setFormData({
            nombre: personalData.nombre || '',
            apellido: personalData.apellido || '',
            usuario: personalData.usuario || '',
            email: personalData.email || '',
            telefono: personalData.telefono || '',
            direccion: personalData.direccion || '',
            roles_id: personalData.rol_id || '',
            rutas_id: personalData.ruta_id || 1,
            password: '',
            confirmPassword: ''
        });
        setShowEditModal(true);
    };

    const openDetailsModal = (personalData) => {
        setSelectedPersonal(personalData);
        setShowDetailsModal(true);
    };

    const openPasswordModal = (personalData) => {
        setSelectedPersonal(personalData);
        setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        setShowPasswordModal(true);
    };

    const filteredPersonal = personal.filter(p => {
        const matchesSearch = !searchTerm || 
            p.nombre?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.apellido?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.usuario?.toLowerCase().includes(searchTerm.toLowerCase()) ||
            p.email?.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesRole = !filterRole || p.rol_nombre === filterRole;
        
        const matchesStatus = filterStatus === 'all' || 
            (filterStatus === 'active' && p.activo) ||
            (filterStatus === 'inactive' && !p.activo);

        return matchesSearch && matchesRole && matchesStatus;
    });

    if (!canView) {
        return (
            <div className="container-fluid py-4">
                <div className="alert alert-warning">
                    <i className="bi bi-shield-exclamation me-2"></i>
                    No tienes permisos para ver esta sección.
                </div>
            </div>
        );
    }

    return (
        <div className="container-fluid py-4">
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-4">
                <div>
                    <h2>
                        <i className="bi bi-people me-2"></i>
                        Gestión de Personal
                    </h2>
                    <p className="text-muted mb-0">
                        Administra el personal del centro de adultos mayores
                    </p>
                </div>
                {canCreate && (
                    <button
                        className="btn-standard-success btn-add"
                        onClick={() => {
                            resetForm();
                            setShowCreateModal(true);
                        }}
                    >
                        <i className="bi bi-person-plus me-2"></i>
                        Agregar Personal
                    </button>
                )}
            </div>

            {/* Filtros y búsqueda */}
            <div className="card mb-4">
                <div className="card-body">
                    <div className="row g-3">
                        <div className="col-md-4">
                            <label className="form-label">Buscar</label>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="Buscar por nombre, usuario o email..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                        <div className="col-md-3">
                            <label className="form-label">Filtrar por rol</label>
                            <select
                                className="form-select"
                                value={filterRole}
                                onChange={(e) => setFilterRole(e.target.value)}
                            >
                                <option value="">Todos los roles</option>
                                {roles.map(role => (
                                    <option key={role.id} value={role.nombre}>
                                        {role.nombre}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div className="col-md-3">
                            <label className="form-label">Estado</label>
                            <select
                                className="form-select"
                                value={filterStatus}
                                onChange={(e) => setFilterStatus(e.target.value)}
                            >
                                <option value="all">Todos</option>
                                <option value="active">Activos</option>
                                <option value="inactive">Inactivos</option>
                            </select>
                        </div>
                        <div className="col-md-2 d-flex align-items-end">
                            <button
                                className="btn-standard-secondary w-100"
                                onClick={() => {
                                    setSearchTerm('');
                                    setFilterRole('');
                                    setFilterStatus('all');
                                }}
                            >
                                <i className="bi bi-arrow-clockwise me-1"></i>
                                Limpiar
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Error */}
            {error && (
                <div className="alert alert-danger alert-dismissible">
                    <i className="bi bi-exclamation-triangle me-2"></i>
                    {error}
                    <button
                        type="button"
                        className="btn-close"
                        onClick={() => setError(null)}
                    ></button>
                </div>
            )}

            {/* Tabla de personal */}
            <div className="card">
                <div className="card-header">
                    <h5 className="mb-0">
                        Personal del Centro ({filteredPersonal.length} registros)
                    </h5>
                </div>
                <div className="card-body">
                    {loading ? (
                        <div className="text-center py-4">
                            <div className="spinner-border text-primary" role="status">
                                <span className="visually-hidden">Cargando...</span>
                            </div>
                        </div>
                    ) : filteredPersonal.length === 0 ? (
                        <div className="text-center py-4">
                            <i className="bi bi-people display-4 text-muted"></i>
                            <h5 className="mt-3">No se encontró personal</h5>
                            <p className="text-muted">No hay personal que coincida con los filtros seleccionados.</p>
                        </div>
                    ) : (
                        <div className="table-responsive">
                            <table className="table table-hover">
                                <thead>
                                    <tr>
                                        <th>Personal</th>
                                        <th>Usuario</th>
                                        <th>Contacto</th>
                                        <th>Rol</th>
                                        <th>Estado</th>
                                        <th>Fecha Contratación</th>
                                        <th>Acciones</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {filteredPersonal.map((persona) => (
                                        <tr key={persona.id}>
                                            <td>
                                                <div>
                                                    <strong>{persona.nombre} {persona.apellido}</strong>
                                                    {persona.ruta_nombre && (
                                                        <>
                                                            <br />
                                                            <small className="text-muted">
                                                                <i className="bi bi-geo-alt me-1"></i>
                                                                {persona.ruta_nombre}
                                                            </small>
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <code>{persona.usuario}</code>
                                            </td>
                                            <td>
                                                <div>
                                                    {persona.email && (
                                                        <div>
                                                            <i className="bi bi-envelope me-1"></i>
                                                            <small>{persona.email}</small>
                                                        </div>
                                                    )}
                                                    {persona.telefono && (
                                                        <div>
                                                            <i className="bi bi-telephone me-1"></i>
                                                            <small>{persona.telefono}</small>
                                                        </div>
                                                    )}
                                                </div>
                                            </td>
                                            <td>
                                                <span className={`badge ${
                                                    persona.rol_nombre === 'admin' ? 'bg-danger' :
                                                    persona.rol_nombre === 'enfermeria' ? 'bg-success' :
                                                    'bg-info'
                                                }`}>
                                                    {persona.rol_nombre}
                                                </span>
                                            </td>
                                            <td>
                                                <span className={`badge ${persona.activo ? 'bg-success' : 'bg-secondary'}`}>
                                                    {persona.activo ? 'Activo' : 'Inactivo'}
                                                </span>
                                            </td>
                                            <td>
                                                {persona.fecha_contratacion 
                                                    ? new Date(persona.fecha_contratacion).toLocaleDateString('es-ES')
                                                    : 'N/A'
                                                }
                                            </td>
                                            <td>
                                                <div className="btn-group btn-group-sm">
                                                    <button
                                                        className="btn-standard-primary btn-view"
                                                        onClick={() => openDetailsModal(persona)}
                                                        title="Ver detalles"
                                                    >
                                                        <i className="bi bi-eye"></i>
                                                    </button>
                                                    
                                                    {canEdit && (
                                                        <button
                                                            className="btn-standard-primary btn-edit"
                                                            onClick={() => openEditModal(persona)}
                                                            title="Editar"
                                                        >
                                                            <i className="bi bi-pencil"></i>
                                                        </button>
                                                    )}
                                                    
                                                    {canManagePasswords && (
                                                        <button
                                                            className="btn-standard-primary btn-edit"
                                                            onClick={() => openPasswordModal(persona)}
                                                            title="Cambiar contraseña"
                                                        >
                                                            <i className="bi bi-key"></i>
                                                        </button>
                                                    )}
                                                    
                                                    {canDelete && (
                                                        persona.activo ? (
                                                            <button
                                                                className="btn-standard-danger btn-delete"
                                                                onClick={() => handleDelete(persona.id)}
                                                                title="Desactivar"
                                                            >
                                                                <i className="bi bi-person-dash"></i>
                                                            </button>
                                                        ) : (
                                                            <button
                                                                className="btn-standard-success btn-add"
                                                                onClick={() => handleReactivate(persona.id)}
                                                                title="Reactivar"
                                                            >
                                                                <i className="bi bi-person-check"></i>
                                                            </button>
                                                        )
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Paginación */}
            {totalPages > 1 && (
                <nav className="mt-4">
                    <ul className="pagination justify-content-center">
                        <li className={`page-item ${currentPage === 1 ? 'disabled' : ''}`}>
                            <button
                                className="page-link"
                                onClick={() => setCurrentPage(currentPage - 1)}
                                disabled={currentPage === 1}
                            >
                                Anterior
                            </button>
                        </li>
                        {[...Array(totalPages)].map((_, i) => (
                            <li key={i + 1} className={`page-item ${currentPage === i + 1 ? 'active' : ''}`}>
                                <button
                                    className="page-link"
                                    onClick={() => setCurrentPage(i + 1)}
                                >
                                    {i + 1}
                                </button>
                            </li>
                        ))}
                        <li className={`page-item ${currentPage === totalPages ? 'disabled' : ''}`}>
                            <button
                                className="page-link"
                                onClick={() => setCurrentPage(currentPage + 1)}
                                disabled={currentPage === totalPages}
                            >
                                Siguiente
                            </button>
                        </li>
                    </ul>
                </nav>
            )}

            {/* Modal Crear Personal */}
            {showCreateModal && (
                <div className="modal show d-block" tabIndex="-1">
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className="bi bi-person-plus me-2"></i>
                                    Agregar Nuevo Personal
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowCreateModal(false)}
                                ></button>
                            </div>
                            <form onSubmit={handleCreateSubmit}>
                                <div className="modal-body">
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label">Nombre *</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={formData.nombre}
                                                onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Apellido *</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={formData.apellido}
                                                onChange={(e) => setFormData({...formData, apellido: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Usuario *</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={formData.usuario}
                                                onChange={(e) => setFormData({...formData, usuario: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Email</label>
                                            <input
                                                type="email"
                                                className="form-control"
                                                value={formData.email}
                                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Teléfono</label>
                                            <input
                                                type="tel"
                                                className="form-control"
                                                value={formData.telefono}
                                                onChange={(e) => setFormData({...formData, telefono: e.target.value})}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Rol *</label>
                                            <select
                                                className="form-select"
                                                value={formData.roles_id}
                                                onChange={(e) => setFormData({...formData, roles_id: e.target.value})}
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
                                        <div className="col-12">
                                            <label className="form-label">Dirección</label>
                                            <textarea
                                                className="form-control"
                                                rows="2"
                                                value={formData.direccion}
                                                onChange={(e) => setFormData({...formData, direccion: e.target.value})}
                                            ></textarea>
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Contraseña *</label>
                                            <input
                                                type="password"
                                                className="form-control"
                                                value={formData.password}
                                                onChange={(e) => setFormData({...formData, password: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Confirmar Contraseña *</label>
                                            <input
                                                type="password"
                                                className="form-control"
                                                value={formData.confirmPassword}
                                                onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                                                required
                                            />
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn-standard-secondary"
                                        onClick={() => setShowCreateModal(false)}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-standard-success">
                                        <i className="bi bi-save me-2"></i>
                                        Crear Personal
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Editar Personal */}
            {showEditModal && selectedPersonal && (
                <div className="modal show d-block" tabIndex="-1">
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className="bi bi-pencil me-2"></i>
                                    Editar Personal: {selectedPersonal.nombre} {selectedPersonal.apellido}
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowEditModal(false)}
                                ></button>
                            </div>
                            <form onSubmit={handleEditSubmit}>
                                <div className="modal-body">
                                    <div className="row g-3">
                                        <div className="col-md-6">
                                            <label className="form-label">Nombre *</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={formData.nombre}
                                                onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Apellido *</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={formData.apellido}
                                                onChange={(e) => setFormData({...formData, apellido: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Usuario *</label>
                                            <input
                                                type="text"
                                                className="form-control"
                                                value={formData.usuario}
                                                onChange={(e) => setFormData({...formData, usuario: e.target.value})}
                                                required
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Email</label>
                                            <input
                                                type="email"
                                                className="form-control"
                                                value={formData.email}
                                                onChange={(e) => setFormData({...formData, email: e.target.value})}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Teléfono</label>
                                            <input
                                                type="tel"
                                                className="form-control"
                                                value={formData.telefono}
                                                onChange={(e) => setFormData({...formData, telefono: e.target.value})}
                                            />
                                        </div>
                                        <div className="col-md-6">
                                            <label className="form-label">Rol *</label>
                                            <select
                                                className="form-select"
                                                value={formData.roles_id}
                                                onChange={(e) => setFormData({...formData, roles_id: e.target.value})}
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
                                        <div className="col-12">
                                            <label className="form-label">Dirección</label>
                                            <textarea
                                                className="form-control"
                                                rows="2"
                                                value={formData.direccion}
                                                onChange={(e) => setFormData({...formData, direccion: e.target.value})}
                                            ></textarea>
                                        </div>
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn-standard-secondary"
                                        onClick={() => setShowEditModal(false)}
                                    >
                                        Cancelar
                                    </button>
                                    <button type="submit" className="btn-standard-success">
                                        <i className="bi bi-save me-2"></i>
                                        Actualizar Personal
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Cambiar Contraseña */}
            {showPasswordModal && selectedPersonal && canManagePasswords && (
                <div className="modal show d-block" tabIndex="-1">
                    <div className="modal-dialog">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className="bi bi-key me-2"></i>
                                    Cambiar Contraseña: {selectedPersonal.nombre} {selectedPersonal.apellido}
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowPasswordModal(false)}
                                ></button>
                            </div>
                            <form onSubmit={handlePasswordSubmit}>
                                <div className="modal-body">
                                    <div className="mb-3">
                                        <label className="form-label">Contraseña Actual *</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            value={passwordData.currentPassword}
                                            onChange={(e) => setPasswordData({...passwordData, currentPassword: e.target.value})}
                                            required
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Nueva Contraseña *</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            value={passwordData.newPassword}
                                            onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                                            required
                                        />
                                    </div>
                                    <div className="mb-3">
                                        <label className="form-label">Confirmar Nueva Contraseña *</label>
                                        <input
                                            type="password"
                                            className="form-control"
                                            value={passwordData.confirmPassword}
                                            onChange={(e) => setPasswordData({...passwordData, confirmPassword: e.target.value})}
                                            required
                                        />
                                    </div>
                                </div>
                                <div className="modal-footer">
                                    <button
                                        type="button"
                                        className="btn-standard-secondary"
                                        onClick={() => setShowPasswordModal(false)}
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

            {/* Modal Detalles */}
            {showDetailsModal && selectedPersonal && (
                <div className="modal show d-block" tabIndex="-1">
                    <div className="modal-dialog modal-lg">
                        <div className="modal-content">
                            <div className="modal-header">
                                <h5 className="modal-title">
                                    <i className="bi bi-person-circle me-2"></i>
                                    Detalles del Personal
                                </h5>
                                <button
                                    type="button"
                                    className="btn-close"
                                    onClick={() => setShowDetailsModal(false)}
                                ></button>
                            </div>
                            <div className="modal-body">
                                <div className="row g-3">
                                    <div className="col-md-6">
                                        <strong>Nombre Completo:</strong>
                                        <p>{selectedPersonal.nombre} {selectedPersonal.apellido}</p>
                                    </div>
                                    <div className="col-md-6">
                                        <strong>Usuario:</strong>
                                        <p><code>{selectedPersonal.usuario}</code></p>
                                    </div>
                                    <div className="col-md-6">
                                        <strong>Email:</strong>
                                        <p>{selectedPersonal.email || 'No especificado'}</p>
                                    </div>
                                    <div className="col-md-6">
                                        <strong>Teléfono:</strong>
                                        <p>{selectedPersonal.telefono || 'No especificado'}</p>
                                    </div>
                                    <div className="col-md-6">
                                        <strong>Rol:</strong>
                                        <p>
                                            <span className={`badge ${
                                                selectedPersonal.rol_nombre === 'admin' ? 'bg-danger' :
                                                selectedPersonal.rol_nombre === 'enfermeria' ? 'bg-success' :
                                                'bg-info'
                                            }`}>
                                                {selectedPersonal.rol_nombre}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="col-md-6">
                                        <strong>Estado:</strong>
                                        <p>
                                            <span className={`badge ${selectedPersonal.activo ? 'bg-success' : 'bg-secondary'}`}>
                                                {selectedPersonal.activo ? 'Activo' : 'Inactivo'}
                                            </span>
                                        </p>
                                    </div>
                                    <div className="col-md-6">
                                        <strong>Ruta Asignada:</strong>
                                        <p>{selectedPersonal.ruta_nombre || 'No asignada'}</p>
                                    </div>
                                    <div className="col-md-6">
                                        <strong>Fecha de Contratación:</strong>
                                        <p>
                                            {selectedPersonal.fecha_contratacion 
                                                ? new Date(selectedPersonal.fecha_contratacion).toLocaleDateString('es-ES')
                                                : 'No especificada'
                                            }
                                        </p>
                                    </div>
                                    <div className="col-12">
                                        <strong>Dirección:</strong>
                                        <p>{selectedPersonal.direccion || 'No especificada'}</p>
                                    </div>
                                </div>
                            </div>
                            <div className="modal-footer">
                                <button
                                    type="button"
                                    className="btn-standard-secondary"
                                    onClick={() => setShowDetailsModal(false)}
                                >
                                    Cerrar
                                </button>
                                {canEdit && (
                                    <button
                                        type="button"
                                        className="btn-standard-primary btn-edit"
                                        onClick={() => {
                                            setShowDetailsModal(false);
                                            openEditModal(selectedPersonal);
                                        }}
                                    >
                                        <i className="bi bi-pencil me-2"></i>
                                        Editar
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default GestionPersonal;