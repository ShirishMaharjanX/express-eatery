const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const multer = require('multer');
const path = require('path');
require('dotenv').config();

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));
app.use(express.static(path.join(__dirname)));

mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/express_eatery')
.then(() => console.log('✅ MongoDB Connected'))
.catch(err => console.error('❌ MongoDB Error:', err));

const userSchema = new mongoose.Schema({
    name: String,
    email: { type: String, unique: true },
    password: String,
    phone: String,
    role: { type: String, default: 'customer' },
    createdAt: { type: Date, default: Date.now }
});

const menuItemSchema = new mongoose.Schema({
    name: String,
    category: String,
    price: Number,
    description: String,
    image: String,
    isVeg: Boolean,
    isAvailable: { type: Boolean, default: true }
});

const orderSchema = new mongoose.Schema({
    orderNumber: String,
    customer: { name: String, email: String, phone: String },
    items: [{ name: String, quantity: Number, price: Number }],
    totalAmount: Number,
    status: { type: String, default: 'pending' },
    orderType: String,
    createdAt: { type: Date, default: Date.now }
});

const reservationSchema = new mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    date: Date,
    time: String,
    guests: Number,
    status: { type: String, default: 'pending' },
    createdAt: { type: Date, default: Date.now }
});

const contactSchema = new mongoose.Schema({
    name: String,
    email: String,
    phone: String,
    subject: String,
    message: String,
    createdAt: { type: Date, default: Date.now }
});

const reviewSchema = new mongoose.Schema({
    customer: { name: String, email: String },
    rating: Number,
    comment: String,
    isApproved: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
});

const newsletterSchema = new mongoose.Schema({
    email: { type: String, unique: true },
    isActive: { type: Boolean, default: true },
    subscribedAt: { type: Date, default: Date.now }
});

const User = mongoose.model('User', userSchema);
const MenuItem = mongoose.model('MenuItem', menuItemSchema);
const Order = mongoose.model('Order', orderSchema);
const Reservation = mongoose.model('Reservation', reservationSchema);
const Contact = mongoose.model('Contact', contactSchema);
const Review = mongoose.model('Review', reviewSchema);
const Newsletter = mongoose.model('Newsletter', newsletterSchema);

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, 'uploads/'),
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});
const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 } });

const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
    }
});

const sendEmail = async (to, subject, html) => {
    try {
        await transporter.sendMail({ from: process.env.EMAIL_USER, to, subject, html });
        return true;
    } catch (error) {
        console.error('Email error:', error);
        return false;
    }
};

const auth = (req, res, next) => {
    const token = req.headers['authorization']?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'Token required' });
    
    jwt.verify(token, process.env.JWT_SECRET || 'secret', (err, user) => {
        if (err) return res.status(403).json({ error: 'Invalid token' });
        req.user = user;
        next();
    });
};

const isAdmin = (req, res, next) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
    next();
};

