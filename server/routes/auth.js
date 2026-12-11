
const express = require("express");
const router = express.Router();

const {
    registerUser,
    loginUser,
    verifyOTP,
    resendOTP
} = require("../controllers/authController");

// Register route
router.post("/register", registerUser);

// Login route
router.post("/login", loginUser);

// Verify OTP route
router.post("/verifyotp", verifyOTP);

// Resend OTP route
router.post("/resend-otp", resendOTP);

module.exports = router;
