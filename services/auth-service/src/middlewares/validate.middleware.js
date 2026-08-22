import { ZodError } from "zod";
import ApiError from "../utils/ApiError.js";

const validate = (schema, source = "body") => {
  return (req, res, next) => {
    try {
      req[source] = schema.parse(req[source]);
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(new ApiError(400, error.issues[0].message));
      }
      next(error);
    }
  };
};

export default validate;