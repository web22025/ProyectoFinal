import React from 'react';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider, useNotifications } from './context/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import './styles/modern-theme.css';
import './styles/standard-buttons.css';
import LoginX from './components/LoginX';
import Dashboard from './components/Dashboard';
import ContactosFamiliares from './components/ContactosFamiliares';
import HistorialMedico from './components/HistorialMedico';
import ConsultaHistorial from './components/ConsultaHistorial';
import Pagos from './components/Pagos';
import Medicamentos from './components/Medicamentos';
import Visitantes from './components/Visitantes';
import GestionPersonal from './components/GestionPersonal';
import ModuleDeprecated from './components/ModuleDeprecated';
import GestionAuditoria from './components/GestionAuditoria';
import GestionRoles from './components/GestionRoles';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import AdultosMayores from './components/AdultosMayores';
import AdultoMayorDetail from './components/AdultoMayorDetail';
import GestionMedica from './components/GestionMedica';

function App() {
  return (
    <Router>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            <Route path="/login" element={<LoginX />} />
            {/* Acceso público para consultar historial médico sin login */}
            <Route path="/consulta-historial" element={<ConsultaHistorial />} />
            <Route path="/*" element={<AppLayout />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </Router>
  );
}
// Componente de layout principal para las rutas protegidas
const AppLayout = () => {
  const notifications = useNotifications();

  // Iniciar notificaciones cuando se carga el layout
  React.useEffect(() => {
    if (notifications && notifications.startPolling) {
      notifications.startPolling(30000); // Poll cada 30 segundos
    }
    
    return () => {
      if (notifications && notifications.stopPolling) {
        notifications.stopPolling();
      }
    };
  }, [notifications]);

  return (
    <>
      <Navbar />
      <div className="container-fluid">
        <div className="row">
          <Sidebar />
          <main className="col-md-9 ms-sm-auto col-lg-10 px-md-4">
            <div className="main-content">
              <Routes>
                {/* Al entrar, ir directo al dashboard principal */}
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                {/* Panel principal - todos pueden verlo */}
                <Route 
                  path="/dashboard" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria', 'consulta', 'empleado']}>
                      <Dashboard />
                    </ProtectedRoute>
                  } 
                />
                {/* Lista de residentes - visible para todos */}
                <Route 
                  path="/adultos-mayores" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria', 'consulta', 'empleado']}>
                      <AdultosMayores />
                    </ProtectedRoute>
                  } 
                />
                {/* Detalle de adulto mayor con contactos */}
                <Route 
                  path="/adultos-mayores/:codigo" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria', 'consulta', 'empleado']}>
                      <AdultoMayorDetail />
                    </ProtectedRoute>
                  } 
                />
                {/* Gestión de medicamentos - solo personal autorizado */}
                <Route 
                  path="/medicamentos" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria']}>
                      <Medicamentos />
                    </ProtectedRoute>
                  } 
                />
                {/* Control de visitas - acceso general */}
                <Route 
                  path="/visitas" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria', 'consulta', 'empleado']}>
                      <Visitantes />
                    </ProtectedRoute>
                  } 
                />
                {/* Administración de pagos - solo administradores */}
                <Route 
                  path="/pagos" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <Pagos />
                    </ProtectedRoute>
                  } 
                />
                {/* Gestión de Personal Unificada - acceso escalonado */}
                <Route 
                  path="/personal" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria', 'consulta']}>
                      <GestionPersonal />
                    </ProtectedRoute>
                  } 
                />
                {/* Rutas de módulos deprecados - con redirección */}
                <Route 
                  path="/trabajadores" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <ModuleDeprecated 
                        oldModuleName="Trabajadores" 
                        newModulePath="/personal"
                        newModuleName="Gestión de Personal"
                        redirectAfter={5}
                      />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/usuarios" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <ModuleDeprecated 
                        oldModuleName="Gestión de Usuarios" 
                        newModulePath="/personal"
                        newModuleName="Gestión de Personal"
                        redirectAfter={5}
                      />
                    </ProtectedRoute>
                  } 
                />
                {/* Auditoría del sistema - solo admin */}
                <Route 
                  path="/auditoria" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <GestionAuditoria />
                    </ProtectedRoute>
                  } 
                />
                {/* Gestión de roles y permisos - solo admin */}
                <Route 
                  path="/roles" 
                  element={
                    <ProtectedRoute requiredRoles={['admin']}>
                      <GestionRoles />
                    </ProtectedRoute>
                  } 
                />
                {/* Datos de familiares - acceso general */}
                <Route 
                  path="/contactos-familiares" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria', 'consulta']}>
                      <ContactosFamiliares />
                    </ProtectedRoute>
                  } 
                />
                {/* Gestión médica integral - profesionales únicamente */}
                <Route 
                  path="/gestion-medica" 
                  element={
                    <ProtectedRoute requiredRoles={['admin', 'enfermeria', 'consulta']}>
                      <GestionMedica />
                    </ProtectedRoute>
                  } 
                />
                {/* Página no encontrada - mensaje amigable */}
                <Route path="*" element={
                  <div className="container-fluid">
                    <div className="row justify-content-center">
                      <div className="col-md-6">
                        <div className="card mt-5">
                          <div className="card-body text-center">
                            <i className="bi bi-exclamation-triangle display-1 text-warning"></i>
                            <h3 className="mt-3">Página no encontrada</h3>
                            <p className="text-muted">
                              La página que buscas no existe o ha sido movida.
                            </p>
                            <button 
                              className="btn btn-primary"
                              onClick={() => window.history.back()}
                            >
                              Volver
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                } />
              </Routes>
            </div>
          </main>
        </div>
      </div>
    </>
  );
};

export default App;
