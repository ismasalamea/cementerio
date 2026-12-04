const handleRouteError = (res, error, fallbackMessage) => {
  if (error.name === 'ValidationError') {
    const message = Object.values(error.errors)
      .map(({ message: validationMessage }) => validationMessage)
      .join(' ');
    return res.status(400).json({ success: false, msg: message });
  }

  if (error.code === 11000) {
    return res.status(409).json({
      success: false,
      msg: 'Ya existe un registro con ese código o cédula.'
    });
  }

  console.error(error);
  return res.status(500).json({ success: false, msg: fallbackMessage });
};

const validateObjectId = (value, res) => {
  if (!/^[a-f\d]{24}$/i.test(value)) {
    res.status(400).json({ success: false, msg: 'El identificador no es válido.' });
    return false;
  }
  return true;
};

module.exports = { handleRouteError, validateObjectId };
