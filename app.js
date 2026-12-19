
if (process.env.NODE_ENV !== "production") {
    require("dotenv").config();
}

const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const port = process.env.PORT || 7070;
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("./utils/ExpressError.js");
const session = require("express-session");
const { MongoStore } = require("connect-mongo");
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");

const listingRoutes = require("./routes/listing.js");
const reviewsRoutes = require("./routes/review.js");
const userRoutes = require("./routes/user.js");

// MongoDB connection URL
const dburl = process.env.ATLASDB_URL || process.env.ATLASTDB_URL;
const isProduction = process.env.NODE_ENV === "production";
const sessionSecret = process.env.SECRET || "development-only-session-secret";

if (isProduction && !dburl) {
    throw new Error("ATLASDB_URL must be set in the production environment.");
}
if (!isProduction && !dburl) {
    throw new Error("ATLASDB_URL is missing. Copy .env.example to .env and set your MongoDB Atlas connection string.");
}
if (isProduction && !process.env.SECRET) {
    throw new Error("SECRET must be set in the production environment.");
}

// Middleware
app.use(methodOverride("_method"));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.engine("ejs", ejsMate);

app.use(express.static(path.join(__dirname, "public")));

const store = isProduction
    ? MongoStore.create({
        mongoUrl: dburl,
        crypto: {
            secret: process.env.SECRET,
        },
        touchAfter: 24 * 3600,
    })
    : undefined;

if (store) {
    store.on("error", (err) => {
        console.error("ERROR IN MONGO SESSION STORE:", err);
    });
} else {
    console.warn("Using in-memory sessions in development.");
}

// Session options
const sessionOptions = {
    ...(store ? { store } : {}),
    secret: sessionSecret,
    resave: false,
    saveUninitialized: true,
    cookie: {
        expires: Date.now() + 7 * 24 * 60 * 60 * 1000,
        maxAge: 7 * 24 * 60 * 60 * 1000,
        httpOnly: true,
    },
};

// Session and Flash
app.use(session(sessionOptions));
app.use(flash());

// Passport configuration
app.use(passport.initialize());
app.use(passport.session());

passport.use(new LocalStrategy(User.authenticate()));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());

// Local variables
app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.currUser = req.user || null;
    next();
});

// Routes
app.get("/", (req, res) => {
    res.redirect("/listings");
});
app.use((req, res, next) => {
    if (mongoose.connection.readyState !== 1) {
        return next(new ExpressError(503, "Database is unavailable. Check your MongoDB connection and restart the app."));
    }
    next();
});
app.use("/listings", listingRoutes);
app.use("/listings/:id/reviews", reviewsRoutes);
app.use("/", userRoutes);

// 404 Error
app.all("/*splat", (req, res, next) => {
    next(new ExpressError(404, "Page Not Found"));
});

// Error Handler
app.use((err, req, res, next) => {
    let {
        statusCode = 500,
        message = "Something Went Wrong Please Try Again!"
    } = err;

    res.status(statusCode).render("error.ejs", { err });
});

app.listen(port, "0.0.0.0", () => {
    console.log(`Server started successfully on port ${port}`);
});

mongoose.connect(dburl, { serverSelectionTimeoutMS: 5000 }).then(() => {
    console.log("MongoDB connected successfully");
}).catch((err) => {
    console.error("Database connection failed:", err);
});
