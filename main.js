require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));
app.use('/uploads', express.static('uploads'));
app.use(express.static('views'));

mongoose.connect('mongodb://127.0.0.1:27017/workers_platform', {
    useNewUrlParser: true,
    useUnifiedTopology: true
}).then(() => {
    console.log("✅ MongoDB Connected");
}).catch((err) => {
    console.error("❌ MongoDB Connection Error:", err);
    process.exit(1);
});

// Storage configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const dir = './uploads/';
        if (!fs.existsSync(dir)) fs.mkdirSync(dir);
        cb(null, dir);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage: storage });

// Available categories
const CATEGORIES = [
    "carpenter", "plumber", "agriculture", "cleaner",
    "construction", "cook", "electrician", "mestris",
    "painter", "technical_repair"
];

// Schemas
const workerSchema = new mongoose.Schema({
    photo: { type: String },
    name: { type: String, required: true },
    age: { type: String, required: true },
    experience: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    category: { type: String, required: true, enum: CATEGORIES },
    createdAt: { type: Date, default: Date.now }
});

const customerSchema = new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true },
    address: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    photo: { type: String },
    createdAt: { type: Date, default: Date.now }
});

// Models
const Worker = mongoose.model('Worker', workerSchema);
const Customer = mongoose.model('Customer', customerSchema);

// Routes
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'select.html'));
});

app.get('/worker', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'sel_prof.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'register.html'));
});

app.get('/customer', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'customer_select.html'));
});

app.get('/workers', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'workers.html'));
});

app.get('/customer-profile', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'customer_profile.html'));
});

app.get('/about', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'about.html'));
});

// Register worker
app.post('/register', upload.single('photo'), async (req, res) => {
    try {
        const { name, age, experience, phone, address, city, state, category } = req.body;

        if (!category || !CATEGORIES.includes(category.toLowerCase())) {
            return res.status(400).json({ error: "Invalid category!" });
        }

        const lowerCategory = category.toLowerCase();
        const categoryModel = mongoose.model(lowerCategory, workerSchema, lowerCategory);

        // Check if the phone number already exists in any category collection
        for (const cat of CATEGORIES) {
            const catModel = mongoose.model(cat, workerSchema, cat);
            const existingWorker = await catModel.findOne({ phone });
            if (existingWorker) {
                return res.status(400).json({ success: false, error: "This phone number is already registered!" });
            }
        }

        const worker = new categoryModel({
            photo: req.file ? `/uploads/${req.file.filename}` : "",
            name, age, experience, phone, address, city, state, category: lowerCategory
        });

        await worker.save();
        res.json({ success: true, message: `Worker Registered Successfully in ${lowerCategory} category!`, worker });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message || "Internal Server Error" });
    }
});

// Update worker profile
app.post('/update-worker', async (req, res) => {
    try {
        const { phone, ...updateData } = req.body;
        let updatedWorker = null;

        // Find the worker in all category collections
        for (const category of CATEGORIES) {
            const categoryModel = mongoose.model(category, workerSchema, category);
            updatedWorker = await categoryModel.findOneAndUpdate(
                { phone },
                { $set: updateData },
                { new: true }
            );
            if (updatedWorker) break;
        }

        if (!updatedWorker) {
            return res.status(404).json({ 
                success: false, 
                message: "Worker not found" 
            });
        }

        res.json({ 
            success: true, 
            message: "Worker updated successfully", 
            worker: updatedWorker 
        });

    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message || "Internal Server Error" 
        });
    }
});

// Upload worker photo
app.post('/upload-photo', upload.single('photo'), async (req, res) => {
    try {
        const { phone } = req.body;
        if (!req.file) {
            return res.status(400).json({ 
                success: false, 
                error: "No photo uploaded" 
            });
        }

        const photoPath = `/uploads/${req.file.filename}`;
        let updatedWorker = null;

        // Update photo in the correct category collection
        for (const category of CATEGORIES) {
            const categoryModel = mongoose.model(category, workerSchema, category);
            updatedWorker = await categoryModel.findOneAndUpdate(
                { phone },
                { $set: { photo: photoPath } },
                { new: true }
            );
            if (updatedWorker) break;
        }

        if (!updatedWorker) {
            return res.status(404).json({ 
                success: false, 
                message: "Worker not found" 
            });
        }

        res.json({ 
            success: true, 
            message: "Photo uploaded successfully", 
            photoPath 
        });

    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message || "Internal Server Error" 
        });
    }
});

// Get worker by phone
app.get('/worker-by-phone/:phone', async (req, res) => {
    try {
        const { phone } = req.params;
        let worker = null;

        // Search in all category collections
        for (const category of CATEGORIES) {
            const categoryModel = mongoose.model(category, workerSchema, category);
            worker = await categoryModel.findOne({ phone });
            if (worker) break;
        }

        if (!worker) {
            return res.status(404).json({ 
                success: false, 
                message: "Worker not found" 
            });
        }

        res.json({ success: true, worker });

    } catch (error) {
        res.status(500).json({ 
            success: false, 
            error: error.message || "Internal Server Error" 
        });
    }
});

// Register customer
app.post('/customer-register', upload.single('photo'), async (req, res) => {
    try {
        const { name, email, phone, address, city, state } = req.body;

        const existingCustomer = await Customer.findOne({ phone });
        if (existingCustomer) {
            return res.status(400).json({ success: false, error: "This phone number is already registered!" });
        }

        const customer = new Customer({
            name, email, phone, address, city, state,
            photo: req.file ? `/uploads/${req.file.filename}` : null
        });

        await customer.save();
        res.json({ success: true, message: "Customer registered successfully!", customer });

    } catch (error) {
        res.status(500).json({ success: false, error: error.message || "Internal Server Error" });
    }
});

// Get workers by category
app.get('/category/:category', async (req, res) => {
    try {
        const category = req.params.category.trim().toLowerCase();
        if (!CATEGORIES.includes(category)) {
            return res.status(400).json({ success: false, error: `Invalid category: ${category}` });
        }

        const categoryModel = mongoose.model(category, workerSchema, category);
        const workers = await categoryModel.find().lean();

        if (!workers.length) {
            return res.status(404).json({ success: false, error: 'No workers found in this category' });
        }

        res.json({ success: true, workers });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message || "Internal Server Error" });
    }
});

app.get("/worker/:id", async (req, res) => {
    try {
        let worker = null;

        for (const category of CATEGORIES) {
            const categoryModel = mongoose.model(category, workerSchema, category);
            worker = await categoryModel.findById(req.params.id);
            if (worker) break;
        }

        if (!worker) return res.json({ success: false, message: "Worker not found" });

        res.json({ success: true, worker });

    } catch (err) {
        res.json({ success: false, message: err.message });
    }
});

const userSchema = new mongoose.Schema({
    name: { type: String, required: true },
    phoneNumber: { type: String, required: true, unique: true },
    role: { type: String, enum: ["customer", "worker"], required: true }
});

const User = mongoose.model("User", userSchema);
module.exports = User;

app.delete("/delete-worker/:id", async (req, res) => {
    try {
        const workerId = req.params.id;
        const deletedWorker = await WorkerModel.findByIdAndDelete(workerId);
        
        if (!deletedWorker) {
            return res.status(404).json({ success: false, error: "Worker not found" });
        }

        res.json({ success: true, message: "Worker deleted successfully" });
    } catch (error) {
        console.error("Error deleting worker:", error);
        res.status(500).json({ success: false, error: "Server error" });
    }
});



// Start server
app.listen(port, () => {
    console.log(`🚀 Server running on http://localhost:${port}`);
});