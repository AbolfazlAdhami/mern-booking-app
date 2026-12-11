import { body, param } from "express-validator";

const registerValidation = [
  body("firstName").trim().notEmpty().withMessage("First name is required"),
  body("lastName").trim().notEmpty().withMessage("Last name is required"),
  body("email").trim().isEmail().withMessage("A valid email is required").toLowerCase(),
  body("password").isString().bail().isLength({ min: 8 }).withMessage("Password must be at least 8 characters").custom((value: string) => Buffer.byteLength(value, "utf8") <= 72).withMessage("Password must be at most 72 UTF-8 bytes"),
];

const loginValidation = [
  body("email").trim().isEmail().withMessage("A valid email is required").toLowerCase(),
  body("password").notEmpty().withMessage("Password is required"),
];

const bookingValidation = [
  param("hotelId").isMongoId().withMessage("A valid hotel ID is required"),
  body("firstName").trim().notEmpty().withMessage("First name is required"),
  body("lastName").trim().notEmpty().withMessage("Last name is required"),
  body("email").trim().isEmail().withMessage("A valid email is required").toLowerCase(),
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

function hotelValidation(partial = false) {
  const field = (name: string) => partial ? body(name).optional() : body(name);
  return [
    ...["name", "city", "country", "description", "type"].map((name) =>
      field(name).isString().bail().trim().notEmpty().withMessage(`${name} is required`)),
    field("pricePerNight").isFloat({ min: 0, max: 1000000 }).withMessage("Price must be between 0 and 1,000,000").toFloat(),
    field("adultCount").isInt({ min: 1, max: 100 }).withMessage("Adult capacity must be between 1 and 100").toInt(),
    field("childCount").isInt({ min: 0, max: 100 }).withMessage("Child capacity must be between 0 and 100").toInt(),
    field("starRating").isInt({ min: 1, max: 5 }).withMessage("Star rating must be between 1 and 5").toInt(),
    body("roomCount").optional().isInt({ min: 1, max: 10000 }).withMessage("Room count must be between 1 and 10,000").toInt(),
    field("facilities").isArray({ min: 1 }).withMessage("At least one facility is required"),
    body("facilities.*").isString().bail().trim().notEmpty().withMessage("Amenities cannot be empty"),
  ];
}
const createHotelValidation = hotelValidation();
const updateHotelValidation = hotelValidation(true);

export { registerValidation, loginValidation, bookingValidation, deleteBookingValidation, createHotelValidation, updateHotelValidation };
