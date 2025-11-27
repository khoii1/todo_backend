export const ok = (res, data, meta) =>
  res.status(200).json({ success: true, data, meta });
export const created = (res, data) =>
  res.status(201).json({ success: true, data });
export const badRequest = (res, message = "Bad request", details) =>
  res.status(400).json({ success: false, message, details });
