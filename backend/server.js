import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import authRoutes from "./src/routes/auth.routes.js";
import mealdbRoutes from "./src/routes/mealdb.routes.js";
import pantryRoutes from "./src/routes/pantry.routes.js";
import recipeRoutes from "./src/routes/recipe.routes.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT;

const allowedOrigin = (
    process.env.CLIENT_URL || "https://servio-7ln5fbm8k-devzapp1.vercel.app"
).replace(/\/$/, "");

app.use(
    cors({
        origin: allowedOrigin,
        credentials: true,
    })
);

app.use(express.json({ limit: "10mb" }));
app.use(cookieParser());

app.get("/", (req, res) => {
    res.send("Welcome to servio!");
});

app.use("/api/auth", authRoutes);
app.use("/api/meals", mealdbRoutes);
app.use("/api/pantry", pantryRoutes);
app.use("/api/recipes", recipeRoutes);

app.listen(PORT, () => {
    console.log(`Servio server running on port ${PORT}`);
});