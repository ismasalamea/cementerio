import React, { useState } from 'react';
import './styles.css';
import App from '../App/App';

const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3000';

function LoginButton() {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [user, setUser] = useState(null);
  const [token, setToken] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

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
    return <App user={user} token={token} onLogout={handleLogout} />;
  }

  return (
    <main className="app">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-content">
          <div className="login-image">
            <img
              alt="GAD de la Parroquia Sayausí"
              src="https://res.cloudinary.com/curso-node-jism/image/upload/v1661789319/sayausi/logo_qh6nxj.jpg"
            />
          </div>
          <div className="login-form">
            <header className="login-header">
              <h2 id="login-title">Iniciar sesión</h2>
              <p className="subtitle">Sistema de Administración del Cementerio</p>
            </header>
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
          <div className="footer-copy">© {new Date().getFullYear()} PC Web Soluciones</div>
        </footer>
      </section>
    </main>
  );
}

export default LoginButton;
