const express = require("express");
const router = express.Router();
const Worker = require("../models/Worker");

// Worker Registration
router.post("/register", async (req, res) => {
    try {
        const newWorker = new Worker(req.body);
        await newWorker.save();
        res.status(201).json({ message: "Worker registered successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Display Workers
router.get("/list", async (req, res) => {
    try {
        const workers = await Worker.find();
        res.status(200).json(workers);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
