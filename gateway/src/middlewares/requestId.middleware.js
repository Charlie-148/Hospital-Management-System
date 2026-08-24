import { randomUUID } from "node:crypto";

const requestId = (req, res, next) => {
  const incoming = req.get("X-Request-ID");
  req.id = incoming && /^[A-Za-z0-9._:-]{1,100}$/.test(incoming)
    ? incoming
    : randomUUID();
  res.setHeader("X-Request-ID", req.id);
  next();
};

export default requestId;