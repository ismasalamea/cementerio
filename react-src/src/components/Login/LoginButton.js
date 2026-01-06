import React, { useState } from "react";
import "./styles.css";
import App from "../App/App";

function LoginButton() {
  // React States
  const [errorMessages, setErrorMessages] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [Usuario, setUsuario] = useState('');
  
  // Ahora se consulta la API en: http://localhost:3000/api/usuarios/{id}
  // El endpoint debe devolver JSON con { username, password, ... }
 

  const errors = {
    usuario: "Usuario Incorrecto",
    contrasena: "Contrasena Incorrecta"
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const { usuario, contrasena } = document.forms[0];
    console.log(usuario.value);
    console.log(contrasena.value);
    try {
      const res = await fetch(`http://localhost:3000/api/usuarios/login/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          usuario: usuario.value,
          contrasena: contrasena.value
        })
      });

      if (!res.ok) {
        if (res.status === 404) {
          setErrorMessages({ name: "usuario", message: errors.usuario });
        } else {
          setErrorMessages({ name: "usuario", message: "Error del servidor" });
        }
        return;
      }

      const userData = await res.json();

      if (userData && userData.contrasena === contrasena.value) {
        // backend stores the field as `usuario` not `username`
        setUsuario(userData.usuario || userData.username || usuario.value);
        setIsSubmitted(true);
      } else if (userData) {
        setErrorMessages({ name: "contrasena", message: errors.contrasena });
      } else {
        setErrorMessages({ name: "usuario", message: errors.usuario });
      }
    } catch (error) {
      setErrorMessages({ name: "usuario", message: "Error de red" });
      console.error(error);
    }
  };

  // Generate JSX code for error message
  const renderErrorMessage = (name) =>
    name === errorMessages.name && (
      <div className="error">{errorMessages.message}</div>
    );



    
  // JSX code for login form
  const renderForm = (
    <div>  
    <div className='App'>
      <p className='App-intro'>Cementerio - GAD de la Parroquia Sayausi</p>
    </div>    
    <div className="app">
      <div className="login-form">
        <div className="title">Ingresar</div>
    <div className="form">
      <form onSubmit={handleSubmit}>
        <div className="input-container">
          <label>Usuario </label>
          <input type="text" name="usuario" required />
          {renderErrorMessage("usuario")}
        </div>
        <div className="input-container">
          <label>Contrasena </label>
          <input type="password" name="contrasena" required />
          {renderErrorMessage("contrasena")}
        </div>
        <div className="button-container">
          <input type="submit" value="Ingresar" name="Login"/>
        </div>
      </form>
    </div>
    </div>
    </div>

    <br />
      </div>
  );

  return (  
        isSubmitted ? <App name={Usuario}/> : renderForm
  );
}

export default LoginButton;