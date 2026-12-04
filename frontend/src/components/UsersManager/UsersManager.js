import React, { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import {
  Button,
  Form,
  Message,
  Modal,
  Select,
  Table
} from 'semantic-ui-react';

const apiUrl = process.env.REACT_APP_API_URL || 'http://localhost:3000';
const roleOptions = [
  { key: 'usuario', text: 'Usuario', value: 'usuario' },
  { key: 'admin', text: 'Administrador', value: 'admin' }
];

const newUser = () => ({
  nombre: '',
  apellido: '',
  correo: '',
  usuario: '',
  contrasena: '',
  fecha: new Date().toISOString().slice(0, 10),
  estado: true,
  rol: 'usuario'
});

const getErrorMessage = (error) =>
  error.response?.data?.msg || 'No se pudo completar la operación.';

function UsersManager({ token, currentUser }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(newUser());
  const [editingId, setEditingId] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const response = await axios.get(`${apiUrl}/api/usuarios`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(response.data);
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const openCreateForm = () => {
    setEditingId(null);
    setForm(newUser());
    setErrorMessage('');
    setModalOpen(true);
  };

  const openEditForm = (user) => {
    setEditingId(user._id);
    setForm({
      nombre: user.nombre || '',
      apellido: user.apellido || '',
      correo: user.correo || '',
      usuario: user.usuario || '',
      contrasena: '',
      fecha: user.fecha ? user.fecha.slice(0, 10) : '',
      estado: user.estado !== false,
      rol: user.rol || 'usuario'
    });
    setErrorMessage('');
    setModalOpen(true);
  };

  const handleChange = (event, { name, value }) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setErrorMessage('');
    const userData = { ...form };
    if (editingId && !userData.contrasena) {
      delete userData.contrasena;
    }

    try {
      if (editingId) {
        await axios.put(`${apiUrl}/api/usuarios/${editingId}`, userData, {
          headers: { Authorization: `Bearer ${token}` }
        });
      } else {
        await axios.post(`${apiUrl}/api/usuarios`, userData, {
          headers: { Authorization: `Bearer ${token}` }
        });
      }
      setModalOpen(false);
      await loadUsers();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user) => {
    if (!window.confirm(`¿Eliminar al usuario ${user.usuario}?`)) {
      return;
    }
    setErrorMessage('');
    try {
      await axios.delete(`${apiUrl}/api/usuarios/${user._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      await loadUsers();
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    }
  };

  return (
    <section className="users-manager">
      <div className="workspace-heading">
        <div>
          <span className="workspace-eyebrow">CONFIGURACIÓN</span>
          <h2>Administración de usuarios</h2>
          <p>Administra el acceso y los perfiles del sistema.</p>
        </div>
      </div>
      <div className="users-toolbar">
        <Button primary icon="plus" content="Crear usuario" onClick={openCreateForm} />
      </div>
      {errorMessage && <Message negative role="alert" content={errorMessage} />}

      <div className="users-table-wrapper">
      <Table celled striped selectable>
        <Table.Header>
          <Table.Row>
            <Table.HeaderCell>Nombre</Table.HeaderCell>
            <Table.HeaderCell>Correo</Table.HeaderCell>
            <Table.HeaderCell>Usuario</Table.HeaderCell>
            <Table.HeaderCell>Rol</Table.HeaderCell>
            <Table.HeaderCell>Estado</Table.HeaderCell>
            <Table.HeaderCell>Acciones</Table.HeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {users.map((user) => (
            <Table.Row key={user._id}>
              <Table.Cell>{`${user.nombre} ${user.apellido}`}</Table.Cell>
              <Table.Cell>{user.correo}</Table.Cell>
              <Table.Cell>{user.usuario}</Table.Cell>
              <Table.Cell>{user.rol === 'admin' ? 'Administrador' : 'Usuario'}</Table.Cell>
              <Table.Cell>{user.estado === false ? 'Inactivo' : 'Activo'}</Table.Cell>
              <Table.Cell>
                <Button
                  size="mini"
                  icon="edit"
                  title={`Editar ${user.usuario}`}
                  aria-label={`Editar ${user.usuario}`}
                  onClick={() => openEditForm(user)}
                />
                <Button
                  color="red"
                  size="mini"
                  icon="trash"
                  title={`Eliminar ${user.usuario}`}
                  aria-label={`Eliminar ${user.usuario}`}
                  disabled={user._id === currentUser._id}
                  onClick={() => handleDelete(user)}
                />
              </Table.Cell>
            </Table.Row>
          ))}
          {!loading && users.length === 0 && (
            <Table.Row>
              <Table.Cell colSpan="6">No hay usuarios registrados.</Table.Cell>
            </Table.Row>
          )}
        </Table.Body>
        <Table.Footer>
          <Table.Row>
            <Table.HeaderCell colSpan="6">
              {loading ? 'Cargando usuarios…' : `${users.length} usuario(s)`}
            </Table.HeaderCell>
          </Table.Row>
        </Table.Footer>
      </Table>
      </div>

      <Modal
        className="user-editor-modal"
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        size="small"
      >
        <Modal.Header>{editingId ? 'Editar usuario' : 'Crear usuario'}</Modal.Header>
        <Modal.Content>
          {errorMessage && <Message negative role="alert" content={errorMessage} />}
          <Form id="user-form" onSubmit={handleSave}>
            <Form.Group widths="equal">
              <Form.Input
                label="Nombre"
                name="nombre"
                value={form.nombre}
                onChange={handleChange}
                required
              />
              <Form.Input
                label="Apellido"
                name="apellido"
                value={form.apellido}
                onChange={handleChange}
                required
              />
            </Form.Group>
            <Form.Group widths="equal">
              <Form.Input
                label="Correo"
                name="correo"
                type="email"
                value={form.correo}
                onChange={handleChange}
                required
              />
              <Form.Input
                label="Nombre de usuario"
                name="usuario"
                value={form.usuario}
                onChange={handleChange}
                required
              />
            </Form.Group>
            <Form.Group widths="equal">
              <Form.Input
                label={editingId ? 'Nueva contraseña (opcional)' : 'Contraseña'}
                name="contrasena"
                type="password"
                value={form.contrasena}
                onChange={handleChange}
                minLength={8}
                required={!editingId}
                autoComplete="new-password"
              />
              <Form.Input
                label="Fecha"
                name="fecha"
                type="date"
                value={form.fecha}
                onChange={handleChange}
                required
              />
            </Form.Group>
            <Form.Group widths="equal">
              <Form.Field
                control={Select}
                label="Rol"
                name="rol"
                options={roleOptions}
                value={form.rol}
                onChange={handleChange}
              />
              <Form.Checkbox
                label="Cuenta activa"
                checked={form.estado}
                onChange={(event, { checked }) =>
                  setForm((current) => ({ ...current, estado: checked }))
                }
              />
            </Form.Group>
          </Form>
        </Modal.Content>
        <Modal.Actions>
          <Button
            className="user-editor-cancel"
            type="button"
            onClick={() => setModalOpen(false)}
          >
            Cancelar
          </Button>
          <Button
            className="user-editor-save"
            primary
            type="submit"
            form="user-form"
            loading={saving}
            disabled={saving}
          >
            Guardar
          </Button>
        </Modal.Actions>
      </Modal>
    </section>
  );
}

export default UsersManager;
