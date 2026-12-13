
const db = require('./db');

async function createUser(username, email, passwordHash) {
    const result = await db`
        INSERT INTO users (username, email, password_hash)
        VALUES (${username}, ${email}, ${passwordHash})
        RETURNING id, username, email, created_at
    `;

    return result[0];
}

async function getUserByEmail(email) {
    const result = await db`
        SELECT id, email
        FROM users
        WHERE email = ${email}
    `;

    return result[0];
}

module.exports = { createUser, getUserByEmail };