app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, password, phone } = req.body;
        const hashedPassword = await bcrypt.hash(password, 10);
        const user = await User.create({ name, email, password: hashedPassword, phone });
        const token = jwt.sign({ id: user._id, email, role: user.role }, process.env.JWT_SECRET || 'secret');
        res.json({ token, user: { id: user._id, name, email, role: user.role } });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email });
        if (!user || !await bcrypt.compare(password, user.password)) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }
        const token = jwt.sign({ id: user._id, email, role: user.role }, process.env.JWT_SECRET || 'secret');
        res.json({ token, user: { id: user._id, name: user.name, email, role: user.role } });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/menu', async (req, res) => {
    try {
        const { category, search } = req.query;
        let query = { isAvailable: true };
        if (category) query.category = category;
        if (search) query.$or = [
            { name: { $regex: search, $options: 'i' } },
            { description: { $regex: search, $options: 'i' } }
        ];
        const items = await MenuItem.find(query);
        res.json(items);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/menu', auth, isAdmin, upload.single('image'), async (req, res) => {
    try {
        const data = { ...req.body, image: req.file ? `/uploads/${req.file.filename}` : null };
        const item = await MenuItem.create(data);
        res.json(item);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.put('/api/menu/:id', auth, isAdmin, upload.single('image'), async (req, res) => {
    try {
        const data = { ...req.body };
        if (req.file) data.image = `/uploads/${req.file.filename}`;
        const item = await MenuItem.findByIdAndUpdate(req.params.id, data, { new: true });
        res.json(item);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.delete('/api/menu/:id', auth, isAdmin, async (req, res) => {
    try {
        await MenuItem.findByIdAndDelete(req.params.id);
        res.json({ message: 'Deleted' });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/orders', async (req, res) => {
    try {
        const orderNumber = 'ORD' + Date.now();
        const order = await Order.create({ ...req.body, orderNumber });
        
        await sendEmail(order.customer.email, 'Order Confirmation', `
            <h2>Order Confirmed</h2>
            <p>Order Number: ${orderNumber}</p>
            <p>Total: Rs. ${order.totalAmount}</p>
        `);
        
        res.json(order);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/orders', auth, isAdmin, async (req, res) => {
    try {
        const orders = await Order.find().sort({ createdAt: -1 });
        res.json(orders);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.patch('/api/orders/:id/status', auth, isAdmin, async (req, res) => {
    try {
        const order = await Order.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
        await sendEmail(order.customer.email, 'Order Update', `
            <h2>Order Status Updated</h2>
            <p>Order: ${order.orderNumber}</p>
            <p>Status: ${order.status}</p>
        `);
        res.json(order);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/reservations', async (req, res) => {
    try {
        const reservation = await Reservation.create(req.body);
        await sendEmail(reservation.email, 'Reservation Confirmation', `
            <h2>Reservation Confirmed</h2>
            <p>Date: ${new Date(reservation.date).toLocaleDateString()}</p>
            <p>Time: ${reservation.time}</p>
            <p>Guests: ${reservation.guests}</p>
        `);
        res.json(reservation);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/reservations', auth, isAdmin, async (req, res) => {
    try {
        const reservations = await Reservation.find().sort({ date: 1 });
        res.json(reservations);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.patch('/api/reservations/:id/status', auth, isAdmin, async (req, res) => {
    try {
        const reservation = await Reservation.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true });
        res.json(reservation);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/contact', async (req, res) => {
    try {
        const contact = await Contact.create(req.body);
        await sendEmail(contact.email, 'Message Received', `
            <h2>Thank you for contacting us</h2>
            <p>We'll get back to you soon.</p>
        `);
        res.json(contact);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/contact', auth, isAdmin, async (req, res) => {
    try {
        const messages = await Contact.find().sort({ createdAt: -1 });
        res.json(messages);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/reviews', async (req, res) => {
    try {
        const review = await Review.create(req.body);
        res.json(review);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/reviews', async (req, res) => {
    try {
        const reviews = await Review.find({ isApproved: true }).sort({ createdAt: -1 });
        res.json(reviews);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.patch('/api/reviews/:id/approve', auth, isAdmin, async (req, res) => {
    try {
        const review = await Review.findByIdAndUpdate(req.params.id, { isApproved: req.body.isApproved }, { new: true });
        res.json(review);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/newsletter/subscribe', async (req, res) => {
    try {
        const subscription = await Newsletter.create({ email: req.body.email });
        await sendEmail(req.body.email, 'Newsletter Subscription', `
            <h2>Welcome to our Newsletter!</h2>
            <p>Thank you for subscribing.</p>
        `);
        res.json(subscription);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/newsletter', auth, isAdmin, async (req, res) => {
    try {
        const subscribers = await Newsletter.find({ isActive: true });
        res.json(subscribers);
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/api/analytics/dashboard', auth, isAdmin, async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        
        const todayOrders = await Order.countDocuments({ createdAt: { $gte: today } });
        const pendingOrders = await Order.countDocuments({ status: 'pending' });
        const totalCustomers = await User.countDocuments({ role: 'customer' });
        const subscribers = await Newsletter.countDocuments({ isActive: true });
        
        res.json({ todayOrders, pendingOrders, totalCustomers, subscribers });
    } catch (error) {
        res.status(400).json({ error: error.message });
    }
});

app.get('/', (req, res) => {
    res.json({ message: 'Express Eatery API', version: '1.0.0' });
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'OK', database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`🍽️  Express Eatery API running on port ${PORT}`);
});

module.exports = app;