import mongoose from "mongoose";
import { DB_URI } from "../../config/config.service.js";

export default async function DBConnection() {
    try {
        await mongoose.connect(DB_URI)
        console.log("DB connected successfully");
    } catch (error) {
        console.log("DB connection failed");
        throw error
    }
}
