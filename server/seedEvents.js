const tls = require('tls');
if (typeof tls.getCACertificates === 'function' && typeof tls.setDefaultCACertificates === 'function') {
    tls.setDefaultCACertificates([
        ...tls.getCACertificates('default'),
        ...tls.getCACertificates('system')
    ]);
}

const dotenv = require('dotenv');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const Event = require('./models/Event');
const User = require('./models/User');

dotenv.config();

const SAMPLE_EVENTS = [
    {
        title: 'Full-Stack & AI Summit 2026',
        description: 'Keynotes, live architecture teardowns, and hands-on AI engineering sessions with industry leaders.',
        date: new Date('2026-12-20T10:00:00.000Z'),
        location: 'Bengaluru Convention Center',
        category: 'Technology',
        totalSeats: 180,
        availableSeats: 142,
        ticketPrice: 799,
        imageurl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'Sunburn Indie Music Nights',
        description: 'An open-air evening of indie bands, acoustic sets, and electronic headliners under the stars.',
        date: new Date('2026-12-22T18:30:00.000Z'),
        location: 'Phoenix Arena, Hyderabad',
        category: 'Music',
        totalSeats: 300,
        availableSeats: 215,
        ticketPrice: 999,
        imageurl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'UI/UX Design Systems Workshop',
        description: 'Build accessible component libraries, design tokens, and responsive prototypes in one intensive afternoon.',
        date: new Date('2026-12-24T09:30:00.000Z'),
        location: 'WeWork Galaxy, Bengaluru',
        category: 'Workshop',
        totalSeats: 60,
        availableSeats: 28,
        ticketPrice: 599,
        imageurl: 'https://images.unsplash.com/photo-1531403009284-440f080d1e12?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'Midnight Laughs Stand-Up Special',
        description: 'Five touring comedians bring fresh material, crowd work, and non-stop laughs for a Friday night out.',
        date: new Date('2026-12-26T20:00:00.000Z'),
        location: 'Habitat Comedy Club, Mumbai',
        category: 'Comedy',
        totalSeats: 120,
        availableSeats: 64,
        ticketPrice: 399,
        imageurl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'Cloud Native & DevOps Bootcamp',
        description: 'Practical Kubernetes, CI/CD pipelines, and observability patterns taught through real production labs.',
        date: new Date('2026-12-28T11:00:00.000Z'),
        location: 'T-Hub Phase 2, Hyderabad',
        category: 'Technology',
        totalSeats: 100,
        availableSeats: 74,
        ticketPrice: 499,
        imageurl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'City Lights 10K Night Run',
        description: 'Timed 5K and 10K community run with hydration stations, finisher medals, and post-run recovery zone.',
        date: new Date('2026-12-30T05:30:00.000Z'),
        location: 'Marina Promenade, Chennai',
        category: 'Sports',
        totalSeats: 500,
        availableSeats: 380,
        ticketPrice: 350,
        imageurl: 'https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'Startup Founders & Investor Pitch Day',
        description: 'Live seed-stage startup pitches, founder fireside chats, and curated 1-on-1 networking sessions.',
        date: new Date('2027-01-04T10:00:00.000Z'),
        location: 'DLF CyberHub, Gurugram',
        category: 'Business',
        totalSeats: 150,
        availableSeats: 95,
        ticketPrice: 1299,
        imageurl: 'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'Acoustic Strings & Symphony Gala',
        description: 'A serene concert hall performance featuring classical chamber pieces and modern film scores.',
        date: new Date('2027-01-07T19:00:00.000Z'),
        location: 'NCPA Tata Theatre, Mumbai',
        category: 'Music',
        totalSeats: 220,
        availableSeats: 110,
        ticketPrice: 1499,
        imageurl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'Artisan Street Food & Craft Carnival',
        description: 'Explore 40+ local food pop-ups, live pottery corners, and weekend acoustic buskers.',
        date: new Date('2027-01-10T16:00:00.000Z'),
        location: 'Jawaharlal Nehru Stadium Grounds, New Delhi',
        category: 'Food & Art',
        totalSeats: 400,
        availableSeats: 312,
        ticketPrice: 249,
        imageurl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1000&q=80'
    },
    {
        title: 'Open Source & Git Community Meetup',
        description: 'Free community evening for students and developers to learn open-source workflows and make their first PR.',
        date: new Date('2027-01-12T17:30:00.000Z'),
        location: 'IIT Madras Research Park, Chennai',
        category: 'Workshop',
        totalSeats: 90,
        availableSeats: 55,
        ticketPrice: 0,
        imageurl: 'https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=1000&q=80'
    }
];

async function seed() {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    let organizer = await User.findOne({ role: 'admin' });
    if (!organizer) {
        organizer = await User.findOne();
    }
    if (!organizer) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash('Admin@12345', salt);
        organizer = await User.create({
            name: 'EventBook Admin',
            email: process.env.EMAIL_USER || 'admin@eventbook.local',
            password: hashedPassword,
            role: 'admin',
            isVerified: true
        });
    }

    let inserted = 0;
    for (const item of SAMPLE_EVENTS) {
        const exists = await Event.findOne({ title: item.title });
        if (!exists) {
            await Event.create({
                ...item,
                createdBy: organizer._id
            });
            inserted += 1;
        }
    }

    const total = await Event.countDocuments();
    console.log(`Seed complete: inserted ${inserted} new events (total in DB: ${total})`);
    await mongoose.disconnect();
}

seed().catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
});
