import {Pool} from "pg";

console.log("DB CONFIG CHECK:", {
    host: process.env.DB_HOST ? "SET" : "MISSING",
    database: process.env.DB_NAME ? "SET" : "MISSING",
    user: process.env.DB_USER ? "SET" : "MISSING",
    password: process.env.DB_PASSWORD ? "SET" : "MISSING",
});

export const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.NODE_ENV === "production"
        ? { rejectUnauthorized: false }
        : false,
});

pool.on("error", (error) => {
    console.error("Unexpected PostgreSQL pool error: ", error.message);
});