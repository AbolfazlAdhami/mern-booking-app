import { forgotPassword, resetPassword } from "../controller/account.controller";
import { accountRateLimit } from "../middleware/auth/account-rate-limit";
import { forgotPasswordValidation, newPasswordValidation } from "../middleware/validation/account";
import { validateRequest } from "../middleware/validation";
import { body } from "express-validator";
import express from "express";
import { verifyToken } from "../middleware/auth";
import { loginValidation } from "@mern-booking/shared";
import { login, validateToken, logout } from "../controller/auth.controller";

const router = express.Router();

router.post("/forgot-password", accountRateLimit(10), forgotPasswordValidation, validateRequest, forgotPassword);
router.post(
  "/reset-password",
  accountRateLimit(15),
  [
    body("token")
      .isString()
      .bail()
      .matches(/^[a-f0-9]{64}$/),
    ...newPasswordValidation,
  ],
  validateRequest,
  resetPassword,
);

router.post("/login", loginValidation, login);

router.get("/validate-token", verifyToken, validateToken);

router.post("/logout", verifyToken, logout);

export default router;
