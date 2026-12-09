import { body, param } from "express-validator";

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

const bookingValidation = [
  param("hotelId").isMongoId().withMessage("A valid hotel ID is required"),
  body("firstName").trim().notEmpty().withMessage("First name is required"),
  body("lastName").trim().notEmpty().withMessage("Last name is required"),
  body("email").trim().isEmail().withMessage("A valid email is required"),
  body("adultCount").isInt({ min: 1 }).withMessage("At least one adult is required").toInt(),
  body("childCount").isInt({ min: 0 }).withMessage("Child count must be a non-negative integer").toInt(),
  body("totalCount")
    .isInt({ min: 1 })
    .withMessage("Total guest count must be a positive integer")
    .toInt()
    .custom((totalCount, { req }) => totalCount === req.body.adultCount + req.body.childCount)
    .withMessage("Total guest count must equal adults plus children"),
  body("clientSecret").isString().notEmpty().isLength({ max: 4096 }).withMessage("A mock payment quote is required"),
  body("paymentOutcome").isIn(["success", "declined"]).withMessage("Choose a mock payment outcome"),
];

const deleteBookingValidation = [
  param("hotelId").isMongoId().withMessage("A valid hotel ID is required"),
  param("bookingId").isMongoId().withMessage("A valid booking ID is required"),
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
  body("roomCount").optional().isInt({ min: 1, max: 10000 }).withMessage("Enter a room count between 1 and 10,000").toInt(),
  body("facilities").isArray({ min: 1 }).withMessage("At least one facility is required"),
];

export { registerValidation, loginValidation, bookingValidation, deleteBookingValidation, createHotelValidation };
