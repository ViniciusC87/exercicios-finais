// server.js
require('dotenv').config(); 
const express = require('express');
const helmet = require('helmet'); 
const cors = require('cors'); 
const knex = require('./db/knexInstance'); 

const usuariosRoutes = require('./routes/usuariosRoutes');
const livrosRoutes = require('./routes/livrosRoutes');
const emprestimosRoutes = require('./routes/emprestimosRoutes');
const apiRoutes = require('./routes/apiRoutes'); 
const integracaoRoutes = require('./routes/integracaoRoutes'); 

const app = express();
const PORT = process.env.PORT || 3000; 

app.use(helmet()); 
app.use(cors()); 

app.use(express.json()); 

app.use('/usuarios', usuariosRoutes); 
app.use('/livros', livrosRoutes); 
app.use('/emprestimos', emprestimosRoutes); 
app.use('/api', apiRoutes);
app.use('/integracao', integracaoRoutes); 

app.get('/', (req, res) => {
    res.send('API de Biblioteca Rodando! Status: OK');
});

app.listen(PORT, () => {
    console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
});
