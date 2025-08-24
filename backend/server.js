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


pool.query(`CREATE TABLE IF NOT EXISTS sensor_data (
    id serial PRIMARY KEY,
    temperature float NOT NULL,
    moisture float NOT NULL,
    timestamp timestamp DEFAULT current_timestamp
);`)
    .then(() => console.log("Table ensured"))
    .catch(err => console.error("Table creation error", err.stack));

pool.query(`CREATE TABLE IF NOT EXISTS pump_status (
    id serial PRIMARY KEY,
    status boolean NOT NULL,
    timestamp timestamp DEFAULT current_timestamp
);`)
    .then(() => console.log("Table ensured"))
    .catch(err => console.error("Table creation error", err.stack));


pool.query(`SELECT * FROM sensor_data`)
    .then(res => {
        console.log("Sensor Data:", res.rows);
    })
    .catch(err => console.error("Error fetching sensor data", err.stack));

pool.query(`SELECT * FROM pump_status`)
    .then(res => {
        console.log("Pump Status:", res.rows);
    })
    .catch(err => console.error("Error fetching pump status", err.stack));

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
    pool.query(`INSERT INTO sensor_data (temperature, moisture) VALUES ($1, $2)`, [temperature, moisture])
        .then(() => {
            res.redirect('/home'); 
        })
        .catch(err => {
            console.error("Error inserting sensor data", err.stack);
            res.status(500).send('Internal Server Error');
        });
});
app.get('/home', async (req, res) => {
    const rex = path.join(__dirname, '../frontend/home.ejs');
    try {
        const sensorResult = await pool.query(`SELECT temperature, moisture FROM sensor_data ORDER BY timestamp DESC LIMIT 1`);
        const latestData = sensorResult.rows[0] || { temperature: null, moisture: null };
        const pumpResult = await pool.query(`SELECT * FROM pump_status ORDER BY timestamp DESC LIMIT 1`);
        const latestPumpStatus = pumpResult.rows[0] || { status: null };
        console.log(`Latest Sensor Data - Temperature: ${latestData.temperature}, Moisture: ${latestData.moisture}`);
        console.log(`Latest Pump Status - Status: ${latestPumpStatus.status}`);
        res.render(rex, { temperature: latestData.temperature, moisture: latestData.moisture, status: latestPumpStatus.status });
    } catch (err) {
        console.error("Error fetching data for /home", err.stack);
        res.status(500).send('Internal Server Error'); 
    } 
});
app.post('/pump/on', (req, res) => {
    console.log('Pump turned on');
    pool.query(`INSERT INTO pump_status (status) VALUES (true)`) 
        .then(() => {
            const rex=path.join(__dirname, '../frontend/pumpon.ejs');
            res.render(rex);
        })
        .catch(err => {
            console.error("Error updating pump status", err.stack); 
            res.status(500).send('Internal Server Error');
        });

        
});
app.post('/pump/off', (req, res) => { 
    console.log('Pump turned off');
    pool.query(`INSERT INTO pump_status (status) VALUES (false)`)
        .then(() => {
            const rex=path.join(__dirname, '../frontend/pumpoff.ejs');
            res.render(rex);
        })
        .catch(err => {
            console.error("Error updating pump status", err.stack);
            res.status(500).send('Internal Server Error');
        });
        
}); 