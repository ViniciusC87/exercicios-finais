// routes/apiRoutes.js
const express = require('express');
const router = express.Router();
const axios = require('axios');

const GOOGLE_BOOKS_API = 'https://www.googleapis.com/books/v1/volumes';

router.get('/buscar', async (req, res) => {
    const { termo } = req.query; 

    if (!termo) {
        return res.status(400).json({ error: 'O parâmetro "termo" é obrigatório para a busca na API externa.' });
    }

    try {
        const searchUrl = `${GOOGLE_BOOKS_API}?q=${encodeURIComponent(termo)}&maxResults=5`;

        const response = await axios.get(searchUrl);
        
        const livrosExternos = response.data.items.map(item => ({
            titulo: item.volumeInfo.title,
            autor: item.volumeInfo.authors ? item.volumeInfo.authors.join(', ') : 'Desconhecido',
            link: item.volumeInfo.infoLink
        }));

        res.json({
            termoBuscado: termo,
            resultados: livrosExternos
        });

    } catch (error) {
        console.error('Erro na requisição à API externa:', error.message);
        res.status(502).json({ error: 'Falha ao buscar dados na API de livros externa.' }); 
    }
});

module.exports = router;