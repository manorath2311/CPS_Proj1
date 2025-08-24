import express from 'express';
import pkg from 'pg';
import path from 'path';
import { fileURLToPath } from 'url';
const { Pool } = pkg;
const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, '../frontend')));
import dotenv from 'dotenv';
dotenv.config();

const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_DATABASE,
    password: process.env.DB_PASSWORD,
    port: parseInt(process.env.DB_PORT, 10)
}); 
pool.connect()
    .then(() => console.log("Connected to PostgreSQL"))
    .catch(err => console.error("Connection error", err.stack));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.listen(3000, () => {
    console.log('Server listening on port 3000');
});
app.get('/', (req, res) => {
    //res.send('Server is running!');
    const rex=path.join(__dirname, '../frontend/index.ejs');
    res.render(rex);
}); 
app.post('/submit_details', (req, res) => {
    const { temperature, moisture } = req.body;
    console.log(`Temperature: ${temperature}, Moisture: ${moisture}`);
    const rex=path.join(__dirname, '../frontend/home.ejs');
    res.render(rex, { temperature, moisture });

});
 
                                   