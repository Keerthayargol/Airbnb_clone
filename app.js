
if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

// Routes
const listingRoutes = require("./routes/listing.js");
const reviewsRoutes = require("./routes/review.js");
const userRoutes = require("./routes/user.js");

// Database configuration
const dburl = process.env.ATLASDB_URL || process.env.ATLASTDB_URL;
const isProduction = process.env.NODE_ENV === "production";

if (!dburl) {
    throw new Error("ATLASDB_URL is missing. Set it in your environment variables.");
}

if (isProduction && !process.env.SECRET) {
    throw new Error("SECRET is missing from production environment variables.");
}

const sessionSecret = process.env.SECRET || "development-only-session-secret";

// Cache the MongoDB connection across requests
let dbConnectionPromise;

const connectDB = async () => {
    if (mongoose.connection.readyState === 1) {
        return;
    }

    if (!dbConnectionPromise) {
        dbConnectionPromise = mongoose.connect(dburl, {
            serverSelectionTimeoutMS: 10000
        }).catch((err) => {
            dbConnectionPromise = null;
            throw err;
        });
    }

    await dbConnectionPromise;
};

// Express configuration
app.set("trust proxy", 1);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.engine("ejs", ejsMate);

app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

// MongoDB session store
const store = isProduction
    ? MongoStore.create({
        mongoUrl: dburl,
        crypto: {
            secret: sessionSecret
        },
        touchAfter: 24 * 3600
    })
    : undefined;

if (store) {
    store.on("error", (err) => {
        console.error("MongoDB session store error:", err);
    });
}

// Session configuration
app.use(session({
    ...(store ? { store } : {}),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax"
    }
}));

app.use(flash());

// Passport configuration
app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));
passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Local template variables
app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user || null;
    next();
});

// Connect to MongoDB before handling application routes
app.use(async (req, res, next) => {
    try {
        await connectDB();
        next();
    } catch (err) {
        console.error("MongoDB connection error:", err);
        next(new ExpressError(503, "Database connection failed. Please try again later."));
    }
});

// Main route
app.get("/", (req, res) => {
    res.redirect("/listings");
});

// Application routes
app.use("/listings", listingRoutes);
app.use("/listings/:id/reviews", reviewsRoutes);
app.use("/", userRoutes);

// 404 handler
app.all("/*splat", (req, res, next) => {
    next(new ExpressError(404, "Page Not Found"));
});

// Error handler
app.use((err, req, res, next) => {
    console.error(err);

    const statusCode = err.statusCode || 500;
    const message = err.message || "Something Went Wrong";

    res.status(statusCode).render("error.ejs", {
        err: {
            ...err,
            message,
            statusCode
        }
    });
});

// Export the Express app for Vercel
module.exports = app;

// Start a normal HTTP server only when running locally
if (require.main === module) {
    connectDB()
        .then(() => {
            const port = process.env.PORT || 7070;

            app.listen(port, "0.0.0.0", () => {
                console.log(`Server started successfully on port ${port}`);
            });
        })
        .catch((err) => {
            console.error("Failed to connect to MongoDB:", err);
            process.exit(1);
        });
}
