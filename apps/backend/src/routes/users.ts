import { getFavorites, saveHotel, unsaveHotel } from "../controller/favorites.controller";
import { updateProfile, changePassword } from "../controller/account.controller";
import { accountRateLimit } from "../middleware/auth/account-rate-limit";
import { profileValidation, newPasswordValidation } from "../middleware/validation/account";
import { validateRequest } from "../middleware/validation";
import { body, param } from "express-validator";
import express from "express";
import { verifyToken } from "../middleware/auth";
import { registerValidation } from "@mern-booking/shared";
import { getMyInfo, createNewUser, uploadUserAvatar, deleteUserAvatar } from "../controller/user.controller";
import { avatarUpload } from "../utils/upload";

const router = express.Router();

router.get("/me/favorites", verifyToken, getFavorites);
router.put("/me/favorites/:hotelId", verifyToken, [param("hotelId").isMongoId(), validateRequest], saveHotel);
router.delete("/me/favorites/:hotelId", verifyToken, [param("hotelId").isMongoId(), validateRequest], unsaveHotel);

router.get("/me", verifyToken, getMyInfo);

router.patch("/me", verifyToken, accountRateLimit(30), profileValidation, validateRequest, updateProfile);
router.post("/me/password", verifyToken, accountRateLimit(10), [body("currentPassword").isString().bail().notEmpty().isLength({ max: 1024 }), ...newPasswordValidation], validateRequest, changePassword);

router.post("/register", registerValidation, createNewUser);

router.post("/me/avatar", verifyToken, avatarUpload.single("avatar"), uploadUserAvatar);

router.delete("/me/avatar", verifyToken, deleteUserAvatar);

export default router;
