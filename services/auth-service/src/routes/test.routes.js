import express from "express";
import verifyJWT from "../middlewares/auth.middleware.js";
import authorize from "../middlewares/authorize.middleware.js";

const router = express.Router();

router.get(
  "/admin",
  verifyJWT,
  authorize("ADMIN"),
  (req, res) => {
    res.json({
      success: true,
      message: "Welcome Admin",
    });
  }
);

router.get(
  "/doctor",
  verifyJWT,
  authorize("DOCTOR"),
  (req, res) => {
    res.json({
      success: true,
      message: "Welcome Doctor",
    });
  }
);

router.get(
  "/patient",
  verifyJWT,
  authorize("PATIENT"),
  (req, res) => {
    res.json({
      success: true,
      message: "Welcome Patient",
    });
  }
);

router.get(
  "/dashboard",
  verifyJWT,
  authorize("ADMIN", "DOCTOR"),
  (req, res) => {
    res.json({
      success: true,
      message: "Dashboard Access",
    });
  }
);

export default router;