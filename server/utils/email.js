
const tls = require("tls");
if (typeof tls.getCACertificates === "function" && typeof tls.setDefaultCACertificates === "function") {
    tls.setDefaultCACertificates([
        ...tls.getCACertificates("default"),
        ...tls.getCACertificates("system"),
    ]);
}

const nodemailer = require("nodemailer");
const dotenv = require("dotenv");

dotenv.config();


const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    }
});


// Send booking confirmation email
const sentBookingEmail = async (userEmail, username, eventTitle) => {
    try {
        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: `Booking Confirmed: ${eventTitle}`,
            html: `
                <h2>Hi ${username}!</h2>
                <p>Your booking for the event <strong>${eventTitle}</strong> is successfully confirmed.</p>
                <p>Thank you for choosing Event Booking.</p>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`Email sent successfully to ${userEmail}`);

    } catch (error) {
        console.error("Error sending booking email:", error);
        throw error;
    }
};

// Send OTP email
const sendOTPEmail = async (userEmail, otp, type) => {
    try {
        const title =
            type === "account_verification"
                ? "Verify Your Event Booking Account"
                : "Event Booking OTP";

        const msg =
            type === "account_verification"
                ? "Please use the following OTP to verify your new Event Booking account."
                : "Please use the following OTP to verify and confirm your event booking.";

        const mailOptions = {
            from: process.env.EMAIL_USER,
            to: userEmail,
            subject: title,
            html: `
                <div style="font-family: Arial, sans-serif; text-align: center; padding: 20px;">
                    <h2 style="color: #111;">${title}</h2>
                    <p style="color: #555; font-size: 16px;">${msg}</p>
                    <div style="margin: 20px auto; padding: 15px; font-size: 24px; font-weight: bold; color: #fff; background-color: #007BFF; width: fit-content; border-radius: 5px;">
                        ${otp}
                    </div>
                    <p style="color: #999; font-size: 14px;">This OTP will expire in 5 minutes.</p>
                </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log(`OTP email sent successfully to ${userEmail}`);

    } catch (error) {
        console.error("Error sending OTP email:", error);
        throw error;
    }
};

module.exports = {
    sentBookingEmail,
    sendBookingEmail: sentBookingEmail,
    sendOTPEmail
};
