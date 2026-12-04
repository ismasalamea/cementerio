import React, { Component } from "react";
import ExcelExport from "../DownloadXLS/ExcelExport";
import { Icon, Input } from "semantic-ui-react";
import CustomTable from "./CustomTable"
import Styles from "./style.module.css";
import ModalUser from '../ModalUser/ModalUser';
import ModalTotal from "../ModalTotal/ModalTotal";

export default class Framework extends Component {
	state = {
		search: "",
	};
		
	handleInputs = (e) => {
		const { name, value } = e.target;
		this.setState({
			[name]: value,
		});
	};

	render() {
		const { search } = this.state;
		const data = this.props.data || [];
		const vaults = data.filter((item) => item.forma === 'Boveda').length;
		const niches = data.filter((item) => item.forma === 'Nicho').length;
		const paid = data.filter((item) => item.estado === true).length;
		const outstanding = data.reduce((total, item) => total + (Number(item.valor) || 0), 0);

		return (
			<div className={Styles.container}>
				<div className="overview-grid" aria-label="Resumen de espacios funerarios">
					<div className="overview-card">
						<span className="overview-icon"><Icon name="th large" /></span>
						<div><span>Total de espacios</span><strong>{data.length.toLocaleString('es-EC')}</strong></div>
					</div>
					<div className="overview-card">
						<span className="overview-icon"><Icon name="building outline" /></span>
						<div><span>Bóvedas</span><strong>{vaults.toLocaleString('es-EC')}</strong></div>
					</div>
					<div className="overview-card">
						<span className="overview-icon"><Icon name="square outline" /></span>
						<div><span>Nichos</span><strong>{niches.toLocaleString('es-EC')}</strong></div>
					</div>
					<div className="overview-card">
						<span className="overview-icon"><Icon name="check circle outline" /></span>
						<div><span>Al día</span><strong>{paid.toLocaleString('es-EC')}</strong></div>
					</div>
				</div>

				<section className="registry-panel" aria-label="Registro de espacios funerarios">
					<div className="registry-toolbar">
						<div className="registry-toolbar-copy">
							<h2>Registro de espacios</h2>
							<p>{data.length.toLocaleString('es-EC')} registros en total</p>
						</div>
						<div className="workspace-toolbar">
							<ModalTotal
								headerTitle="Totales registrados"
								buttonTriggerTitle="Resumen"
								buttonColor="orange"
								data={data}
							/>
							<ExcelExport data={data} fileName="cementerio_sayausi" />
							<ModalUser
								headerTitle="Añadir unidad de sepultura"
								buttonTriggerTitle="Nuevo registro"
								buttonSubmitTitle="Guardar"
								buttonColor="brown"
								onClienteAdded={this.props.onClienteAdded}
								server={this.props.server}
								iconName="plus"
							/>
						</div>
					</div>
					<div className="registry-search">
						<Input
							icon="search"
							iconPosition="left"
							name="search"
							placeholder="Buscar por código, nombre, responsable…"
							onChange={this.handleInputs}
							value={search}
							aria-label="Buscar espacios funerarios"
						/>
						<span className="registry-total">Valor registrado: <strong>${outstanding.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
					</div>
					<CustomTable
						data={data}
						headers={["Código", "Tipo", "Propiedad", "Nombre", "Apellido", "Responsable", "Fecha", "Valor", "Estado", "Acciones"]}
						labels={["boveda", "tipo", "forma", "nombre", "apellido", "responsable", "fecha", "valor"]}
						pageRows={20}
						searchQuery={search}
						footerPages={5}
						onClienteUpdated={this.props.onClienteUpdated}
						onClienteDeleted={this.props.onClienteDeleted}
						server={this.props.server}
					/>
				</section>
			</div>
		);
	}
}
