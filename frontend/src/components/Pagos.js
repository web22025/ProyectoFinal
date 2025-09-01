import React, { useState, useEffect } from 'react';
import { pagoService } from '../services/pagoService';
import { adultoMayorService, apiUtils } from '../services/api';
import { useAuth } from '../context/AuthContext';

const Pagos = () => {
  const [pagos, setPagos] = useState([]);
  const [adultosMayores, setAdultosMayores] = useState([]);
  const [resumenFinanciero, setResumenFinanciero] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showSubsidioModal, setShowSubsidioModal] = useState(false);
  const [editingPago, setEditingPago] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');
  const [formData, setFormData] = useState({
    descripcion: '',
    monto: '',
    fecha: '',
    pagado: false,
    adulto_mayor_codigo: '',
    tipo_pago: 'Mensualidad',
    metodo_pago: 'Efectivo',
    notas: ''
  });
  const [subsidioData, setSubsidioData] = useState({
    monto: '',
    fecha_aplicacion: '',
    adulto_mayor_codigo: '',
    descripcion: '',
    tipo_subsidio: 'Gubernamental'
  });

  const { hasAnyRole, hasRole } = useAuth();
  const canWrite = hasRole('admin');
  const canDelete = hasAnyRole(['admin']);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [pagosRes, adultosRes, resumenRes] = await Promise.all([
        pagoService.getAll(),
        adultoMayorService.getAll(),
        pagoService.getResumenFinanciero()
      ]);
      if (pagosRes.success) setPagos(pagosRes.data);
      if (adultosRes.success) setAdultosMayores(adultosRes.data);
      if (resumenRes.success) setResumenFinanciero(resumenRes.data);
    } catch (e) {
      apiUtils.showErrorAlert('Error cargando datos de pagos');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubsidioInputChange = (e) => {
    const { name, value } = e.target;
    setSubsidioData(prev => ({ ...prev, [name]: value }));
  };
  const validateForm = () => {
    if (!formData.descripcion || formData.descripcion.length < 3 || formData.descripcion.length > 100) return 'La descripción debe tener entre 3 y 100 caracteres';
    if (!formData.monto || isNaN(formData.monto) || Number(formData.monto) <= 0) return 'El monto debe ser un número mayor a cero';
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
      if (editingPago) {
        console.log('🔧 Actualizando pago con ID:', editingPago.id_pago);
        
        // Mapear los datos correctamente para el backend
        const updateData = {
          monto: formData.monto,
          fecha_vencimiento: formData.fecha,
          estado_pago: formData.pagado ? 'Pagado' : 'Pendiente',
          adulto_mayor_codigo: formData.adulto_mayor_codigo,
          notas: formData.descripcion,
          tipo_pago: formData.tipo_pago || 'Mensualidad',
          metodo_pago: formData.metodo_pago || 'Efectivo'
        };
        
        console.log('📝 Datos a enviar:', updateData);
        await pagoService.update(editingPago.id_pago, updateData);
        apiUtils.showSuccessAlert('Pago actualizado');
      } else {
        // Para crear, mapear también los datos correctamente
        const createData = {
          monto: formData.monto,
          fecha_vencimiento: formData.fecha,
          estado_pago: formData.pagado ? 'Pagado' : 'Pendiente',
          adulto_mayor_codigo: formData.adulto_mayor_codigo,
          notas: formData.descripcion,
          tipo_pago: formData.tipo_pago || 'Mensualidad',
          metodo_pago: formData.metodo_pago || 'Efectivo'
        };
        
        await pagoService.create(createData);
        apiUtils.showSuccessAlert('Pago registrado');
      }
      setShowModal(false);
      resetForm();
      loadData();
    } catch (e) {
      console.error('❌ Error en handleSubmit:', e);
      apiUtils.showErrorAlert('Error guardando pago: ' + (e.message || 'Error desconocido'));
    }
  };

  const handleEdit = (pago) => {
    console.log('📝 Editando pago:', pago);
    setEditingPago(pago);
    setFormData({
      descripcion: pago.notas || pago.descripcion || '',
      monto: pago.monto || '',
      fecha: pago.fecha_vencimiento ? pago.fecha_vencimiento.split('T')[0] : (pago.fecha ? pago.fecha.split('T')[0] : ''),
      pagado: pago.pagado === 1 || pago.estado_pago === 'Pagado' || pago.estado_pago === 'pagado' || false,
      adulto_mayor_codigo: pago.adulto_mayor_codigo || ''
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    const confirmed = await apiUtils.showConfirmDialog(
      `¿Eliminar el pago?`,
      'Sí, eliminar'
    );
    if (confirmed) {
      try {
        await pagoService.delete(id);
        apiUtils.showSuccessAlert('Pago eliminado');
        loadData();
      } catch (e) {
        apiUtils.showErrorAlert('Error eliminando pago');
      }
    }
  };

  const handleMarcarPagado = async (id) => {
    try {
      await pagoService.marcarPagado(id);
      apiUtils.showSuccessAlert('Pago marcado como pagado');
      loadData();
    } catch (e) {
      apiUtils.showErrorAlert('Error marcando como pagado');
    }
  };

  const resetForm = () => {
    setFormData({
      descripcion: '',
      monto: '',
      fecha: '',
      pagado: false,
      adulto_mayor_codigo: '',
      tipo_pago: 'Mensualidad',
      metodo_pago: 'Efectivo',
      notas: ''
    });
    setEditingPago(null);
  };

  const openModal = () => {
    resetForm();
    setShowModal(true);
  };

  const filteredPagos = pagos.filter(p => {
    if (!p) return false;
    const searchableText = (p.notas || '').toLowerCase();
    const adulto = adultosMayores.find(a => a && a.codigo === p.adulto_mayor_codigo);
    const nombreCompleto = adulto ? (adulto.nombre_completo || `${adulto.nombre || ''} ${adulto.apellido || ''}`.trim()) : '';
    const searchInName = nombreCompleto.toLowerCase();
    
    return searchableText.includes(searchTerm.toLowerCase()) || 
           searchInName.includes(searchTerm.toLowerCase()) ||
           searchTerm === '';
  });

  return (
    <div className="container mt-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2>Pagos y Subsidios</h2>
        {canWrite && <button className="btn-standard-success btn-add" onClick={openModal}>Nuevo Pago</button>}
      </div>
      <input
        type="text"
        className="form-control mb-3"
        placeholder="Buscar por notas o nombre del adulto mayor..."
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
                <th>Monto</th>
                <th>Fecha</th>
                <th>Pagado</th>
                <th>Adulto Mayor</th>
                {canWrite && <th>Acciones</th>}
              </tr>
            </thead>
            <tbody>
              {filteredPagos.length === 0 ? (
                <tr><td colSpan={canWrite ? 6 : 5} className="text-center">No hay pagos registrados</td></tr>
              ) : filteredPagos.map(pago => {
                if (!pago) return null;
                const adulto = adultosMayores.find(a => a && a.codigo === pago.adulto_mayor_codigo);
                return (
                  <tr key={pago.id_pago || Math.random()}>
                    <td>{pago.notas || 'Sin descripción'}</td>
                    <td>${(pago.monto || 0).toLocaleString()}</td>
                    <td>{pago.fecha ? new Date(pago.fecha).toLocaleDateString() : ''}</td>
                    <td>
                      {pago.pagado === 1 || pago.estado_pago === 'Pagado' || pago.estado_pago === 'pagado' ? 
                        <span className="badge bg-success">Pagado</span> : 
                        <span className="badge bg-warning text-dark">Pendiente</span>
                      }
                    </td>
                    <td>{adulto ? (adulto.nombre_completo || `${adulto.nombre || ''} ${adulto.apellido || ''}`.trim()) : (pago.adulto_mayor_codigo || 'N/A')}</td>
                    {canWrite && (
                      <td>
                        <button className="btn-standard-primary btn-sm btn-edit" onClick={() => handleEdit(pago)}>Editar</button>
                        {canDelete && <button className="btn-standard-danger btn-sm btn-delete" onClick={() => handleDelete(pago.id_pago)}>Eliminar</button>}
                        {!(pago.pagado === 1 || pago.estado_pago === 'Pagado' || pago.estado_pago === 'pagado') && <button className="btn-standard-success btn-sm" onClick={() => handleMarcarPagado(pago.id_pago)}>Marcar pagado</button>}
                      </td>
                    )}
                  </tr>
                );
              }).filter(Boolean)}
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
                  <h5 className="modal-title">{editingPago ? 'Editar Pago' : 'Nuevo Pago'}</h5>
                  <button type="button" className="btn-close" onClick={() => setShowModal(false)}></button>
                </div>
                <div className="modal-body">
                  <div className="mb-2">
                    <label className="form-label">Descripción</label>
                    <input type="text" className="form-control" name="descripcion" value={formData.descripcion} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Monto</label>
                    <input type="number" className="form-control" name="monto" value={formData.monto} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Fecha</label>
                    <input type="date" className="form-control" name="fecha" value={formData.fecha} onChange={handleInputChange} required />
                  </div>
                  <div className="mb-2">
                    <label className="form-label">Pagado</label>
                    <input type="checkbox" className="form-check-input ms-2" name="pagado" checked={formData.pagado} onChange={handleInputChange} />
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
                  <button type="submit" className="btn-standard-success">{editingPago ? 'Actualizar' : 'Registrar'}</button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Pagos;
