const bcrypt = require("bcrypt");
const pool = require("../db");

async function createAdmin() {
    let client;

    try {
        const name = process.env.ADMIN_NAME?.trim();
        const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
        const password = process.env.ADMIN_PASSWORD;

        // Validate admin details
        if (!name || name.length > 100) {
            throw new Error("Valid admin name is required");
        }

        if (
            !email ||
            email.length > 255 ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
        ) {
            throw new Error("Valid admin email is required");
        }

        if (
            !password ||
            password.length < 12 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            throw new Error(
                "Password must be at least 12 characters and at most 72 UTF-8 bytes"
            );
        }

        // Hash the password before storing it
        const passwordHash = await bcrypt.hash(password, 12);

        client = await pool.connect();
        await client.query("BEGIN");

        // Prevent simultaneous admin creation
        await client.query(
            "LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE"
        );

        const existingAdmin = await client.query(
            "SELECT id FROM users WHERE role = $1 LIMIT 1",
            ["ADMIN"]
        );

        if (existingAdmin.rows.length > 0) {
            throw new Error("An admin account already exists");
        }

        // Create the initial admin
        const result = await client.query(
            `INSERT INTO users
                (name, email, password_hash, role, is_active)
             VALUES ($1, $2, $3, $4, TRUE)
             RETURNING id, name, email, role`,
            [name, email, passwordHash, "ADMIN"]
        );

        await client.query("COMMIT");

        console.log("Admin account created successfully");
        console.log(result.rows[0]);

    } catch (error) {
        if (client) {
            await client.query("ROLLBACK").catch(() => {});
        }

        console.error(
            error.code === "23505"
                ? "Email is already registered"
                : error.message
        );

        process.exitCode = 1;

    } finally {
        if (client) {
            client.release();
        }

        await pool.end();
    }
}

createAdmin();
