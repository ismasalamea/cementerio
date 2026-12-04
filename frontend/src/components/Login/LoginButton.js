import React, { useEffect, useState } from 'react';
import './styles.css';
import App from '../App/App';

const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3000';
const defaultSystemTitle = 'Cementerio de Sayausí';
const defaultSystemConfig = {
  titulo: defaultSystemTitle,
  direccion: '',
  telefono: '',
  correo: '',
  logoUrl: ''
};

function LoginButton() {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [systemConfig, setSystemConfig] = useState(defaultSystemConfig);
  const [configurationError, setConfigurationError] = useState('');
  const systemTitle = systemConfig.titulo;

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    const loadSystemConfig = async () => {
      try {
        const response = await fetch(`${apiUrl}/api/configuracion`, {
          signal: controller.signal
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        if (typeof data.titulo !== 'string' || !data.titulo.trim()) {
          throw new Error('La respuesta no contiene un título válido.');
        }
        if (!active) return;
        setSystemConfig({
          ...defaultSystemConfig,
          ...data,
          titulo: data.titulo.trim()
        });
        setConfigurationError('');
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Error al cargar la configuración del sistema:', error);
          if (active) setConfigurationError('No se pudo cargar el nombre configurado del sistema.');
        }
      }
    };

    loadSystemConfig();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  useEffect(() => {
    document.title = systemTitle;
  }, [systemTitle]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setLoading(true);

    try {
      const response = await fetch(`${apiUrl}/api/usuarios/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usuario, contrasena })
      });
      const data = await response.json();

      if (!response.ok) {
        setErrorMessage(data.msg || 'No se pudo iniciar sesión.');
        return;
      }

      setUser(data.user);
      setToken(data.token);
      setContrasena('');
    } catch (error) {
      console.error('Error al iniciar sesión:', error);
      setErrorMessage('No se pudo conectar con el servidor. Inténtalo nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    setUser(null);
    setToken('');
    setUsuario('');
    setContrasena('');
    setErrorMessage('');
  };

  if (user && token) {
    return (
      <App
        user={user}
        token={token}
        systemConfig={systemConfig}
        onConfigChange={setSystemConfig}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <main className="app">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-content">
          <div className="login-image">
            <div className="login-brand">
              {systemConfig.logoUrl && (
                <img src={systemConfig.logoUrl} alt={`Logo de ${systemTitle}`} />
              )}
              <div className="login-brand-copy">
                <h2>{systemTitle}</h2>
              </div>
            </div>
          </div>
          <div className="login-form">
            <header className="login-header">
              <span className="login-eyebrow">PORTAL ADMINISTRATIVO</span>
              <h1 id="login-title">Bienvenido</h1>
              <p className="subtitle">Ingresa tus credenciales para continuar.</p>
            </header>
            {configurationError && (
              <p className="configuration-warning" role="status">{configurationError}</p>
            )}
            <form className="form" onSubmit={handleSubmit}>
              <div className="field">
                <label htmlFor="login-usuario">Usuario</label>
                <input
                  autoComplete="username"
                  id="login-usuario"
                  name="usuario"
                  onChange={(event) => setUsuario(event.target.value)}
                  required
                  type="text"
                  value={usuario}
                />
              </div>
              <div className="field">
                <label htmlFor="login-contrasena">Contraseña</label>
                <input
                  autoComplete="current-password"
                  id="login-contrasena"
                  name="contrasena"
                  onChange={(event) => setContrasena(event.target.value)}
                  required
                  type="password"
                  value={contrasena}
                />
              </div>
              {errorMessage && (
                <div className="error" role="alert" aria-live="polite">
                  {errorMessage}
                </div>
              )}
              <div className="actions">
                <button className="btn" disabled={loading} type="submit">
                  {loading ? 'Ingresando…' : 'Ingresar'}
                </button>
              </div>
            </form>
          </div>
        </div>
        <footer className="login-footer">
          {(systemConfig.direccion || systemConfig.telefono || systemConfig.correo) && (
            <div className="login-contact" aria-label="Datos de contacto">
              {systemConfig.direccion && <span>{systemConfig.direccion}</span>}
              {systemConfig.telefono && (
                <a href={`tel:${systemConfig.telefono}`}>{systemConfig.telefono}</a>
              )}
              {systemConfig.correo && (
                <a href={`mailto:${systemConfig.correo}`}>{systemConfig.correo}</a>
              )}
            </div>
          )}
          <div className="footer-copy">© {new Date().getFullYear()} {systemTitle}</div>
        </footer>
      </section>
    </main>
  );
}

export default LoginButton;
