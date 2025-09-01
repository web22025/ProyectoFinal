import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import medicamentoService from '../services/medicamentoService';
import api from '../api';
import './Medicamentos.css';

const Medicamentos = () => {
  const { user, hasAnyRole, hasRole } = useAuth();
  const [medicamentos, setMedicamentos] = useState([]);
  const [adultosMayores, setAdultosMayores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editingMedicamento, setEditingMedicamento] = useState(null);
  const [formData, setFormData] = useState({
    nombre: '',
    dosis: '',
    frecuencia: '',
    fecha_inicio: '',
    fecha_fin: '',
    observaciones: '',
    adulto_mayor_codigo: ''
  });

  // Definir qué puede hacer este usuario
  const canWrite = hasAnyRole(['admin', 'enfermeria']);
  const canDelete = hasRole('admin');
  
  // Logs para verificar permisos del usuario

  useEffect(() => {
    // Cargar datos cuando se monta el componente
    fetchMedicamentos();
    fetchAdultosMayores();
  }, []);

  const fetchMedicamentos = async () => {
    try {
      // Obtener lista de medicamentos del servidor
      setLoading(true);
      const response = await medicamentoService.getAll();
      if (response.data.success) {
        // Medicamentos cargados correctamente
        setMedicamentos(response.data.data || []);
      } else {
        // Error en la respuesta del servidor
        setMedicamentos([]);
      }
    } catch (error) {
      // Error de conexión o servidor
      setMedicamentos([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdultosMayores = async () => {
    try {
      // Obtener lista de pacientes para el formulario
      const response = await api.get('/adultos-mayores');
      if (response.data.success) {
        // Lista de pacientes cargada
        setAdultosMayores(response.data.data || []);
      } else {
        // Error obteniendo pacientes
        setAdultosMayores([]);
      }
    } catch (error) {
      // Error de conexión
      setAdultosMayores([]);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      // Convertir datos del formulario al formato que espera el servidor
      const dataToSend = {
        cedula: '12345678', // Temporal hasta implementar selección de paciente
        nombre_del_medicamento: formData.nombre,
        dosis: formData.dosis,
        frecuencia: formData.frecuencia,
        fecha_de_inicio: formData.fecha_inicio,
        fecha_fin: formData.fecha_fin || null,
        notas: formData.observaciones,
        medico_prescriptor: 'Dr. Sistema', // Por defecto hasta agregar selección
        adulto_mayor_codigo: formData.adulto_mayor_codigo
      };

      // Enviar datos al servidor
      console.log('🔍 EditingMedicamento object:', editingMedicamento);
      console.log('🔍 Available keys in editingMedicamento:', editingMedicamento ? Object.keys(editingMedicamento) : 'null');

      if (editingMedicamento) {
        const medicamentoId = editingMedicamento.id_medicamento_rut;
        console.log('🔍 Using medicamento ID:', medicamentoId);
        
        if (!medicamentoId || medicamentoId === 'undefined') {
          console.error('❌ ID del medicamento inválido:', medicamentoId);
          throw new Error('ID del medicamento no encontrado para edición');
        }
        
        console.log('✅ Enviando actualización con ID válido:', medicamentoId);
        await medicamentoService.update(medicamentoId, dataToSend);
        alert('Medicamento actualizado exitosamente');
      } else {
        console.log('✅ Creando nuevo medicamento');
        await medicamentoService.create(dataToSend);
        alert('Medicamento creado exitosamente');
      }
      
      fetchMedicamentos();
      setShowModal(false);
      resetForm();
    } catch (error) {
      console.error('Error saving medicamento:', error);
      alert('Error al guardar medicamento: ' + (error.response?.data?.message || error.message));
    }
  };

  const handleEdit = (medicamento) => {
    setEditingMedicamento(medicamento);
    setFormData({
      nombre: medicamento.nombre_del_medicamento || '',
      dosis: medicamento.dosis || '',
      frecuencia: medicamento.frecuencia || '',
      fecha_inicio: medicamento.fecha_de_inicio ? medicamento.fecha_de_inicio.split('T')[0] : '',
      fecha_fin: medicamento.fecha_fin ? medicamento.fecha_fin.split('T')[0] : '',
      observaciones: medicamento.notas || '',
      adulto_mayor_codigo: medicamento.adulto_mayor_codigo || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('¿Está seguro de eliminar este medicamento?')) {
      try {
        await medicamentoService.delete(id);
        fetchMedicamentos();
      } catch (error) {
        console.error('Error deleting medicamento:', error);
        alert('Error al eliminar medicamento');
      }
    }
  };

  const resetForm = () => {
    setFormData({
      nombre: '',
      dosis: '',
      frecuencia: '',
      fecha_inicio: '',
      fecha_fin: '',
      observaciones: '',
      adulto_mayor_codigo: ''
    });
    setEditingMedicamento(null);
  };

  const closeModal = () => {
    setShowModal(false);
    resetForm();
  };

  const openModal = () => {
    resetForm();
    setShowModal(true);
  };

  const filteredMedicamentos = medicamentos.filter(medicamento => {
    if (!medicamento || !medicamento.nombre_del_medicamento) return false;
    return medicamento.nombre_del_medicamento.toLowerCase().includes(searchTerm.toLowerCase());
  });

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Gestión de Medicamentos</h2>
        {canWrite && (
          <button className="btn-standard-success btn-add" onClick={openModal}>
            Nuevo Medicamento
          </button>
        )}
      </div>

      <div className="row mb-3">
        <div className="col-md-6">
          <input
            type="text"
            className="form-control"
            placeholder="Buscar por nombre de medicamento..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : (
        <div className="table-responsive">
          <table className="table table-striped table-hover">
            <thead className="table-dark">
              <tr>
                <th>Nombre</th>
                <th>Dosis</th>
                <th>Frecuencia</th>
                <th>Fecha Inicio</th>
                <th>Fecha Fin</th>
                <th>Paciente</th>
                <th>Observaciones</th>
                {canWrite && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filteredMedicamentos.length === 0 ? (
                <tr>
                  <td colSpan={canWrite ? 8 : 7} className="text-center">
                    No hay medicamentos registrados
                  </td>
                </tr>
              ) : (
                filteredMedicamentos.map(medicamento => {
                  if (!medicamento) return null;
                  const adulto = adultosMayores.find(a => a && a.codigo === medicamento.adulto_mayor_codigo);
                  return (
                    <tr key={medicamento.id_medicamento_rut || Math.random()}>
                      <td>{medicamento.nombre_del_medicamento || 'Sin nombre'}</td>
                      <td>{medicamento.dosis || 'N/A'}</td>
                      <td>{medicamento.frecuencia || 'N/A'}</td>
                      <td>{medicamento.fecha_de_inicio ? medicamento.fecha_de_inicio.split('T')[0] : 'N/A'}</td>
                      <td>{medicamento.fecha_fin ? medicamento.fecha_fin.split('T')[0] : 'Sin fecha'}</td>
                      <td>
                        {adulto ? 
                          (adulto.nombre_completo || `${adulto.nombre || ''} ${adulto.apellido || ''}`.trim()) : 
                          (medicamento.adulto_mayor_codigo || 'N/A')
                        }
                      </td>
                      <td>{medicamento.notas || 'Sin observaciones'}</td>
                      {canWrite && (
                        <td>
                          <button 
                            className="btn-standard-primary btn-sm btn-edit" 
                            onClick={() => handleEdit(medicamento)}
                            title="Editar"
                          >
                            <i className="bi bi-pencil"></i>
                          </button>
                          {canDelete && (
                            <button 
                              className="btn-standard-danger btn-sm btn-delete" 
                              onClick={() => handleDelete(medicamento.id_medicamento_rut)}
                              title="Eliminar"
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                }).filter(Boolean)
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="modal show d-block" tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">
                  {editingMedicamento ? 'Editar Medicamento' : 'Nuevo Medicamento'}
                </h5>
                <button type="button" className="btn-close" onClick={closeModal}></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Nombre del Medicamento *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.nombre}
                        onChange={(e) => setFormData(prev => ({...prev, nombre: e.target.value}))}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Dosis *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.dosis}
                        onChange={(e) => setFormData(prev => ({...prev, dosis: e.target.value}))}
                        placeholder="ej: 500mg"
                        required
                      />
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Frecuencia *</label>
                      <input
                        type="text"
                        className="form-control"
                        value={formData.frecuencia}
                        onChange={(e) => setFormData(prev => ({...prev, frecuencia: e.target.value}))}
                        placeholder="ej: Cada 8 horas"
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Paciente *</label>
                      <select
                        className="form-select"
                        value={formData.adulto_mayor_codigo}
                        onChange={(e) => setFormData(prev => ({...prev, adulto_mayor_codigo: e.target.value}))}
                        required
                      >
                        <option value="">Seleccionar paciente</option>
                        {adultosMayores.map(adulto => (
                          <option key={adulto.codigo} value={adulto.codigo}>
                            {adulto.nombre_completo || `${adulto.nombre} ${adulto.apellido}`}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Fecha de Inicio *</label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.fecha_inicio}
                        onChange={(e) => setFormData(prev => ({...prev, fecha_inicio: e.target.value}))}
                        required
                      />
                    </div>
                    <div className="col-md-6 mb-3">
                      <label className="form-label">Fecha de Fin</label>
                      <input
                        type="date"
                        className="form-control"
                        value={formData.fecha_fin}
                        onChange={(e) => setFormData(prev => ({...prev, fecha_fin: e.target.value}))}
                      />
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Observaciones</label>
                    <textarea
                      className="form-control"
                      rows="3"
                      value={formData.observaciones}
                      onChange={(e) => setFormData(prev => ({...prev, observaciones: e.target.value}))}
                      placeholder="Observaciones adicionales..."
                    ></textarea>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn-standard-secondary" onClick={closeModal}>
                    Cancelar
                  </button>
                  <button type="submit" className="btn-standard-success">
                    {editingMedicamento ? 'Actualizar' : 'Guardar'}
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

export default Medicamentos;
