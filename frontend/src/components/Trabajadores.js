import React, { useState, useEffect } from 'react';
import { trabajadorService } from '../services/trabajadorService';
import { useAuth } from '../context/AuthContext';

const Trabajadores = () => {
  const [trabajadores, setTrabajadores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingTrabajador, setEditingTrabajador] = useState(null);
  const [formData, setFormData] = useState({
    cedula: '',
    nombre: '',
    apellido: '',
    usuario: '',
    password: '',
    rol: 'admin'
  });

  const { hasAnyRole } = useAuth();
  const canWrite = hasAnyRole(['admin']);
  const canDelete = hasAnyRole(['admin']);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      console.log('🔍 Cargando trabajadores...');
      const response = await trabajadorService.getAll();
      console.log('✅ Trabajadores response:', response);
      if (response.success && response.data && response.data.trabajadores) {
        console.log('✅ Trabajadores data:', response.data.trabajadores);
        setTrabajadores(response.data.trabajadores);
      } else {
        console.warn('⚠️ No se encontraron trabajadores o respuesta inválida');
        setTrabajadores([]);
      }
    } catch (error) {
      console.error('❌ Error cargando trabajadores:', error);
      setTrabajadores([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingTrabajador) {
        await trabajadorService.update(editingTrabajador.id, formData);
      } else {
        await trabajadorService.create(formData);
      }
      loadData();
      resetForm();
      setShowModal(false);
    } catch (error) {
      console.error('Error guardando trabajador:', error);
    }
  };

  const handleEdit = (trabajador) => {
    setEditingTrabajador(trabajador);
    setFormData({
      cedula: trabajador.cedula || '',
      nombre: trabajador.nombre || '',
      apellido: trabajador.apellido || '',
      usuario: trabajador.usuario || '',
      password: '',
      rol: trabajador.rol_nombre || trabajador.rol || 'admin'
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Está seguro de eliminar este trabajador?')) {
      try {
        await trabajadorService.delete(id);
        loadData();
      } catch (error) {
        console.error('Error eliminando trabajador:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      cedula: '',
      nombre: '',
      apellido: '',
      usuario: '',
      password: '',
      rol: 'admin'
    });
    setEditingTrabajador(null);
  };

  const openModal = () => {
    resetForm();
    setShowModal(true);
  };

  const filteredTrabajadores = (trabajadores || []).filter(t =>
    (t.nombre && t.nombre.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (t.apellido && t.apellido.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (t.cedula && t.cedula.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (t.rol && t.rol.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (t.rol_nombre && t.rol_nombre.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>Gestión de Trabajadores</h2>
        {canWrite && (
          <button className="btn-standard-success btn-add" onClick={openModal}>
            <i className="fas fa-plus me-2"></i>
            Nuevo Trabajador
          </button>
        )}
      </div>

      {/* Barra de búsqueda */}
      <div className="row mb-3">
        <div className="col-md-6">
          <div className="input-group">
            <span className="input-group-text">
              <i className="fas fa-search"></i>
            </span>
            <input
              type="text"
              className="form-control"
              placeholder="Buscar por nombre, apellido, cédula o rol..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Tabla de trabajadores */}
      <div className="card">
        <div className="card-body">
          {loading ? (
            <div className="text-center">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Cargando...</span>
              </div>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover">
                <thead className="table-light">
                  <tr>
                    <th>Cédula</th>
                    <th>Nombre</th>
                    <th>Apellido</th>
                    <th>Rol</th>
                    <th>Ruta</th>
                    {(canWrite || canDelete) && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredTrabajadores.length > 0 ? (
                    filteredTrabajadores.map((trabajador) => (
                      <tr key={trabajador.id}>
                        <td>{trabajador.cedula || 'N/A'}</td>
                        <td>{trabajador.nombre}</td>
                        <td>{trabajador.apellido}</td>
                        <td>
                          <span className={`badge ${
                            (trabajador.rol_nombre === 'admin' || trabajador.rol === 'admin') ? 'bg-danger' :
                            (trabajador.rol_nombre === 'enfermeria' || trabajador.rol === 'enfermeria') ? 'bg-success' :
                            'bg-info'
                          }`}>
                            {trabajador.rol_nombre || trabajador.rol || 'N/A'}
                          </span>
                        </td>
                        <td>{trabajador.ruta_nombre || trabajador.ruta || 'N/A'}</td>
                        {(canWrite || canDelete) && (
                          <td>
                            <div className="btn-group">
                              {canWrite && (
                                <button
                                  className="btn-standard-primary btn-edit"
                                  onClick={() => handleEdit(trabajador)}
                                  title="Editar"
                                >
                                  <i className="bi bi-pencil"></i>
                                </button>
                              )}
                              {canDelete && (
                                <button
                                  className="btn-standard-danger btn-delete"
                                  onClick={() => handleDelete(trabajador.id)}
                                  title="Eliminar"
                                >
                                  <i className="bi bi-trash"></i>
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="text-center text-muted">
                        No se encontraron trabajadores
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Modal para agregar/editar trabajador */}
      {showModal && (
        <div className="modal fade show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingTrabajador ? 'Editar Trabajador' : 'Nuevo Trabajador'}
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={() => setShowModal(false)}
                ></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Cédula</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.cedula}
                      onChange={(e) => setFormData({...formData, cedula: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Nombre</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.nombre}
                      onChange={(e) => setFormData({...formData, nombre: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Apellido</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.apellido}
                      onChange={(e) => setFormData({...formData, apellido: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Usuario</label>
                    <input
                      type="text"
                      className="form-control"
                      value={formData.usuario}
                      onChange={(e) => setFormData({...formData, usuario: e.target.value})}
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">
                      {editingTrabajador ? 'Nueva Contraseña (opcional)' : 'Contraseña'}
                    </label>
                    <input
                      type="password"
                      className="form-control"
                      value={formData.password}
                      onChange={(e) => setFormData({...formData, password: e.target.value})}
                      required={!editingTrabajador}
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Rol</label>
                    <select
                      className="form-select"
                      value={formData.rol}
                      onChange={(e) => setFormData({...formData, rol: e.target.value})}
                      required
                    >
                      <option value="admin">Administrador</option>
                      <option value="enfermeria">Enfermería</option>
                      <option value="consulta">Consulta</option>
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn-standard-secondary"
                    onClick={() => setShowModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn-standard-success">
                    {editingTrabajador ? 'Actualizar' : 'Guardar'}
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

export default Trabajadores;
