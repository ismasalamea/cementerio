import { Component } from 'react';
import { Icon } from 'semantic-ui-react';
import './App.css';
import CemeteryManager from '../CemeteryManager/CemeteryManager';
import SettingsManager from '../SettingsManager/SettingsManager';
import UsersManager from '../UsersManager/UsersManager';

class App extends Component {
  constructor(props) {
    super(props);
    this.server = process.env.REACT_APP_API_URL || 'http://localhost:3000';
    this.state = { activeView: 'bovedas' };
    this.handleLogout = this.handleLogout.bind(this);
  }

  handleLogout(event) {
    if (event) event.preventDefault();
    if (typeof this.props.onLogout === 'function') {
      this.props.onLogout();
    } else {
      window.location.reload();
    }
  }

  render() {
    const { user, token } = this.props;
    const { activeView } = this.state;
    const systemConfig = this.props.systemConfig || {
      titulo: 'Cementerio de Sayausí',
      logoUrl: ''
    };
    const systemTitle = systemConfig.titulo;
    const isAdmin = user.rol === 'admin';
    const displayName = `${user.nombre} ${user.apellido}`;

    return (
      <div className="app-dashboard">
        <aside className="app-sidebar">
          <div className="app-brand">
            <span className={`brand-mark ${systemConfig.logoUrl ? 'has-image' : ''}`}>
              {systemConfig.logoUrl
                ? <img src={systemConfig.logoUrl} alt="" />
                : <Icon name="leaf" />}
            </span>
            <span className="brand-copy">
              <strong title={systemTitle}>{systemTitle}</strong>
              <small>Gestión de cementerio</small>
            </span>
          </div>

          <div className="sidebar-section-label">MENÚ PRINCIPAL</div>
          <nav className="sidebar-navigation" aria-label="Navegación principal">
            <button
              className={`sidebar-link ${activeView === 'bovedas' ? 'active' : ''}`}
              onClick={() => this.setState({ activeView: 'bovedas' })}
              type="button"
            >
              <Icon name="building outline" />
              <span>Bóvedas</span>
              <Icon className="nav-chevron" name="angle right" />
            </button>
            <button
              className={`sidebar-link ${activeView === 'responsables' ? 'active' : ''}`}
              onClick={() => this.setState({ activeView: 'responsables' })}
              type="button"
            >
              <Icon name="address book outline" />
              <span>Responsables</span>
              <Icon className="nav-chevron" name="angle right" />
            </button>
            <button
              className={`sidebar-link ${activeView === 'difuntos' ? 'active' : ''}`}
              onClick={() => this.setState({ activeView: 'difuntos' })}
              type="button"
            >
              <Icon name="user outline" />
              <span>Difuntos</span>
              <Icon className="nav-chevron" name="angle right" />
            </button>
            {isAdmin && (
              <button
                className={`sidebar-link ${activeView === 'usuarios' ? 'active' : ''}`}
                onClick={() => this.setState({ activeView: 'usuarios' })}
                type="button"
              >
                <Icon name="users" />
                <span>Usuarios</span>
                <Icon className="nav-chevron" name="angle right" />
              </button>
            )}
            {isAdmin && (
              <button
                className={`sidebar-link ${activeView === 'configuracion' ? 'active' : ''}`}
                onClick={() => this.setState({ activeView: 'configuracion' })}
                type="button"
              >
                <Icon name="setting" />
                <span>Configuración</span>
                <Icon className="nav-chevron" name="angle right" />
              </button>
            )}
          </nav>

          <div className="sidebar-bottom">
            <div className="sidebar-user">
              <span className="user-avatar">{user.nombre?.charAt(0)}{user.apellido?.charAt(0)}</span>
              <span className="user-copy">
                <strong>{displayName}</strong>
                <small>{isAdmin ? 'Administrador' : 'Usuario'}</small>
              </span>
            </div>
            <button className="sidebar-link logout-link" onClick={this.handleLogout} type="button">
              <Icon name="sign out" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </aside>

        <main className="app-main">
          <header className="app-topbar">
            <div>
              <span className="topbar-title">{systemTitle}</span>
            </div>
            <div className="topbar-account">
              <span className="connection-indicator" aria-hidden="true" />
              <span className="connection-label">Sistema de gestión</span>
            </div>
          </header>

          <div className="app-content">
            {activeView === 'configuracion' && isAdmin ? (
              <SettingsManager
                server={this.server}
                token={token}
                systemConfig={systemConfig}
                onConfigChange={this.props.onConfigChange}
              />
            ) : activeView === 'usuarios' && isAdmin ? (
              <UsersManager token={token} currentUser={user} />
            ) : (
              <CemeteryManager server={this.server} view={activeView} />
            )}
          </div>
          <footer className="app-footer">
            © {new Date().getFullYear()} {systemTitle}
          </footer>
        </main>
      </div>
    );
  }
}

export default App;
