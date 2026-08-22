const validate = (schema, source) => (req, res, next) => {
  const { error, value } = schema.validate(req[source], {
    abortEarly: false,
    convert: true,
    stripUnknown: true,
  });

  if (error) {
    return res.status(400).json({
      success: false,
      statusCode: 400,
      message: error.details[0].message,
      data: null,
    });
  }

  if (source === "query") {
    req.validatedQuery = value;
  } else {
    req[source] = value;
  }

  return next();
};

export default validate;