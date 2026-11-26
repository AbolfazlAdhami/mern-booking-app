import { body } from "express-validator";

const registerValidation = [
  body("firstName").trim().notEmpty().withMessage("First name is required"),
  body("lastName").trim().notEmpty().withMessage("Last name is required"),
  body("email").trim().isEmail().withMessage("A valid email is required"),
  body("password").isLength({ min: 8 }).withMessage("Password must be at least 8 characters"),
];

const loginValidation = [
  body("email").trim().isEmail().withMessage("A valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

const createHotelValidation = [
  body("name").trim().notEmpty().withMessage("Name is required"),
  body("city").trim().notEmpty().withMessage("City is required"),
  body("country").trim().notEmpty().withMessage("Country is required"),
  body("description").trim().notEmpty().withMessage("Description is required"),
  body("type").trim().notEmpty().withMessage("Hotel type is required"),
  body("pricePerNight")
    .notEmpty()
    .withMessage("Price per night is required")
    .bail()
    .isNumeric()
    .withMessage("Price per night must be a number"),
  body("facilities").isArray({ min: 1 }).withMessage("At least one facility is required"),
];

export { registerValidation, loginValidation, createHotelValidation };
