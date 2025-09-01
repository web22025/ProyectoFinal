import React, { useState, useEffect } from 'react';
import { historialMedicoService } from '../services/historialMedicoService';
import { adultoMayorService, apiUtils } from '../services/api';
import { useAuth } from '../context/AuthContext';

const HistorialMedico = () => {
  const [historial, setHistorial] = useState([]);
  const [adultosMayores, setAdultosMayores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingRegistro, setEditingRegistro] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    descripcion: '',
    tipo: '',
    fecha: '',
    adulto_mayor_codigo: ''
  });

  const { hasAnyRole } = useAuth();
  const canWrite = hasAnyRole(['admin', 'enfermeria']);
  const canDelete = hasAnyRole(['admin']);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [historialRes, adultosRes] = await Promise.all([
        historialMedicoService.getAll(),
        adultoMayorService.getAll()
      ]);
      if (historialRes.success) setHistorial(historialRes.data);
      if (adultosRes.success) setAdultosMayores(adultosRes.data);
    } catch (e) {
      apiUtils.showErrorAlert('Error cargando historial médico');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  // Validación visual y feedback en el formulario
  const validateForm = () => {
    if (!formData.descripcion || formData.descripcion.length < 5 || formData.descripcion.length > 255) return 'La descripción debe tener entre 5 y 255 caracteres';
    if (!formData.fecha || !/^\d{4}-\d{2}-\d{2}$/.test(formData.fecha)) return 'La fecha debe tener formato YYYY-MM-DD';
    if (!formData.adulto_mayor_codigo) return 'Debe seleccionar un adulto mayor';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const error = validateForm();
    if (error) {
      apiUtils.showErrorAlert(error);
      return;
    }
    try {
      if (editingRegistro) {
        await historialMedicoService.update(editingRegistro.id_historial, formData);
        apiUtils.showSuccessAlert('Registro actualizado');
      } else {
        await historialMedicoService.create(formData);
        apiUtils.showSuccessAlert('Registro creado');
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (e) {
      apiUtils.showErrorAlert('Error guardando registro');
    }
  };

  const handleEdit = (registro) => {
    setEditingRegistro(registro);
    setFormData({
      descripcion: registro.descripcion,
      tipo: registro.tipo,
      fecha: registro.fecha ? registro.fecha.split('T')[0] : '',
      adulto_mayor_codigo: registro.adulto_mayor_codigo
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = await apiUtils.showConfirmDialog(
      `¿Eliminar el registro?`,
      'Sí, eliminar'
    );
    if (confirmed) {
      try {
        await historialMedicoService.delete(id);
        apiUtils.showSuccessAlert('Registro eliminado');
        loadData();
      } catch (e) {
        apiUtils.showErrorAlert('Error eliminando registro');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      descripcion: '',
      tipo: '',
      fecha: '',
      adulto_mayor_codigo: ''
    });
    setEditingRegistro(null);
  };

  const openModal = () => {
    resetForm();
    setShowModal(true);
  };

  const filteredHistorial = historial.filter(r =>
    r.descripcion.toLowerCase().includes(searchTerm.toLowerCase()) ||
    r.tipo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Historial Médico</h2>
        {canWrite && <button className="btn-standard-success btn-add" onClick={openModal}><i className="bi bi-plus-circle"></i> Nuevo Registro</button>}
      </div>
      <input
        type="text"
        className="form-control mb-3"
        placeholder="Buscar por descripción o tipo..."
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
      />
      {loading ? (
        <div className="text-center my-5"><div className="spinner-border" /></div>
      ) : (
        <div className="table-responsive">
          <table className="table table-bordered table-hover">
            <thead className="table-light">
              <tr>
                <th>Descripción</th>
                <th>Tipo</th>
                <th>Fecha</th>
                <th>Adulto Mayor</th>
                {canWrite && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filteredHistorial.length === 0 ? (
                <tr><td colSpan={canWrite ? 5 : 4} className="text-center">No hay registros</td></tr>
              ) : filteredHistorial.map(registro => {
                const adulto = adultosMayores.find(a => a.codigo === registro.adulto_mayor_codigo);
                return (
                  <tr key={registro.id_historial}>
                    <td>{registro.descripcion}</td>
                    <td>{registro.tipo}</td>
                    <td>{registro.fecha ? registro.fecha.split('T')[0] : ''}</td>
                    <td>{adulto ? adulto.nombre_completo : registro.adulto_mayor_codigo}</td>
                    {canWrite && (
                      <td>
                        <button className="btn-standard-primary btn-edit me-2" onClick={() => handleEdit(registro)}><i className="bi bi-pencil-square"></i></button>
                        {canDelete && <button className="btn-standard-danger btn-delete" onClick={() => handleDelete(registro.id_historial)}><i className="bi bi-trash"></i></button>}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog">
            <div className="modal-content">
              <form onSubmit={handleSubmit}>
                <div className="modal-header">
                  <h5 className="modal-title">{editingRegistro ? 'Editar Registro' : 'Nuevo Registro'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                </div>
                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label">Descripción</label>
                    <input type="text" className="form-control" name="descripcion" value={formData.descripcion} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Tipo</label>
                    <input type="text" className="form-control" name="tipo" value={formData.tipo} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Fecha</label>
                    <input type="date" className="form-control" name="fecha" value={formData.fecha} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Adulto mayor</label>
                    <select className="form-select" name="adulto_mayor_codigo" value={formData.adulto_mayor_codigo} onChange={handleInputChange} required>
                      <option value="">Seleccione...</option>
                      {adultosMayores.map(a => (
                        <option key={a.codigo} value={a.codigo}>{a.nombre_completo}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-standard-secondary" onClick={() => setShowModal(false)}>Cancelar</button>
                  <button type="submit" className="btn-standard-success">{editingRegistro ? 'Actualizar' : 'Registrar'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HistorialMedico;
