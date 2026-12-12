import { body } from "express-validator";

export const newPasswordValidation = [
  body("newPassword")
    .isString()
    .bail()
    .isLength({ min: 8 })
    .withMessage("Use at least 8 characters.")
    .custom((value: string) => Buffer.byteLength(value, "utf8") <= 72)
    .withMessage("Password must be at most 72 UTF-8 bytes."),
  body("confirmPassword")
    .custom((value, { req }) => typeof value === "string" && value === req.body.newPassword)
    .withMessage("Passwords must match."),
];
export const profileValidation = [
  body()
    .custom((_, { req }) => ["firstName", "lastName", "email"].some((key) => req.body?.[key] !== undefined))
    .withMessage("Provide a name or email to update."),
  body("firstName").optional().isString().bail().trim().isLength({ min: 1, max: 100 }).withMessage("First name is required and must be at most 100 characters."),
  body("lastName").optional().isString().bail().trim().isLength({ min: 1, max: 100 }).withMessage("Last name is required and must be at most 100 characters."),
  body("email").optional().isString().bail().trim().isEmail().isLength({ max: 254 }).withMessage("Enter a valid email address.").toLowerCase(),
  body("currentPassword").optional().isString().isLength({ max: 1024 }),
];
export const forgotPasswordValidation = [body("email").isString().bail().trim().isEmail().isLength({ max: 254 }).withMessage("Enter a valid email address.").toLowerCase()];
