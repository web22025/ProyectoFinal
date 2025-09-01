import api from '../api';
import medicamentoService from './medicamentoService';

const API_URL = '/historial-medico';

export const historialMedicoService = {
  // FUNCIONES BÁSICAS
  getAll: async () => {
    const res = await api.get(API_URL);
    return res.data;
  },
  getByAdulto: async (codigo_adulto) => {
    const res = await api.get(`${API_URL}/adulto/${codigo_adulto}`);
    return res.data;
  },
  
  // RF #3 - FUNCIÓN PRINCIPAL: Consulta integral por cédula
  getByCedula: async (cedula) => {
    const res = await api.get(`${API_URL}/cedula/${cedula}`);
    return res.data;
  },

  // RF #3 - FUNCIONES AVANZADAS
  getResumenEstadistico: async (cedula) => {
    const res = await api.get(`${API_URL}/estadisticas/${cedula}`);
    return res.data;
  },

  buscarAvanzado: async (filtros) => {
    const params = new URLSearchParams();
    
    // Agregar filtros como query parameters
    Object.keys(filtros).forEach(key => {
      if (filtros[key] !== undefined && filtros[key] !== null && filtros[key] !== '') {
        params.append(key, filtros[key]);
      }
    });

    const res = await api.get(`${API_URL}/buscar?${params.toString()}`);
    return res.data;
  },

  exportarHistorial: async (cedula, formato = 'json') => {
    const res = await api.get(`${API_URL}/exportar/${cedula}?formato=${formato}`);
    return res.data;
  },

  // FUNCIONES DE MODIFICACIÓN
  create: async (data) => {
    const res = await api.post(API_URL, data);
    return res.data;
  },
  update: async (id, data) => {
    const res = await api.put(`${API_URL}/${id}`, data);
    return res.data;
  },
  delete: async (id) => {
    const res = await api.delete(`${API_URL}/${id}`);
    return res.data;
  },

  // UTILIDADES PARA RF #3
  formatearFecha: (fecha) => {
    if (!fecha) return 'N/A';
    return new Date(fecha).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  },

  calcularDiasDesde: (fecha) => {
    if (!fecha) return null;
    const ahora = new Date();
    const fechaObj = new Date(fecha);
    const diffTime = Math.abs(ahora - fechaObj);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  },

  // Validaciones para RF #3
  validarCedula: (cedula) => {
    if (!cedula || cedula.trim().length < 6) {
      return { valida: false, mensaje: 'La cédula debe tener al menos 6 caracteres' };
    }
    if (!/^\d+$/.test(cedula.trim())) {
      return { valida: false, mensaje: 'La cédula debe contener solo números' };
    }
    return { valida: true };
  },

  // Procesar respuesta integral para mostrar en frontend
  procesarHistorialIntegral: (data) => {
    if (!data || !data.historialIntegral) {
      return null;
    }

    const integral = data.historialIntegral;
    
    return {
      paciente: {
        ...integral.informacionPersonal,
        edad: integral.informacionPersonal.edad || 'N/A',
        tiempoIngreso: integral.informacionPersonal.fecha_de_ingreso 
          ? historialMedicoService.calcularDiasDesde(integral.informacionPersonal.fecha_de_ingreso) + ' días'
          : 'N/A'
      },
      resumen: {
        totalEventos: integral.resumen.totalEventosMedicos,
        medicamentosActivos: integral.resumen.medicamentosActivos,
        ultimaRevision: integral.resumen.ultimaRevision 
          ? historialMedicoService.formatearFecha(integral.resumen.ultimaRevision)
          : 'Sin revisiones',
        diasSinRevision: integral.resumen.diasDesdeUltimaRevision
      },
      secciones: {
        historialMedico: integral.historialMedico || [],
        medicamentosActivos: integral.medicamentos.activos || [],
        medicamentosHistoricos: integral.medicamentos.historicos || [],
        revisionesDiarias: integral.revisionesDiarias || [],
        contactos: integral.contactos || [],
        estadoFinanciero: integral.estadoFinanciero || {}
      },
      alertas: {
        necesitaRevision: integral.resumen.diasDesdeUltimaRevision > 7,
        muchosMedicamentos: integral.resumen.medicamentosActivos > 5,
        sinEventosRecientes: integral.resumen.diasDesdeUltimaRevision > 30
      }
    };
  },

  // INTEGRACIÓN CON MÓDULO DE MEDICAMENTOS
  getMedicamentosIntegrados: async (codigoAdulto) => {
    try {
      // Obtener medicamentos del módulo principal
      const response = await medicamentoService.getByAdulto(codigoAdulto);
      
      if (response.data.success) {
        const medicamentos = response.data.data || [];
        
        // Clasificar medicamentos por estado
        const activos = medicamentos.filter(med => 
          !med.fecha_fin || new Date(med.fecha_fin) > new Date()
        );
        
        const historicos = medicamentos.filter(med => 
          med.fecha_fin && new Date(med.fecha_fin) <= new Date()
        );

        return {
          success: true,
          data: {
            activos: activos.map(med => ({
              ...med,
              nombre_del_medicamento: med.nombre,
              estado: 'Activo',
              diasTranscurridos: med.fecha_inicio ? 
                Math.floor((new Date() - new Date(med.fecha_inicio)) / (1000 * 60 * 60 * 24)) : 0
            })),
            historicos: historicos.map(med => ({
              ...med,
              nombre_del_medicamento: med.nombre,
              estado: 'Finalizado',
              diasTratamiento: med.fecha_inicio && med.fecha_fin ? 
                Math.floor((new Date(med.fecha_fin) - new Date(med.fecha_inicio)) / (1000 * 60 * 60 * 24)) : 0
            })),
            total: medicamentos
          }
        };
      }
      
      return { success: false, data: { activos: [], historicos: [], total: [] } };
    } catch (error) {
      console.error('Error obteniendo medicamentos integrados:', error);
      return { success: false, data: { activos: [], historicos: [], total: [] } };
    }
  },

  // FUNCIÓN MEJORADA: getByCedula con integración de medicamentos reales
  getByCedulaIntegrado: async (cedula) => {
    try {
      // Obtener historial básico
      const historialResponse = await historialMedicoService.getByCedula(cedula);
      
      if (historialResponse.success && historialResponse.data.historialIntegral) {
        const integral = historialResponse.data.historialIntegral;
        const codigoAdulto = integral.informacionPersonal.codigo;
        
        // Obtener medicamentos reales del módulo de medicamentos
        const medicamentosReales = await historialMedicoService.getMedicamentosIntegrados(codigoAdulto);
        
        // Reemplazar medicamentos con datos reales
        if (medicamentosReales.success) {
          integral.medicamentos = medicamentosReales.data;
          
          // Actualizar resumen con datos reales
          integral.resumen.medicamentosActivos = medicamentosReales.data.activos.length;
          integral.resumen.medicamentosHistoricos = medicamentosReales.data.historicos.length;
          integral.resumen.totalMedicamentos = medicamentosReales.data.total.length;
        }
        
        return {
          success: true,
          data: {
            historialIntegral: integral
          }
        };
      }
      
      return historialResponse;
    } catch (error) {
      console.error('Error en getByCedulaIntegrado:', error);
      return { success: false, message: 'Error obteniendo historial integrado' };
    }
  },

  // PRESCRIBIR MEDICAMENTO (conecta Gestión de Medicamentos con RF #3)
  prescribirMedicamento: async (datosReceta) => {
    try {
      const response = await medicamentoService.create({
        nombre: datosReceta.nombreMedicamento,
        dosis: datosReceta.dosis,
        frecuencia: datosReceta.frecuencia,
        fecha_inicio: datosReceta.fechaInicio || new Date().toISOString().split('T')[0],
        fecha_fin: datosReceta.fechaFin,
        observaciones: datosReceta.observaciones,
        adulto_mayor_codigo: datosReceta.codigoAdulto,
        medico_prescriptor: datosReceta.medicoPrescriptor || 'Sistema'
      });
      
      return response.data;
    } catch (error) {
      console.error('Error prescribiendo medicamento:', error);
      return { success: false, message: 'Error al prescribir medicamento' };
    }
  },

  // FINALIZAR MEDICAMENTO
  finalizarMedicamento: async (idMedicamento, razon = 'Tratamiento completado') => {
    try {
      const response = await medicamentoService.update(idMedicamento, {
        fecha_fin: new Date().toISOString().split('T')[0],
        observaciones: `Finalizado: ${razon}`
      });
      
      return response.data;
    } catch (error) {
      console.error('Error finalizando medicamento:', error);
      return { success: false, message: 'Error al finalizar medicamento' };
    }
  }
};
