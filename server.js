// server.js

const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const cors = require('cors');

// Load environment variables from .env file
dotenv.config();

// --- 1. CONFIGURATION ---
const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGO_URI;

// --- 2. MONGOOSE SCHEMA AND MODEL ---

// OTP Schema
const OtpSchema = new mongoose.Schema({
    otp: {
        type: String,
        required: true,
        trim: true,
    },
    username: { // New field to link OTP to user
        type: String,
        required: true,
        trim: true,
    },
    createdAt: {
        type: Date,
        default: Date.now,
        // Removed auto-expiry so OTPs persist in database
    }
});

const Otp = mongoose.model('Otp', OtpSchema);

const UserSchema = new mongoose.Schema({
    username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
    },
    password: { // Stored in PLAIN TEXT for this example only!
        type: String,
        required: true,
    }
});

const User = mongoose.model('User', UserSchema);

// --- 3. EXPRESS APPLICATION SETUP ---
const app = express();
app.use(cors());
app.use(express.json());

// --- 4. DATABASE CONNECTION ---

mongoose.connect(MONGODB_URI)
    .then(() => console.log('✅ MongoDB connected successfully.'))
    .catch(err => {
        console.error('❌ MongoDB connection error:', err);
        console.error('Please check your MONGO_URI in the .env file.');
        process.exit(1);
    });

// ------------------------------------------------------------------
// --- 5. ROUTES: REGISTER, LOGIN & OTP ---
// ------------------------------------------------------------------

app.post('/api/auth/register', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Please provide both username and password.' });
    }

    try {
        // Check if user already exists
        const existingUser = await User.findOne({ username });
        if (existingUser) {
            return res.status(409).json({ message: 'Username already taken.' });
        }

        // Create new user (NOTE: Storing plain text password for this example.
        // In a real application, you would hash the password before saving!)
        const newUser = new User({ username, password });
        await newUser.save();

        res.status(201).json({ message: 'User registered successfully. You can now log in.', username: newUser.username }); // Return username

    } catch (error) {
        console.error('Registration Error:', error);
        res.status(500).json({ message: 'Server error during registration.' });
    }
});


app.post('/api/auth/login', async (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ message: 'Please provide both username and password.' });
    }

    try {
        let user = await User.findOne({ username });
        if (!user) {
            // If user does not exist, create a new one
            user = new User({ username, password });
            await user.save();
            return res.status(201).json({ message: 'User created and logged in successfully.', username: user.username }); // Return username
        } else {
            // If user exists, just return successful login (no password check)
            return res.status(200).json({ message: 'Login successful.', username: user.username }); // Return username
        }

    } catch (error) {
        console.error('Login/Registration Error:', error);
        res.status(500).json({ message: 'Server error during login/registration.' });
    }
});

// New route to save OTP
app.post('/api/save-otp', async (req, res) => {
    const { otp, username } = req.body; // Expect username now
    console.log('Received OTP request:', { otp, username });

    if (!otp || !username) { // Validate both otp and username
        console.log('OTP or username is missing from request body.');
        return res.status(400).json({ message: 'OTP and username are required.' });
    }

    if (otp.length !== 6 || !/^\d+$/.test(otp)) {
        console.log('Invalid OTP format:', otp);
        return res.status(400).json({ message: 'OTP must be a 6-digit number.' });
    }

    try {
        const newOtp = new Otp({ otp, username }); // Save with username
        await newOtp.save();
        console.log('OTP saved successfully to DB:', newOtp.otp, 'for user:', newOtp.username);
        res.status(201).json({ message: 'OTP saved successfully.', otp: newOtp.otp, username: newOtp.username });
    } catch (error) {
        console.error('Save OTP Error:', error);
        res.status(500).json({ message: 'Server error during OTP saving.' });
    }
});

// ------------------------------------------------------------------
// --- 6. START SERVER ---
// ------------------------------------------------------------------

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
    console.log(`Configured MONGODB_URI: ${MONGODB_URI ? '******' : 'NOT SET'}`); // Mask URI for security
});