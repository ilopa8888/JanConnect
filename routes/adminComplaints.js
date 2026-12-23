
const express = require("express");
const router = express.Router();
const pool = require("../db/db");

router.post("/complaints", async (req, res) => {
    try {
        const adminEmail = "admin@gmail.com";

        const admin = await pool.query(
            "SELECT district_id FROM users WHERE email = $1 AND role = 'admin'",
            [adminEmail]
        );

        if (admin.rows.length === 0) {
            return res.status(404).json({
                message: "Admin not found"
            });
        }

        const districtId = admin.rows[0].district_id;
        if (districtId === null) {
            return res.status(409).json({
                message: "Admin is not assigned to a district"
            });
        }

        const complaints = await pool.query(
            "SELECT * FROM complaints WHERE district_id = $1",
            [districtId]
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
