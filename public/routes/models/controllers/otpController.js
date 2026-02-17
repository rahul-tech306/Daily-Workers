exports.sendOtp = async (req, res) => {
    const { phone } = req.body;
    const otp = Math.floor(100000 + Math.random() * 900000); // Generate 6-digit OTP
    // Save OTP to the database (or use an OTP service)
    res.status(200).json({ message: "OTP sent successfully", otp });
};

exports.verifyOtp = async (req, res) => {
    const { phone, otp } = req.body;
    // Check OTP from the database
    res.status(200).json({ message: "OTP verified successfully" });
};
