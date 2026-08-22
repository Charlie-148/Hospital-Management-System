const validate = (schema) => (req, res, next) => {
  const { error, value } = schema.validate(req.body, {
    abortEarly: false,
    convert: true,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({ success: false, statusCode: 400, message: error.details[0].message, data: null });
  }

  req.body = value;
  return next();
};

export default validate;