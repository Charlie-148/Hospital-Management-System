import { ZodError } from "zod";
import ApiError from "../utils/ApiError.js";

const validate = (schema, source = "body") => {
  return (req, res, next) => {
    try {
      if (typeof schema?.validate === "function") {
        const { error, value } = schema.validate(req[source], {
          abortEarly: false,
          stripUnknown: true,
          convert: true,
        });

        if (error) {
          return next(
            new ApiError(
              400,
              error.details?.[0]?.message || "Validation failed"
            )
          );
        }

        if (source === "body") {
          req.body = value;
        } else {
          Object.assign(req[source], value);
        }
        return next();
      }

      const parsedValue = schema.parse(req[source]);

      if (source === "body") {
        req.body = parsedValue;
      } else {
        Object.assign(req[source], parsedValue);
      }

      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(
          new ApiError(
            400,
            error.errors?.[0]?.message || "Validation failed"
          )
        );
      }

      next(error);
    }
  };
};

export default validate;