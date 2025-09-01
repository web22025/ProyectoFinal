// apiUtils.js
import Swal from 'sweetalert2';

export const apiUtils = {
  showSuccessAlert: (message) => {
    Swal.fire({
      icon: 'success',
      title: 'Éxito',
      text: message,
      timer: 2000,
      showConfirmButton: false
    });
  },
  showErrorAlert: (message) => {
    Swal.fire({
      icon: 'error',
      title: 'Error',
      text: message,
      timer: 2500,
      showConfirmButton: false
    });
  },
  showConfirmDialog: async (message) => {
    const result = await Swal.fire({
      title: '¿Estás seguro?',
      text: message,
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#3085d6',
      cancelButtonColor: '#d33',
      confirmButtonText: 'Sí',
      cancelButtonText: 'No'
    });
    return result.isConfirmed;
  },
  formatDate: (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-ES');
  },
  getAuthHeaders: () => {
    const token = localStorage.getItem('token');
    return {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
  }
};

export default apiUtils;
