const mongoose = require('mongoose');
const Booking = require('../models/Bookings.js');
const OTP = require('../models/OTP');
const Event = require('../models/Event');
const { sendOTPEmail, sentBookingEmail } = require('../utils/email');

const generateOtp = () => {
    return Math.floor(100000 + Math.random() * 900000).toString();
};

exports.sendBookingOTP = async (req, res) => {
    try {
        const otp = generateOtp();
        await OTP.findOneAndDelete({ email: req.user.email, action: 'event_booking' });
        await OTP.create({ email: req.user.email, otp, action: 'event_booking' });
        await sendOTPEmail(req.user.email, otp, 'event_booking');
        res.json({ message: 'OTP sent to email!' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.bookEvent = async (req, res) => {
    try {
        const { eventId, otp } = req.body || {};

        if (!eventId || !otp) {
            return res.status(400).json({ error: 'eventId and otp are required' });
        }
        if (!mongoose.Types.ObjectId.isValid(eventId)) {
            return res.status(400).json({ error: 'Invalid eventId' });
        }

        const otpRecord = await OTP.findOne({ email: req.user.email, action: 'event_booking' }).sort({ createdAT: -1 });
        if (!otpRecord) {
            return res.status(400).json({ error: 'Invalid or expired OTP' });
        }
        if (Date.now() - new Date(otpRecord.createdAT).getTime() > 5 * 60 * 1000) {
            await OTP.deleteMany({ email: req.user.email, action: 'event_booking' });
            return res.status(400).json({ error: 'OTP has expired. Please request a new OTP.' });
        }
        if (otpRecord.otp !== String(otp).trim()) {
            return res.status(400).json({ error: 'Invalid OTP' });
        }

        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }

        if (event.availableSeats <= 0) {
            return res.status(400).json({ error: 'No seats available' });
        }

        const existingBooking = await Booking.findOne({
            userId: req.user._id,
            eventId,
            status: { $ne: 'cancelled' }
        });
        if (existingBooking) {
            return res.status(400).json({ error: 'You have already booked this event' });
        }

        const booking = await Booking.create({
            userId: req.user._id,
            eventId,
            status: 'pending',
            paymentStatus: 'non_paid',
            amount: event.ticketPrice
        });

        await OTP.deleteMany({ email: req.user.email, action: 'event_booking' });
        res.status(201).json({
            message: 'Booking created. Please check your email for confirmation',
            booking
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.confirmBooking = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid booking ID' });
        }

        const { paymentStatus } = req.body || {};
        if (paymentStatus !== undefined && !['paid', 'non_paid'].includes(paymentStatus)) {
            return res.status(400).json({ error: 'Invalid payment status' });
        }

        const booking = await Booking.findById(req.params.id)
            .populate('eventId')
            .populate('userId', 'name email');

        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }
        if (booking.status === 'confirmed') {
            return res.status(400).json({ error: 'Booking is already confirmed' });
        }
        if (booking.status === 'cancelled') {
            return res.status(400).json({ error: 'Booking is already cancelled' });
        }
        if (!booking.eventId) {
            return res.status(404).json({ error: 'Event not found' });
        }

        const event = await Event.findById(booking.eventId._id);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        if (event.availableSeats <= 0) {
            return res.status(400).json({ error: 'No seats available' });
        }

        booking.status = 'confirmed';
        if (paymentStatus) {
            booking.paymentStatus = paymentStatus;
        }
        await booking.save();

        event.availableSeats -= 1;
        await event.save();

        // Admin confirms booking; send confirmation email to the booking owner
        if (booking.userId && booking.userId.email) {
            try {
                await sentBookingEmail(booking.userId.email, booking.userId.name, event.title);
            } catch (emailErr) {
                console.error('Failed to send booking confirmation email:', emailErr.message);
            }
        }

        res.json({ message: 'Booking confirmed', booking });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ userId: req.user._id }).populate('eventId').sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find()
            .populate('eventId')
            .populate('userId', 'name email')
            .sort({ createdAt: -1 });
        res.json(bookings);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};

exports.cancelBooking = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid booking ID' });
        }

        const booking = await Booking.findById(req.params.id);
        if (!booking) {
            return res.status(404).json({ error: 'Booking not found' });
        }
        if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ error: 'Unauthorized' });
        }

        const wasConfirmed = booking.status === 'confirmed';

        if (wasConfirmed) {
            const event = await Event.findById(booking.eventId);
            if (event) {
                event.availableSeats += 1;
                await event.save();
            }
        }

        await booking.deleteOne();
        res.json({ message: 'Booking cancelled' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};






