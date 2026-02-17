const express = require("express");
const router = express.Router();
const Customer = require("../models/Customer");

// Customer Registration
router.post("/register", async (req, res) => {
    try {
        const newCustomer = new Customer(req.body);
        await newCustomer.save();
        res.status(201).json({ message: "Customer registered successfully" });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
