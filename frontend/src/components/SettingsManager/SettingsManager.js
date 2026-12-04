import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Dropzone from 'react-dropzone';
import { Button, Form, Icon, Message } from 'semantic-ui-react';
import uploadToCloudinary from '../../utils/uploadToCloudinary';

function SettingsManager({ server, token, systemConfig, onConfigChange }) {
  const [form, setForm] = useState(systemConfig);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    setForm(systemConfig);
  }, [systemConfig]);

  const handleChange = (event, { name, value }) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleLogoDrop = async (files) => {
    const file = files[0];
    if (!file) return;

    setErrorMessage('');
    setUploadingLogo(true);
    try {
      const logoUrl = await uploadToCloudinary(file);
      setForm((current) => ({ ...current, logoUrl }));
    } catch (error) {
      console.error('Error al subir el logo del sistema:', error);
      setErrorMessage('No se pudo subir el logo. Verifica el archivo e inténtalo nuevamente.');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSaving(true);

    try {
      const response = await axios.put(
        `${server}/api/configuracion`,
        { ...form, titulo: form.titulo.trim() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      onConfigChange(response.data.result);
      setSuccessMessage(response.data.msg);
    } catch (error) {
      console.error('Error al actualizar la configuración del sistema:', error);
      setErrorMessage(
        error.response?.data?.msg || 'No se pudo guardar la configuración del sistema.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ADMINISTRACIÓN</span>
          <h1>Configuración</h1>
          <p>Personaliza el nombre y los datos de contacto del sistema.</p>
        </div>
      </div>

      <section className="settings-panel" aria-labelledby="system-title-heading">
        <div className="settings-panel-heading">
          <span className="settings-panel-icon"><Icon name="setting" /></span>
          <div>
            <h2 id="system-title-heading">Datos del sistema</h2>
            <p>El título y el logo aparecerán en el inicio de sesión y en el menú lateral.</p>
          </div>
        </div>

        {errorMessage && <Message negative role="alert" content={errorMessage} />}
        {successMessage && <Message positive role="status" content={successMessage} />}

        <Form onSubmit={handleSubmit}>
          <Form.Input
            label="Nombre del sistema"
            name="titulo"
            value={form.titulo}
            onChange={handleChange}
            maxLength={80}
            required
            autoFocus
          />
          <div className="settings-form-grid">
            <Form.Input
              label="Dirección"
              name="direccion"
              value={form.direccion}
              onChange={handleChange}
              maxLength={200}
            />
            <Form.Input
              label="Teléfono"
              name="telefono"
              type="tel"
              value={form.telefono}
              onChange={handleChange}
              maxLength={40}
            />
            <Form.Input
              label="Correo electrónico"
              name="correo"
              type="email"
              value={form.correo}
              onChange={handleChange}
              maxLength={254}
            />
          </div>

          <Form.Field>
            <label>Logo del sistema</label>
            <div className="settings-logo-row">
              <Dropzone
                accept={{
                  'image/jpeg': ['.jpg', '.jpeg'],
                  'image/png': ['.png'],
                  'image/webp': ['.webp']
                }}
                maxSize={5000000}
                multiple={false}
                disabled={saving || uploadingLogo}
                onDrop={handleLogoDrop}
                onDropRejected={() =>
                  setErrorMessage('El logo debe ser JPG, PNG o WebP y no superar los 5 MB.')
                }
              >
                {({ getRootProps, getInputProps, isDragActive }) => (
                  <div
                    {...getRootProps({
                      className: `settings-logo-dropzone ${isDragActive ? 'active' : ''}`
                    })}
                  >
                    <input {...getInputProps()} />
                    <Icon name="cloud upload" />
                    <span>
                      {uploadingLogo
                        ? 'Subiendo logo…'
                        : 'Arrastra una imagen o haz clic para seleccionarla'}
                    </span>
                  </div>
                )}
              </Dropzone>
              {form.logoUrl && (
                <div className="settings-logo-preview">
                  <img src={form.logoUrl} alt="Vista previa del logo" />
                  <Button
                    basic
                    type="button"
                    icon="trash"
                    title="Quitar logo"
                    aria-label="Quitar logo"
                    disabled={saving || uploadingLogo}
                    onClick={() => setForm((current) => ({ ...current, logoUrl: '' }))}
                  />
                </div>
              )}
            </div>
            <span className="settings-help-text">Formatos JPG, PNG o WebP; máximo 5 MB.</span>
          </Form.Field>

          <div className="settings-form-footer">
            <span>{form.titulo.length}/80 caracteres</span>
            <Button
              primary
              type="submit"
              loading={saving}
              disabled={saving || uploadingLogo}
            >
              <Icon name="save" />
              Guardar cambios
            </Button>
          </div>
        </Form>
      </section>
    </>
  );
}

export default SettingsManager;
