
const User = require("../models/User");
const OTP = require("../models/OTP");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { sendOTPEmail } = require("../utils/email");

const OTP_TTL_MS = 5 * 60 * 1000;

const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

const normalizeEmail = (email) => String(email || "").trim().toLowerCase();

const generateToken = (id, role) => {
    return jwt.sign(
        { id, role },
        process.env.JWT_SECRET,
        { expiresIn: "7d" }
    );
};

// Register user
exports.registerUser = async (req, res) => {
    const { name, email, password } = req.body || {};

    try {
        const trimmedName = String(name || "").trim();
        const normalizedEmail = normalizeEmail(email);

        if (!trimmedName || !normalizedEmail || !password) {
            return res.status(400).json({
                message: "Name, email, and password are required"
            });
        }

        let userExists = await User.findOne({
            $or: [{ email: normalizedEmail }, { name: trimmedName }]
        });

        if (userExists) {
            return res.status(400).json({
                message: "User already exists"
            });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const user = await User.create({
            name: trimmedName,
            email: normalizedEmail,
            password: hashedPassword,
            role: "user",
            isVerified: false
        });

        const otp = generateOtp();

        await OTP.deleteMany({
            email: normalizedEmail,
            action: "account_verification"
        });

        await OTP.create({
            email: normalizedEmail,
            otp,
            action: "account_verification"
        });

        try {
            await sendOTPEmail(
                normalizedEmail,
                otp,
                "account_verification"
            );
        } catch (emailErr) {
            await User.deleteOne({ _id: user._id });
            await OTP.deleteMany({ email: normalizedEmail, action: "account_verification" });
            return res.status(500).json({
                message: "Failed to send verification OTP email. Please try again."
            });
        }

        res.status(201).json({
            message: "User registered successfully. Please check your email for OTP.",
            email: user.email
        });

    } catch (error) {
        res.status(400).json({
            message: error.message
        });
    }
};

// Login user
exports.loginUser = async (req, res) => {
    try {
        const { email, password } = req.body || {};
        const normalizedEmail = normalizeEmail(email);

        if (!normalizedEmail || !password) {
            return res.status(400).json({
                message: "Email and password are required"
            });
        }

        const user = await User.findOne({ email: normalizedEmail });

        if (!user) {
            return res.status(400).json({
                message: "Invalid credentials, please sign up first"
            });
        }

        const isMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!isMatch) {
            return res.status(400).json({
                message: "Invalid credentials"
            });
        }

        if (!user.isVerified && user.role === "user") {
            const otp = generateOtp();

            await OTP.deleteMany({
                email: normalizedEmail,
                action: "account_verification"
            });

            await OTP.create({
                email: normalizedEmail,
                otp,
                action: "account_verification"
            });

            await sendOTPEmail(
                normalizedEmail,
                otp,
                "account_verification"
            );

            return res.status(400).json({
                message: "Account not verified. A new OTP has been sent to your mail.",
                error: "Account not verified. A new OTP has been sent to your mail."
            });
        }

        res.json({
            message: "Login successful",
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id, user.role)
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Verify OTP
exports.verifyOTP = async (req, res) => {
    try {
        const { email, otp } = req.body || {};
        const normalizedEmail = normalizeEmail(email);
        const trimmedOtp = String(otp || "").trim();

        if (!normalizedEmail || !trimmedOtp) {
            return res.status(400).json({
                message: "Email and OTP are required"
            });
        }

        const latestOtp = await OTP.findOne({
            email: normalizedEmail,
            action: "account_verification"
        }).sort({ createdAT: -1 });

        if (!latestOtp) {
            return res.status(400).json({
                message: "Invalid or expired OTP"
            });
        }

        if (Date.now() - new Date(latestOtp.createdAT).getTime() > OTP_TTL_MS) {
            await OTP.deleteMany({ email: normalizedEmail, action: "account_verification" });
            return res.status(400).json({
                message: "OTP has expired. Please request a new OTP."
            });
        }

        if (latestOtp.otp !== trimmedOtp) {
            return res.status(400).json({
                message: "Invalid OTP. Please check and try again."
            });
        }

        const user = await User.findOneAndUpdate(
            { email: normalizedEmail },
            { isVerified: true },
            { new: true }
        );

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        await OTP.deleteMany({
            email: normalizedEmail,
            action: "account_verification"
        });

        res.json({
            message: "Account verified successfully. You can now log in.",
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id, user.role)
        });

    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};

// Resend account verification OTP
exports.resendOTP = async (req, res) => {
    try {
        const { email } = req.body || {};
        const normalizedEmail = normalizeEmail(email);

        if (!normalizedEmail) {
            return res.status(400).json({
                message: "Email is required"
            });
        }

        const user = await User.findOne({ email: normalizedEmail });
        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        if (user.isVerified) {
            return res.status(400).json({
                message: "Account is already verified. Please log in."
            });
        }

        const otp = generateOtp();

        await OTP.deleteMany({
            email: normalizedEmail,
            action: "account_verification"
        });

        await OTP.create({
            email: normalizedEmail,
            otp,
            action: "account_verification"
        });

        await sendOTPEmail(
            normalizedEmail,
            otp,
            "account_verification"
        );

        res.json({
            message: "A new verification OTP has been sent to your email."
        });
    } catch (error) {
        res.status(500).json({
            message: error.message
        });
    }
};
