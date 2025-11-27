export const validate = (schema) => (req, res, next) => {
  const payload = { body: req.body, params: req.params, query: req.query };
  const { error } = schema.validate(payload, {
    allowUnknown: true,
    abortEarly: false,
  });
  if (error)
    return res
      .status(400)
      .json({
        success: false,
        message: "Validation Error",
        details: error.details,
      });
  next();
};
