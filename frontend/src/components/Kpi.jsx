import React from 'react';

const Kpi = ({ icon, label, value, tone = 'brand', trend }) => {
  const getIconStyles = (tone) => {
    switch (tone) {
      case 'ok':
        return {
          background: 'var(--secondary-100)',
          color: 'var(--secondary-600)'
        };
      case 'warn':
        return {
          background: '#fef3c7',
          color: '#d97706'
        };
      case 'danger':
        return {
          background: '#fee2e2',
          color: '#dc2626'
        };
      case 'brand':
        return {
          background: 'var(--primary-100)',
          color: 'var(--primary-600)'
        };
      default:
        return {
          background: 'var(--primary-100)',
          color: 'var(--primary-600)'
        };
    }
  };

  const getGradient = (tone) => {
    switch (tone) {
      case 'ok': return 'var(--gradient-secondary)';
      case 'warn': return 'var(--gradient-warm)';
      case 'danger': return 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)';
      case 'brand': return 'var(--gradient-primary)';
      default: return 'var(--gradient-primary)';
    }
  };

  const iconStyles = getIconStyles(tone);

  return (
    <div className="kpi-modern">
      <div className="kpi-modern-header">
        <div className="kpi-modern-icon" style={iconStyles}>
          <i className={`bi ${icon}`}></i>
        </div>
        {trend && (
          <div className={`kpi-modern-trend ${trend.direction}`}>
            <i className={`bi bi-arrow-${trend.direction === 'positive' ? 'up' : 'down'}`}></i>
            {trend.value}
          </div>
        )}
      </div>
      
      <div className="kpi-modern-value">
        {value}
      </div>
      
      <div className="kpi-modern-label">
        {label}
      </div>
      
      <div 
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '4px',
          background: getGradient(tone),
          borderRadius: 'var(--radius-xl) var(--radius-xl) 0 0'
        }}
      />
    </div>
  );
};

export default Kpi;
