import express from 'express';
import userRouter from './routes/user.routes.js'
import pantryRouter from './routes/pantryItems.js';
import geminiRouter from './routes/gemini.js';
import recipeRouter from './routes/recipe.js';
import mealPlanRouter from './routes/mealPlans.js';
import shoppingListRouter from './routes/shoppingListItems.js';
import cors from 'cors'
import dotenv from 'dotenv';
dotenv.config();

const app = express();
const PORT = process.env.PORT ?? 8000;


app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
if (process.env.TRUSTED_PROXY) app.set('trust proxy', process.env.TRUSTED_PROXY);
app.use('/api/gemini', geminiRouter);
app.use(express.json())
app.use(express.urlencoded({extended : true }))

app.get('/', (req,res) => {
    return res.status(200).send(`server is readyyyy`)
})

app.get('/api/test', (req, res) => {
    res.json({ message: "Backend is connected and working!" });
});

app.use('/api/meal-plans',mealPlanRouter)
app.use('/api/recipes', recipeRouter)
app.use('/api/users', userRouter);
app.use('/api/pantry', pantryRouter)
app.use("/api/shopping-list", shoppingListRouter)

app.listen(PORT, () => {
    return console.log(`the server is up and running at ${PORT}`)
})