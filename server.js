// Load environment variables (must be the very first line)
require("dotenv").config(); 

const express = require("express");
const mysql = require("mysql2/promise");
const app = express();
const port = process.env.PORT || 3000;
app.use(express.json());
const dbConfig = {
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD, 
    database: process.env.DB_DATABASE
};
app.get("/books", async (req, res) => {
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute("SELECT * FROM books");
        await connection.end();
        res.status(200).json(rows);
    } catch (error) {
        console.error("Error fetching books:", error);
        res.status(500).send("Database connection or query error");
    }
});
app.get("/books/:id", async (req, res) => {
    const bookId = req.params.id;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [rows] = await connection.execute("SELECT * FROM books WHERE id = ?", [bookId]);
        await connection.end();
        
        if (rows.length === 0) {
            return res.status(404).send("Book not found");
        } 
        res.status(200).json(rows[0]);
    } catch (error) {
        console.error("Error fetching book:", error);
        res.status(500).send("Database error");
    }
});
app.post("/books", async (req, res) => {
    const { names, author, published_date } = req.body;
    if (!names || !author) {
        return res.status(400).send("Missing required fields: names and author");
    }

    try {
        const connection = await mysql.createConnection(dbConfig);
        const [result] = await connection.execute(
            "INSERT INTO books (names, author, published_date) VALUES (?, ?, ?)",
            [names, author, published_date]
        );
        await connection.end();
        res.status(201).json({ message: "Book added successfully", id: result.insertId });
    } catch (error) {
        console.error("Error inserting book:", error);
        res.status(500).send("Database error");
    }
});
app.put("/books/:id", async (req, res) => {
    const bookId = req.params.id;
    const { names, author, published_date } = req.body;
    
    if (!names && !author && !published_date) {
        return res.status(400).send("No fields provided for update");
    }
    let query = "UPDATE books SET ";
    const updates = [];
    const values = [];

    if (names) { updates.push("names = ?"); values.push(names); }
    if (author) { updates.push("author = ?"); values.push(author); }
    if (published_date) { updates.push("published_date = ?"); values.push(published_date); }

    query += updates.join(", ") + "WHERE id = ?";
    values.push(bookId);

    try {
        const connection = await mysql.createConnection(dbConfig);
        const [result] = await connection.execute(query, values);
        await connection.end();
        if (result.affectedRows === 0) {
            return res.status(404).send("Book not found or no change made");
        }
        res.status(200).send("Book updated successfully");
    } catch (error) {
        console.error("Error updating book:", error);
        res.status(500).send("Database error");
    }
});
app.delete("/books/:id", async (req, res) => {
    const bookId = req.params.id;
    try {
        const connection = await mysql.createConnection(dbConfig);
        const [result] = await connection.execute("DELETE FROM books WHERE id = ?", [bookId]);
        await connection.end();

        if (result.affectedRows === 0) {
            return res.status(404).send("Book not found");
        }
        res.status(200).send("Book deleted successfully");
    } catch (error) {
        console.error("Error deleting book:", error);
        res.status(500).send("Database error");
    }
});
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});