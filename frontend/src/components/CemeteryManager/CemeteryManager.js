import React, { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import Dropzone from 'react-dropzone';
import {
  Button,
  Form,
  Icon,
  Input,
  Message,
  Modal,
  Table
} from 'semantic-ui-react';
import ExcelExport from '../DownloadXLS/ExcelExport';
import ModalTotal from '../ModalTotal/ModalTotal';
import ShowCertificado from '../ShowPDF/ShowCertificado';
import uploadToCloudinary from '../../utils/uploadToCloudinary';

const entityConfig = {
  bovedas: {
    title: 'Bóvedas',
    singular: 'bóveda',
    endpoint: '/api/bovedas',
    icon: 'building outline',
    fields: [
      { name: 'boveda', label: 'Código del espacio', required: true, placeholder: 'A0001' },
      {
        name: 'tipo',
        label: 'Propiedad',
        type: 'select',
        required: true,
        options: [
          { key: 'Propia', text: 'Propia', value: 'Propia' },
          { key: 'Arrendada', text: 'Arrendada', value: 'Arrendada' },
          { key: 'No definida', text: 'No definida', value: 'No definida' }
        ]
      },
      {
        name: 'forma',
        label: 'Tipo de espacio',
        type: 'select',
        required: true,
        options: [
          { key: 'Boveda', text: 'Bóveda', value: 'Boveda' },
          { key: 'Nicho', text: 'Nicho', value: 'Nicho' }
        ]
      },
      { name: 'valor', label: 'Valor pendiente', type: 'number', required: true, min: 0, step: '0.01' },
      {
        name: 'estado',
        label: 'Estado de pago',
        type: 'select',
        required: true,
        options: [
          { key: 'pagado', text: 'Pagado', value: true },
          { key: 'pendiente', text: 'Pendiente', value: false }
        ]
      },
      { name: 'observacion', label: 'Observación', type: 'textarea' }
    ],
    columns: [
      { key: 'boveda', label: 'Código' },
      { key: 'forma', label: 'Espacio' },
      { key: 'tipo', label: 'Propiedad' },
      { key: 'valor', label: 'Valor pendiente' },
      { key: 'estado', label: 'Estado' }
    ]
  },
  responsables: {
    title: 'Responsables',
    singular: 'responsable',
    endpoint: '/api/responsables',
    icon: 'address book outline',
    fields: [
      { name: 'cedula', label: 'Cédula', required: true, maxLength: 10 },
      { name: 'nombre', label: 'Nombres y apellidos', required: true },
      { name: 'direccion', label: 'Dirección', required: true },
      { name: 'correo', label: 'Correo', type: 'email', required: true },
      { name: 'telefono', label: 'Teléfono', required: true },
      { name: 'bovedas', label: 'Bóvedas asignadas', type: 'select', multiple: true, required: true }
    ],
    columns: [
      { key: 'cedula', label: 'Cédula' },
      { key: 'nombre', label: 'Responsable' },
      { key: 'correo', label: 'Correo' },
      { key: 'telefono', label: 'Teléfono' },
      { key: 'direccion', label: 'Dirección' },
      { key: 'bovedas', label: 'Bóvedas asignadas' }
    ]
  },
  difuntos: {
    title: 'Difuntos',
    singular: 'difunto',
    endpoint: '/api/difuntos',
    icon: 'user outline',
    fields: [
      { name: 'nombre', label: 'Nombres', required: true },
      { name: 'apellido', label: 'Apellidos', required: true },
      { name: 'fecha', label: 'Fecha de defunción', type: 'date', required: true },
      { name: 'causamuerte', label: 'Causa de muerte', required: true },
      { name: 'bovedaId', label: 'Bóveda o nicho', type: 'select', required: true },
      { name: 'responsableId', label: 'Responsable', type: 'select', required: true }
    ],
    columns: [
      { key: 'difunto', label: 'Difunto' },
      { key: 'bovedaId', label: 'Espacio' },
      { key: 'responsableId', label: 'Responsable' },
      { key: 'fecha', label: 'Fecha de defunción' },
      { key: 'causamuerte', label: 'Causa' }
    ]
  }
};

const initialForm = (view) => {
  if (view === 'bovedas') {
    return { boveda: '', tipo: 'Propia', forma: 'Boveda', valor: 0, estado: true, observacion: '' };
  }
  if (view === 'responsables') {
    return { cedula: '', nombre: '', direccion: '', correo: '', telefono: '', bovedas: [] };
  }
  return {
    nombre: '',
    apellido: '',
    fecha: '',
    causamuerte: '',
    bovedaId: '',
    responsableId: '',
    certificado: ''
  };
};

const errorText = (error) =>
  error.response?.data?.msg || 'No se pudo completar la operación. Inténtalo nuevamente.';

function CemeteryManager({ server, view }) {
  const [records, setRecords] = useState({ bovedas: [], responsables: [], difuntos: [] });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(initialForm(view));
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const config = entityConfig[view] || entityConfig.bovedas;
  const currentRecords = useMemo(() => records[view] || [], [records, view]);

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setErrorMessage('');
    try {
      const [bovedas, responsables, difuntos] = await Promise.all([
        axios.get(`${server}/api/bovedas`),
        axios.get(`${server}/api/responsables`),
        axios.get(`${server}/api/difuntos`)
      ]);
      setRecords({
        bovedas: bovedas.data,
        responsables: responsables.data,
        difuntos: difuntos.data
      });
    } catch (error) {
      console.error('Error al cargar los registros del cementerio:', error);
      setErrorMessage(errorText(error));
    } finally {
      setLoading(false);
    }
  }, [server]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const fields = useMemo(() => {
    if (view === 'responsables') {
      return config.fields.map((field) => {
        if (field.name !== 'bovedas') return field;
        return {
          ...field,
          options: records.bovedas.map((item) => ({
            key: item._id,
            text: `${item.boveda} · ${item.forma === 'Boveda' ? 'Bóveda' : item.forma}`,
            value: item._id
          }))
        };
      });
    }
    if (view !== 'difuntos') return config.fields;
    return config.fields.map((field) => {
      if (field.name === 'bovedaId') {
        return {
          ...field,
          options: records.bovedas.map((item) => ({
            key: item._id,
            text: `${item.boveda} · ${item.forma === 'Boveda' ? 'Bóveda' : item.forma}`,
            value: item._id
          }))
        };
      }
      if (field.name === 'responsableId') {
        return {
          ...field,
          options: records.responsables.map((item) => ({
            key: item._id,
            text: `${item.nombre} · ${item.cedula}`,
            value: item._id
          }))
        };
      }
      return field;
    });
  }, [config.fields, records.bovedas, records.responsables, view]);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return currentRecords;
    return currentRecords.filter((record) =>
      Object.values(record).some((value) => {
        if (value && typeof value === 'object') {
          return Object.values(value).some((nested) =>
            nested && nested.toString().toLowerCase().includes(query)
          );
        }
        return value !== undefined && value !== null &&
          value.toString().toLowerCase().includes(query);
      })
    );
  }, [currentRecords, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(initialForm(view));
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (record) => {
    setEditingId(record._id);
    setForm({
      ...initialForm(view),
      ...record,
      fecha: record.fecha ? record.fecha.slice(0, 10) : '',
      bovedaId: record.bovedaId?._id || record.bovedaId || '',
      responsableId: record.responsableId?._id || record.responsableId || '',
      ...(view === 'responsables' && {
        bovedas: Array.isArray(record.bovedas)
          ? record.bovedas.map((boveda) => boveda?._id || boveda)
          : []
      })
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleChange = (event, { name, value }) => {
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleCertificateDrop = (files) => {
    const file = files[0];
    if (!file) return;

    setUploading(true);
    setFormError('');
    uploadToCloudinary(file)
      .then((url) => setForm((current) => ({ ...current, certificado: url })))
      .catch((error) => {
        console.error('Error al subir el certificado:', error);
        setFormError('No se pudo subir el certificado. Verifica el archivo e inténtalo nuevamente.');
      })
      .finally(() => setUploading(false));
  };

  const handleSave = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFormError('');

    try {
      const payload = { ...form };
      if (view === 'bovedas') payload.valor = Number(payload.valor);
      if (editingId) {
        await axios.put(`${server}${config.endpoint}/${editingId}`, payload);
      } else {
        await axios.post(`${server}${config.endpoint}`, payload);
      }
      setModalOpen(false);
      await loadRecords();
    } catch (error) {
      setFormError(errorText(error));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (record) => {
    const label = view === 'bovedas'
      ? record.boveda
      : view === 'responsables'
        ? record.nombre
        : `${record.nombre} ${record.apellido}`;
    if (!window.confirm(`¿Eliminar ${config.singular} ${label}?`)) return;

    setErrorMessage('');
    try {
      await axios.delete(`${server}${config.endpoint}/${record._id}`);
      await loadRecords();
    } catch (error) {
      setErrorMessage(errorText(error));
    }
  };

  const renderField = (field) => {
    if (field.type === 'select') {
      return (
        <Form.Select
          key={field.name}
          label={field.label}
          name={field.name}
          options={field.options}
          placeholder="Selecciona una opción"
          value={form[field.name]}
          onChange={handleChange}
          required={field.required && (!editingId || field.name !== 'bovedas')}
          multiple={field.multiple}
          search
        />
      );
    }
    if (field.type === 'textarea') {
      return (
        <Form.TextArea
          key={field.name}
          label={field.label}
          name={field.name}
          value={form[field.name] || ''}
          onChange={handleChange}
          rows={3}
        />
      );
    }
    return (
      <Form.Input
        key={field.name}
        label={field.label}
        name={field.name}
        type={field.type || 'text'}
        value={form[field.name] ?? ''}
        onChange={handleChange}
        required={field.required}
        maxLength={field.maxLength}
        min={field.min}
        step={field.step}
      />
    );
  };

  const renderCell = (record, key) => {
    if (key === 'difunto') return `${record.nombre} ${record.apellido}`;
    if (key === 'bovedaId') return record.bovedaId?.boveda || '';
    if (key === 'responsableId') return record.responsableId?.nombre || '';
    if (key === 'bovedas') {
      return record.bovedas?.map((boveda) => boveda.boveda).filter(Boolean).join(', ') || '—';
    }
    if (key === 'fecha') return record.fecha ? record.fecha.slice(0, 10) : '';
    if (key === 'valor') {
      return `$${Number(record.valor || 0).toLocaleString('es-EC', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}`;
    }
    if (key === 'estado') return record.estado ? 'Pagado' : 'Pendiente';
    return record[key] || '—';
  };

  return (
    <>
      <div className="page-heading">
        <div>
          <span className="page-eyebrow">ADMINISTRACIÓN</span>
          <h1>{config.title}</h1>
          <p>Gestiona de forma independiente los registros de {config.title.toLowerCase()}.</p>
        </div>
        <div className="page-date">
          <Icon name="calendar outline" />
          <span>{new Intl.DateTimeFormat('es-EC', { dateStyle: 'long' }).format(new Date())}</span>
        </div>
      </div>

      <div className="overview-grid entity-overview">
        <div className="overview-card">
          <span className="overview-icon"><Icon name="building outline" /></span>
          <div><span>Bóvedas y nichos</span><strong>{records.bovedas.length.toLocaleString('es-EC')}</strong></div>
        </div>
        <div className="overview-card">
          <span className="overview-icon"><Icon name="address book outline" /></span>
          <div><span>Responsables</span><strong>{records.responsables.length.toLocaleString('es-EC')}</strong></div>
        </div>
        <div className="overview-card">
          <span className="overview-icon"><Icon name="user outline" /></span>
          <div><span>Difuntos</span><strong>{records.difuntos.length.toLocaleString('es-EC')}</strong></div>
        </div>
      </div>

      <section className="registry-panel entity-registry" aria-label={`CRUD de ${config.title.toLowerCase()}`}>
        <div className="registry-toolbar">
          <div className="registry-toolbar-copy">
            <h2>Registro de {config.title.toLowerCase()}</h2>
            <p>{currentRecords.length.toLocaleString('es-EC')} registros</p>
          </div>
          <div className="workspace-toolbar">
            {view === 'bovedas' && (
              <ModalTotal
                headerTitle="Totales registrados"
                buttonTriggerTitle="Resumen"
                buttonColor="orange"
                data={records.bovedas}
              />
            )}
            <ExcelExport data={currentRecords} fileName={`cementerio_${view}`} />
            <Button icon="plus" content={`Nuevo ${config.singular}`} onClick={openCreate} />
          </div>
        </div>

        <div className="registry-search">
          <Input
            icon="search"
            iconPosition="left"
            placeholder={`Buscar ${config.title.toLowerCase()}…`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label={`Buscar ${config.title.toLowerCase()}`}
          />
          <Button
            basic
            icon="refresh"
            aria-label="Actualizar registros"
            onClick={loadRecords}
            loading={loading}
          />
        </div>

        {errorMessage && (
          <Message negative role="alert" content={errorMessage} className="entity-message" />
        )}

        {loading ? (
          <div className="request-state" role="status">
            <span className="loading-indicator" />
            <span>Cargando {config.title.toLowerCase()}…</span>
          </div>
        ) : (
          <div className="entity-table-wrap">
            <Table celled>
              <Table.Header>
                <Table.Row>
                  {config.columns.map((column) => (
                    <Table.HeaderCell key={column.key}>{column.label}</Table.HeaderCell>
                  ))}
                  <Table.HeaderCell>Acciones</Table.HeaderCell>
                </Table.Row>
              </Table.Header>
              <Table.Body>
                {filteredRecords.map((record) => (
                  <Table.Row key={record._id}>
                    {config.columns.map((column) => (
                      <Table.Cell key={column.key}>{renderCell(record, column.key)}</Table.Cell>
                    ))}
                    <Table.Cell>
                      <div className="entity-row-actions">
                        {view === 'difuntos' && (
                          <ShowCertificado
                            valores={record}
                            buttonTriggerTitle=""
                            buttonColor="orange"
                          />
                        )}
                        <Button
                          size="mini"
                          icon="edit"
                          aria-label={`Editar ${config.singular}`}
                          onClick={() => openEdit(record)}
                        />
                        <Button
                          size="mini"
                          color="red"
                          icon="trash"
                          aria-label={`Eliminar ${config.singular}`}
                          onClick={() => handleDelete(record)}
                        />
                      </div>
                    </Table.Cell>
                  </Table.Row>
                ))}
                {filteredRecords.length === 0 && (
                  <Table.Row>
                    <Table.Cell colSpan={config.columns.length + 1} textAlign="center">
                      {search
                        ? 'No hay resultados para la búsqueda.'
                        : `Todavía no hay registros de ${config.title.toLowerCase()}.`}
                    </Table.Cell>
                  </Table.Row>
                )}
              </Table.Body>
            </Table>
          </div>
        )}
      </section>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} size="small">
        <Modal.Header>{editingId ? `Editar ${config.singular}` : `Nuevo ${config.singular}`}</Modal.Header>
        <Modal.Content scrolling>
          {formError && <Message negative role="alert" content={formError} />}
          {view === 'difuntos' && (!records.bovedas.length || !records.responsables.length) && (
            <Message warning content="Crea primero una bóveda y un responsable para registrar un difunto." />
          )}
          {view === 'responsables' && !records.bovedas.length && !editingId && (
            <Message warning content="Crea primero una bóveda para poder asignarla al responsable." />
          )}
          <Form id="cemetery-entity-form" onSubmit={handleSave}>
            <div className="entity-form-grid">
              {fields.map(renderField)}
            </div>
            {view === 'difuntos' && (
              <Form.Field>
                <label>Certificado de defunción</label>
                <Dropzone
                  accept={{ 'image/*': ['.png', '.jpg', '.jpeg'], 'application/pdf': ['.pdf'] }}
                  maxSize={5000000}
                  multiple={false}
                  onDrop={handleCertificateDrop}
                  onDropRejected={() => setFormError('El certificado debe ser una imagen o PDF de hasta 5 MB.')}
                >
                  {({ getRootProps, getInputProps, isDragActive }) => (
                    <div
                      {...getRootProps({ className: `certificate-dropzone ${isDragActive ? 'active' : ''}` })}
                    >
                      <input {...getInputProps()} />
                      <Icon name="cloud upload" />
                      <span>{uploading ? 'Subiendo certificado…' : 'Arrastra un archivo o haz clic para seleccionarlo'}</span>
                    </div>
                  )}
                </Dropzone>
                {form.certificado && (
                  <a className="certificate-link" href={form.certificado} target="_blank" rel="noreferrer">
                    Ver certificado cargado
                  </a>
                )}
              </Form.Field>
            )}
          </Form>
        </Modal.Content>
        <Modal.Actions>
          <Button onClick={() => setModalOpen(false)}>Cancelar</Button>
          <Button
            primary
            type="submit"
            form="cemetery-entity-form"
            content="Guardar"
            loading={saving}
            disabled={saving || uploading || (
              view === 'difuntos' && (!records.bovedas.length || !records.responsables.length)
            ) || (
              view === 'responsables' && !records.bovedas.length && !editingId
            )}
          />
        </Modal.Actions>
      </Modal>
    </>
  );
}

export default CemeteryManager;
