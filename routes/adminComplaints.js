
const express = require("express");
const router = express.Router();
const pool = require("../db/db");

router.get("/complaints", async (req, res) => {
    try {
        const adminEmail = "admin@gmail.com";

        const admin = await pool.query(
            "SELECT district FROM admins WHERE email = $1",
            [adminEmail]
        );

        if (admin.rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        const district = admin.rows[0].district;

        const complaints = await pool.query(
            "SELECT * FROM complaints WHERE district = $1",
            [district]
        );

        return res.status(200).json(complaints.rows);

    } catch (error) {
        console.error("Error fetching admin complaints:", error);

        return res.status(500).json({
            message: "Internal server error"
        });
    }
});

module.exports = router;
