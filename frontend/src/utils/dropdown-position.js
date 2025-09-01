// Snippet JavaScript para Posicionamiento Inteligente de Dropdown

/**
 * Ajusta automáticamente la posición del dropdown para evitar que se salga de la pantalla
 * @param {HTMLElement} dropdown - Elemento del dropdown
 * @param {HTMLElement} trigger - Elemento que activa el dropdown (botón)
 */
export function adjustDropdownPosition(dropdown, trigger) {
  if (!dropdown || !trigger) return;

  const dropdownRect = dropdown.getBoundingClientRect();
  const triggerRect = trigger.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  // Reset positioning
  dropdown.style.left = 'auto';
  dropdown.style.right = '0';
  dropdown.style.top = '100%';
  dropdown.style.bottom = 'auto';

  // Verificar si se sale por la derecha
  if (dropdownRect.right > viewportWidth - 20) {
    dropdown.style.right = '0';
    dropdown.style.left = 'auto';
  }

  // Verificar si se sale por la izquierda
  if (dropdownRect.left < 20) {
    dropdown.style.left = '0';
    dropdown.style.right = 'auto';
  }

  // Verificar si se sale por abajo
  if (dropdownRect.bottom > viewportHeight - 20) {
    dropdown.style.top = 'auto';
    dropdown.style.bottom = '100%';
    dropdown.style.marginBottom = '8px';
    dropdown.style.marginTop = '0';
  }
}

/**
 * Hook de React para manejar el posicionamiento del dropdown
 */
export function useDropdownPosition() {
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    const handleResize = () => {
      if (dropdownRef.current && triggerRef.current) {
        adjustDropdownPosition(dropdownRef.current, triggerRef.current);
      }
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('scroll', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('scroll', handleResize);
    };
  }, []);

  const showDropdown = useCallback(() => {
    if (dropdownRef.current && triggerRef.current) {
      // Pequeño delay para asegurar que el dropdown esté renderizado
      setTimeout(() => {
        adjustDropdownPosition(dropdownRef.current, triggerRef.current);
      }, 10);
    }
  }, []);

  return { dropdownRef, triggerRef, showDropdown };
}

/**
 * Función para cerrar dropdown al hacer clic fuera
 */
export function useClickOutside(ref, callback) {
  useEffect(() => {
    function handleClickOutside(event) {
      if (ref.current && !ref.current.contains(event.target)) {
        callback();
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [ref, callback]);
}

/**
 * Implementación completa para componente de dropdown
 */
export const DropdownComponent = ({ children, trigger, className = '' }) => {
  const [isOpen, setIsOpen] = useState(false);
  const { dropdownRef, triggerRef, showDropdown } = useDropdownPosition();
  
  useClickOutside(dropdownRef, () => setIsOpen(false));

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
    if (!isOpen) {
      showDropdown();
    }
  };

  return (
    <div className={`dropdown-container ${className}`} ref={triggerRef}>
      <button 
        onClick={toggleDropdown}
        className="dropdown-trigger"
        aria-expanded={isOpen}
        aria-haspopup="true"
      >
        {trigger}
      </button>
      
      {isOpen && (
        <div 
          ref={dropdownRef}
          className="user-dropdown-menu"
          role="menu"
          aria-labelledby="user-menu-button"
        >
          {children}
        </div>
      )}
    </div>
  );
};

// Utilidad para detectar si el elemento está fuera del viewport
export function isElementOutOfViewport(element) {
  const rect = element.getBoundingClientRect();
  return (
    rect.bottom < 0 ||
    rect.right < 0 ||
    rect.left > window.innerWidth ||
    rect.top > window.innerHeight
  );
}

// CSS-in-JS para aplicar estilos dinámicamente
export const dropdownStyles = {
  container: {
    position: 'relative',
    display: 'inline-block',
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    right: 0,
    zIndex: 9999,
    minWidth: '220px',
    backgroundColor: 'white',
    border: '1px solid #e5e7eb',
    borderRadius: '12px',
    boxShadow: '0 10px 25px rgba(0, 0, 0, 0.15)',
    overflow: 'hidden',
  },
  item: {
    padding: '12px 24px',
    color: '#374151',
    textDecoration: 'none',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    transition: 'background-color 0.15s ease',
    border: 'none',
    background: 'none',
    width: '100%',
    textAlign: 'left',
    fontSize: '14px',
    cursor: 'pointer',
  },
  itemHover: {
    backgroundColor: '#f3f4f6',
  },
};