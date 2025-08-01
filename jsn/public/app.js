document.addEventListener('DOMContentLoaded', () => {
    const tableBody = document.querySelector('#productsTable tbody');
    const reloadBtn = document.getElementById('reloadBtn');
    const statusMessage = document.getElementById('statusMessage');

    // Función para formatear fechas en español
    const formatDate = (dateString) => {
        const options = {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        };
        return new Date(dateString).toLocaleDateString('es-ES', options);
    };

    // Función para formatear precios con dos decimales
    const formatPrice = (price) => {
        if (price === null || price === undefined) return '0.00';
        if (typeof price === 'number') return price.toFixed(2);
        const numericValue = parseFloat(price);
        return isNaN(numericValue) ? '0.00' : numericValue.toFixed(2);
    };

    // Mostrar mensaje de error y limpiar tabla
    const showError = (message) => {
        statusMessage.innerHTML = `
            <div class="error-message">
                ${message}
            </div>
        `;
        tableBody.innerHTML = `
            <tr>
                <td colspan="5">Error al cargar datos</td>
            </tr>
        `;
    };

    // Cargar datos desde la API
    const loadData = async () => {
        try {
            statusMessage.innerHTML = `<div class="loading-message">Cargando...</div>`;

            const response = await fetch('/api/products');

            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            const result = await response.json();

            if (!result.success) {
                throw new Error(result.message || 'Error en los datos recibidos');
            }

            if (!result.data || result.data.length === 0) {
                tableBody.innerHTML = `
                    <tr>
                        <td colspan="5">No hay productos disponibles</td>
                    </tr>
                `;
                statusMessage.innerHTML = `<div class="info-message">No hay productos</div>`;
                return;
            }

            // Renderizar productos en la tabla
            tableBody.innerHTML = result.data.map(product => `
                <tr>
                    <td>${product.id}</td>
                    <td>${product.name || 'N/A'}</td>
                    <td>${formatPrice(product.price)}</td>
                    <td>${product.stock ?? 'N/A'}</td>
                    <td>${product.created_at ? formatDate(product.created_at) : 'N/A'}</td>
                </tr>
            `).join('');

            statusMessage.innerHTML = `
                <div class="success-message">
                    Datos cargados correctamente (${new Date().toLocaleTimeString()})
                </div>
            `;

        } catch (error) {
            console.error('Error al cargar datos:', error);
            showError(`Error: ${error.message}`);
        }
    };

    reloadBtn.addEventListener('click', loadData);
    loadData(); // Cargar automáticamente al inicio
});

import express from 'express';
import { createPool } from 'mysql2/promise';
import dotenv from 'dotenv';
import cors from 'cors';
import path, { join } from 'path';
import { fileURLToPath } from 'url';
import { console } from 'inspector';

//configuracion de rutas ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename)

//configuracion de entorno
dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;

//configuracion de mysql
const pool = createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT || 3306,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

//Middlewares
app.use(cors({
    origin: 'hattp://localhost:8000',
    methods: ['GET']
}));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));


app.get('/api/products', async (requ, res) => {
    let connection;
    try {
        connection = await pool.getConnection();
        const [rows] = await connection.query('SELECT * FROM products');

        if (!rows || rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "no se encontraron productos"
            });
        }
        res.json({
            success: true,
            data: rows
        });
    } catch (error) {
        console.error('Error en /api/products:', error);
        res.status(500).json({
            success: false,
            error: 'Error al obtener productos',
            details: process.env.NODE_ENV === 'development' ? error.message : undefined
        });
    }finally {
    if (connection) connection.release();
    }
});


//ruta principal
app.get('/', (req, res) => {
    res.sendFile(path-join(__dirname, 'public', 'index.html'));
});

// manejo de errores global 
app.use((error, req, res, next) => {
    console.error('Error global:', err);
    res.status(500).json({
        success: false,
        error: 'Error interno del servidor'
    });
});

//iniciar servidor
const server = app.listen(PORT, () =>{
    console.log(`servidor corriendo en http://localhost:${PORT}`);
});


//manejo de cieero adecuado
process.on('SIGTERM', () => {
    server.close(() => {
        pool.end();
        console.log('servidor cerrado');
        process.exit(0);
    });
});