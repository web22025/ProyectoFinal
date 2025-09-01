import React, { useState, useEffect } from 'react';
import { visitanteService } from '../services/visitanteService';
import { useAuth } from '../context/AuthContext';
import { apiUtils } from '../services/api';
import ContactSelector from './ContactSelector';
import './Visitantes.css';

// Componente completamente nuevo para registro de entradas/salidas
const Visitantes = () => {
  const [visitas, setVisitas] = useState([]);
  const [visitantes, setVisitantes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEntradaModal, setShowEntradaModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [visitanteSeleccionado, setVisitanteSeleccionado] = useState('');
  const [visitanteEditando, setVisitanteEditando] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('visitas'); // 'visitas' o 'visitantes'

  const { hasAnyRole } = useAuth();
  const canWrite = hasAnyRole(['admin', 'recepcion', 'enfermeria']);

  useEffect(() => {
    // Limpiar cualquier estado persistente relacionado con visitas
    localStorage.removeItem('editingVisita');
    localStorage.removeItem('showModal');
    localStorage.removeItem('visitaFormData');
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [visitasRes, visitantesRes] = await Promise.all([
        visitanteService.getAll(),
        visitanteService.listarVisitantes()
      ]);
      if (visitasRes.success) setVisitas(visitasRes.data);
      if (visitantesRes.success) setVisitantes(visitantesRes.data);
    } catch (e) {
      console.error('Error cargando datos:', e);
      if (apiUtils.showErrorAlert) {
        apiUtils.showErrorAlert('Error cargando datos');
      }
    } finally {
      setLoading(false);
    }
  };

  const abrirModalEntrada = () => {
    setVisitanteSeleccionado('');
    setShowEntradaModal(true);
  };

  const registrarEntrada = async (e) => {
    e.preventDefault();
    if (!visitanteSeleccionado) {
      if (apiUtils.showErrorAlert) {
        apiUtils.showErrorAlert('Selecciona un visitante');
      }
      return;
    }
    try {
      const res = await visitanteService.registrarEntrada(visitanteSeleccionado);
      if (res.success) {
        if (apiUtils.showSuccessAlert) {
          apiUtils.showSuccessAlert(res.message || 'Entrada registrada');
        }
        setShowEntradaModal(false);
        loadData();
      }
    } catch (e) {
      console.error('Error registrando entrada:', e);
    }
  };

  const registrarSalida = async (registro_id) => {
    try {
      const res = await visitanteService.registrarSalida(registro_id);
      if (res.success) {
        if (apiUtils.showSuccessAlert) {
          apiUtils.showSuccessAlert(res.message || 'Salida registrada');
        }
        loadData();
      }
    } catch (e) {
      console.error('Error registrando salida:', e);
    }
  };

  // Funciones para editar visitantes
  const abrirModalEdicion = async (visitante) => {
    try {
      const res = await visitanteService.getById(visitante.id_visitante);
      if (res.success) {
        setVisitanteEditando(res.data);
        setShowEditModal(true);
      }
    } catch (e) {
      console.error('Error cargando visitante:', e);
    }
  };

  const guardarEdicion = async (e) => {
    e.preventDefault();
    if (!visitanteEditando) return;
    
    try {
      const res = await visitanteService.update(visitanteEditando.id_visitante, visitanteEditando);
      if (res.success) {
        if (apiUtils.showSuccessAlert) {
          apiUtils.showSuccessAlert('Visitante actualizado exitosamente');
        }
        setShowEditModal(false);
        setVisitanteEditando(null);
        loadData();
      }
    } catch (e) {
      console.error('Error actualizando visitante:', e);
    }
  };

  const handleInputChange = (campo, valor) => {
    setVisitanteEditando(prev => ({
      ...prev,
      [campo]: valor
    }));
  };

  const filteredVisitas = visitas.filter(v =>
    (v.nombre && `${v.nombre} ${v.apellido}`.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (v.cedula && v.cedula.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (v.nombre_adulto && v.nombre_adulto.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const filteredVisitantes = visitantes.filter(v =>
    (v.nombre && `${v.nombre} ${v.apellido}`.toLowerCase().includes(searchTerm.toLowerCase())) ||
    (v.cedula && v.cedula.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="container mt-4 visitantes-container">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h2 className="visitantes-title">Gestión de Visitas</h2>
        {canWrite && activeTab === 'visitas' && (
          <button className="btn-standard-success btn-add" onClick={abrirModalEntrada}>
            <i className="bi bi-door-open"></i> Registrar entrada
          </button>
        )}
      </div>

      {/* Pestañas */}
      <ul className="nav nav-tabs mb-3">
        <li className="nav-item">
          <button 
            className={`nav-link ${activeTab === 'visitas' ? 'active' : ''}`}
            onClick={() => setActiveTab('visitas')}
          >
            <i className="bi bi-list-check"></i> Registro de Visitas
          </button>
        </li>
        <li className="nav-item">
          <button 
            className={`nav-link ${activeTab === 'visitantes' ? 'active' : ''}`}
            onClick={() => setActiveTab('visitantes')}
          >
            <i className="bi bi-people"></i> Gestión de Visitantes
          </button>
        </li>
      </ul>

      {/* Buscador */}
      <input
        type="text"
        className="form-control search-input mb-3"
        placeholder={activeTab === 'visitas' ? 
          "Buscar por visitante, cédula o adulto mayor..." : 
          "Buscar visitantes por nombre o cédula..."
        }
        value={searchTerm}
        onChange={e => setSearchTerm(e.target.value)}
      />

      {loading ? (
        <div className="text-center my-5">
          <div className="spinner-border loading-spinner" role="status">
            <span className="visually-hidden">Cargando...</span>
          </div>
        </div>
      ) : (
        <>
          {/* Pestaña de Visitas */}
          {activeTab === 'visitas' && (
            <div className="table-responsive">
              <table className="table visitantes-table">
                <thead>
                  <tr>
                    <th>Visitante</th>
                    <th>Cédula</th>
                    <th>Parentesco</th>
                    <th>Adulto Mayor</th>
                    <th>Entrada</th>
                    <th>Salida</th>
                    {canWrite && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredVisitas.length === 0 ? (
                    <tr>
                      <td colSpan={canWrite ? 7 : 6} className="text-center empty-message">
                        No hay visitas registradas
                      </td>
                    </tr>
                  ) : (
                    filteredVisitas.map(v => (
                      <tr key={v.id}>
                        <td>{v.nombre} {v.apellido}</td>
                        <td>{v.cedula}</td>
                        <td>{v.parentesco || '-'}</td>
                        <td>{v.nombre_adulto}</td>
                        <td className="fecha-entrada">
                          {v.hora_entrada 
                            ? (apiUtils.formatDateTime 
                              ? apiUtils.formatDateTime(v.hora_entrada)
                              : new Date(v.hora_entrada).toLocaleString())
                            : '-'
                          }
                        </td>
                        <td className="fecha-salida">
                          {v.hora_salida 
                            ? (apiUtils.formatDateTime 
                              ? apiUtils.formatDateTime(v.hora_salida)
                              : new Date(v.hora_salida).toLocaleString())
                            : '-'
                          }
                        </td>
                        {canWrite && (
                          <td>
                            {!v.hora_salida ? (
                              <button 
                                className="btn-standard-warning" 
                                onClick={() => registrarSalida(v.id)}
                              >
                                <i className="bi bi-door-closed"></i> Registrar salida
                              </button>
                            ) : (
                              <span className="estado-completada">Completada</span>
                            )}
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pestaña de Visitantes */}
          {activeTab === 'visitantes' && (
            <div className="table-responsive">
              <table className="table visitantes-table">
                <thead>
                  <tr>
                    <th>Nombre</th>
                    <th>Apellido</th>
                    <th>Cédula</th>
                    <th>Teléfono</th>
                    <th>Autorización</th>
                    {canWrite && <th>Acciones</th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredVisitantes.length === 0 ? (
                    <tr>
                      <td colSpan={canWrite ? 6 : 5} className="text-center empty-message">
                        No hay visitantes registrados
                      </td>
                    </tr>
                  ) : (
                    filteredVisitantes.map(v => {
                      // Determinar la clase del badge según la autorización
                      let badgeClass = 'badge-no-autorizado';
                      let autorizacionText = v.autorizacion;
                      
                      if (v.autorizacion === 'AUTORIZADO' || v.autorizacion === 'Autorizado') {
                        badgeClass = 'badge-autorizado';
                        autorizacionText = 'AUTORIZADO';
                      } else if (v.autorizacion === 'PENDIENTE' || v.autorizacion === 'Pendiente') {
                        badgeClass = 'badge-pendiente';
                        autorizacionText = 'PENDIENTE';
                      } else {
                        autorizacionText = 'NO AUTORIZADO';
                      }

                      return (
                        <tr key={v.id_visitante}>
                          <td>{v.nombre}</td>
                          <td>{v.apellido}</td>
                          <td>{v.cedula}</td>
                          <td>{v.numero_de_telefono || '-'}</td>
                          <td>
                            <span className={`badge ${badgeClass}`}>
                              {autorizacionText}
                            </span>
                          </td>
                          {canWrite && (
                            <td>
                              <button 
                                className="btn-standard-primary btn-sm btn-edit" 
                                onClick={() => abrirModalEdicion(v)}
                              >
                                <i className="bi bi-pencil"></i>
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {/* Modal para registrar entrada */}
      {showEntradaModal && (
        <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog">
            <div className="modal-content">
              <form onSubmit={registrarEntrada}>
                <div className="modal-header">
                  <h5 className="modal-title">Registrar entrada</h5>
                  <button 
                    type="button" 
                    className="btn-close" 
                    onClick={() => setShowEntradaModal(false)}
                    aria-label="Close"
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="mb-3">
                    <label className="form-label">Visitante</label>
                    <select 
                      className="form-select" 
                      value={visitanteSeleccionado} 
                      onChange={e => setVisitanteSeleccionado(e.target.value)} 
                      required
                    >
                      <option value="">Seleccione un visitante...</option>
                      {visitantes.map(v => (
                        <option key={v.id_visitante} value={v.id_visitante}>
                          {v.nombre} {v.apellido} - {v.cedula}
                          {v.autorizacion !== 'Autorizado' && ' (NO AUTORIZADO)'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="alert alert-info mb-0">
                    <i className="bi bi-info-circle"></i>
                    Solo visitantes en estado "Autorizado" podrán ingresar.
                  </div>
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn-standard-secondary" 
                    onClick={() => setShowEntradaModal(false)}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn-standard-success">
                    <i className="bi bi-door-open"></i> Registrar entrada
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal para editar visitante */}
      {showEditModal && visitanteEditando && (
        <div className="modal show d-block" tabIndex="-1" style={{backgroundColor: 'rgba(0,0,0,0.5)'}}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <form onSubmit={guardarEdicion}>
                <div className="modal-header">
                  <h5 className="modal-title">Editar Visitante</h5>
                  <button 
                    type="button" 
                    className="btn-close" 
                    onClick={() => {setShowEditModal(false); setVisitanteEditando(null);}}
                    aria-label="Close"
                  ></button>
                </div>
                <div className="modal-body">
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Nombre</label>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={visitanteEditando.nombre || ''}
                          onChange={e => handleInputChange('nombre', e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Apellido</label>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={visitanteEditando.apellido || ''}
                          onChange={e => handleInputChange('apellido', e.target.value)}
                          required
                        />
                      </div>
                    </div>
                  </div>
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Cédula</label>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={visitanteEditando.cedula || ''}
                          onChange={e => handleInputChange('cedula', e.target.value)}
                          required
                        />
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Teléfono</label>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={visitanteEditando.numero_de_telefono || ''}
                          onChange={e => handleInputChange('numero_de_telefono', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  <div className="mb-3">
                    <label className="form-label">Dirección</label>
                    <input 
                      type="text" 
                      className="form-control" 
                      value={visitanteEditando.direccion || ''}
                      onChange={e => handleInputChange('direccion', e.target.value)}
                    />
                  </div>
                  <div className="row">
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Autorización</label>
                        <select 
                          className="form-select" 
                          value={visitanteEditando.autorizacion || ''}
                          onChange={e => handleInputChange('autorizacion', e.target.value)}
                          required
                        >
                          <option value="">Seleccionar...</option>
                          <option value="AUTORIZADO">AUTORIZADO</option>
                          <option value="NO AUTORIZADO">NO AUTORIZADO</option>
                        </select>
                      </div>
                    </div>
                    <div className="col-md-6">
                      <div className="mb-3">
                        <label className="form-label">Código Adulto Mayor</label>
                        <input 
                          type="text" 
                          className="form-control" 
                          value={visitanteEditando.adulto_mayor_codigo || ''}
                          onChange={e => handleInputChange('adulto_mayor_codigo', e.target.value)}
                        />
                      </div>
                    </div>
                  </div>
                  
                  {/* Selector de contactos familiares */}
                  {visitanteEditando.adulto_mayor_codigo && (
                    <div className="mb-3">
                      <ContactSelector 
                        id_adulto_mayor={visitanteEditando.adulto_mayor_codigo}
                        onContactSelect={(contactoData) => {
                          setVisitanteEditando(prev => ({
                            ...prev,
                            nombre: contactoData.nombre_completo.split(' ')[0] || prev.nombre,
                            apellido: contactoData.nombre_completo.split(' ').slice(1).join(' ') || prev.apellido,
                            numero_de_telefono: contactoData.telefono1 || prev.numero_de_telefono
                          }));
                        }}
                      />
                    </div>
                  )}
                </div>
                <div className="modal-footer">
                  <button 
                    type="button" 
                    className="btn-standard-secondary" 
                    onClick={() => {setShowEditModal(false); setVisitanteEditando(null);}}
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="btn-standard-success">
                    <i className="bi bi-save"></i> Guardar Cambios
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

export default Visitantes;
