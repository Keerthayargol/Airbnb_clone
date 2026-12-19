require("dotenv").config();

const mongoose = require("mongoose");
const initData = require("./data.js");
const Listing = require("../models/listing.js");

const mongoUrl = process.env.ATLASDB_URL || process.env.ATLASTDB_URL;

async function initDB() {
    if (!mongoUrl) {
        throw new Error("Set ATLASDB_URL or ATLASTDB_URL in your .env file.");
    }

    try {
        await mongoose.connect(mongoUrl);

        const titles = initData.data.map(({ title }) => title);
        const existingTitles = new Set(
            await Listing.distinct("title", { title: { $in: titles } })
        );
        const newListings = initData.data.filter(
            ({ title }) => !existingTitles.has(title)
        );

        if (newListings.length > 0) {
            await Listing.insertMany(newListings);
        }

        console.log(
            `Inserted ${newListings.length} listings; skipped ${initData.data.length - newListings.length} already present.`
        );
    } finally {
        await mongoose.disconnect();
    }
}

initDB().catch((err) => {
    console.error("Failed to initialize listings:", err);
    process.exitCode = 1;
});
