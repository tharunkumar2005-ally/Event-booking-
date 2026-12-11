const mongoose = require('mongoose');
const Event = require('../models/Event');

exports.getAllEvents = async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({ message: 'Database connection is not ready yet. Please try again.' });
        }

        const filters = {};
        if (req.query.category) {
            filters.category = req.query.category;
        }
        const ticketPriceQuery = req.query.ticketPrice ?? req.query.ticketprice;
        if (ticketPriceQuery !== undefined) {
            const parsedPrice = Number(ticketPriceQuery);
            if (Number.isNaN(parsedPrice)) {
                return res.status(400).json({ message: 'Invalid ticketPrice filter' });
            }
            filters.ticketPrice = parsedPrice;
        }

        const events = await Event.find(filters).sort({ date: 1 });
        res.status(200).json(events || []);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};


exports.getEventById = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid event ID' });
        }
        const event = await Event.findById(req.params.id);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        res.json(event);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};


exports.createEvent = async (req, res) => {
    const {
        title,
        description,
        date,
        location,
        category,
        totalSeats,
        availableSeats,
        ticketPrice,
        ticketprice,
        imageurl,
        imageUrl
    } = req.body || {};

    try {
        const resolvedTicketPrice = ticketPrice ?? ticketprice;
        const resolvedImageUrl = imageurl ?? imageUrl;

        const event = await Event.create({
            title,
            description,
            date,
            location,
            category,
            totalSeats,
            availableSeats: availableSeats ?? totalSeats,
            ticketPrice: resolvedTicketPrice,
            imageurl: resolvedImageUrl,
            createdBy: req.user._id
        });
        res.status(201).json(event);
    } catch (error) {
        const status = error.name === 'ValidationError' ? 400 : 500;
        res.status(status).json({ error: error.message });
    }
};

exports.updateEvent = async (req, res) => {
    const {
        title,
        description,
        date,
        location,
        category,
        totalSeats,
        availableSeats,
        ticketPrice,
        ticketprice,
        imageurl,
        imageUrl
    } = req.body || {};

    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid event ID' });
        }

        const updateData = {};
        if (title !== undefined) updateData.title = title;
        if (description !== undefined) updateData.description = description;
        if (date !== undefined) updateData.date = date;
        if (location !== undefined) updateData.location = location;
        if (category !== undefined) updateData.category = category;
        if (totalSeats !== undefined) updateData.totalSeats = totalSeats;
        if (availableSeats !== undefined) updateData.availableSeats = availableSeats;
        if (ticketPrice !== undefined || ticketprice !== undefined) {
            updateData.ticketPrice = ticketPrice ?? ticketprice;
        }
        if (imageurl !== undefined || imageUrl !== undefined) {
            updateData.imageurl = imageurl ?? imageUrl;
        }

        const event = await Event.findByIdAndUpdate(
            req.params.id,
            updateData,
            { new: true, runValidators: true }
        );
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        res.json(event);
    } catch (error) {
        const status = error.name === 'ValidationError' ? 400 : 500;
        res.status(status).json({ error: error.message });
    }
};


exports.deleteEvent = async (req, res) => {
    try {
        if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ error: 'Invalid event ID' });
        }
        const event = await Event.findByIdAndDelete(req.params.id);
        if (!event) {
            return res.status(404).json({ error: 'Event not found' });
        }
        res.json({ message: 'Event deleted successfully' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
};
