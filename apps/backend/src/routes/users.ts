import express from "express";
import { verifyToken } from "../middleware/auth";
import { registerValidation } from "@mern-booking/shared";
import { getMyInfo, createNewUser, uploadUserAvatar, deleteUserAvatar } from "../controller/user.controller";
import { avatarUpload } from "../utils/avatar-uploader";

const router = express.Router();

router.get("/me", verifyToken, getMyInfo);

router.post("/register", registerValidation, createNewUser);

router.post("/me/avatar", verifyToken, avatarUpload.single("avatar"), uploadUserAvatar);

router.delete("/me/avatar", verifyToken, deleteUserAvatar);

export default router;
