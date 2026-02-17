const mongoose = require("mongoose");

const WorkerSchema = new mongoose.Schema({
    name: { type: String, required: true },
    category: { type: String, required: true }, // Example: Carpenter, Plumber, etc.
    phone: { type: String, required: true, unique: true },
    location: { type: String, required: true }
});

module.exports = mongoose.model("Worker", WorkerSchema);
