import express from "express";
import { verifyToken } from "../middleware/auth";
import { loginValidation } from "@mern-booking/shared";
import { login, validateToken, logout } from "../controller/auth.controller";

const router = express.Router();

router.post("/login", loginValidation, login);

router.get("/validate-token", verifyToken, validateToken);

router.post("/logout", verifyToken, logout);

export default router;
