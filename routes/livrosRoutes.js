// routes/livrosRoutes.js
const express = require('express');
const router = express.Router();
const knex = require('../db/knexInstance');
const authMiddleware = require('../middleware/authMiddleware');

router.post('/', authMiddleware, async (req, res) => {
    const { titulo, autor } = req.body;
    if (!titulo || !autor) return res.status(400).json({ error: 'Título e autor são obrigatórios.' });
    try {
        const [id] = await knex('livros').insert({ titulo, autor });
        res.status(201).json({ message: 'Livro cadastrado com sucesso!', livroId: id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao cadastrar livro.' });
    }
});

router.get('/', async (req, res) => {
    try {
        const livros = await knex('livros').select('*'); 
        res.json(livros);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao listar livros.' });
    }
});

router.get('/buscar', async (req, res) => {
    const { termo } = req.query; 
    if (!termo) return res.status(400).json({ error: 'O parâmetro "termo" é obrigatório para a busca.' });
    try {
        const termoBusca = `%${termo}%`;
        const livros = await knex('livros')
            .where('titulo', 'like', termoBusca)
            .select('*');
        res.json(livros);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao realizar a busca.' });
    }
});

router.put('/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    const { titulo, autor } = req.body;
    if (!titulo && !autor) return res.status(400).json({ error: 'Ao menos o título ou o autor devem ser fornecidos para atualização.' });
    try {
        const updates = {};
        if (titulo) updates.titulo = titulo;
        if (autor) updates.autor = autor;
        const count = await knex('livros').where({ id }).update(updates); 
        if (count === 0) return res.status(404).json({ error: 'Livro não encontrado para atualização.' });
        res.json({ message: 'Livro atualizado com sucesso.' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao atualizar livro.' });
    }
});

router.delete('/:id', authMiddleware, async (req, res) => {
    const { id } = req.params;
    try {
        const count = await knex('livros').where({ id }).del(); 
        if (count === 0) return res.status(404).json({ error: 'Livro não encontrado para deleção.' });
        res.status(204).send(); 
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao deletar livro.' });
    }
});

router.get('/:id/historico', async (req, res) => {
    const { id } = req.params;

    try {
        const livroExiste = await knex('livros').where({ id }).first();
        if (!livroExiste) return res.status(404).json({ error: 'Livro não encontrado.' });

        const historico = await knex('emprestimos')
            .join('livros', 'emprestimos.livro_id', '=', 'livros.id')
            .join('usuarios', 'emprestimos.usuario_id', '=', 'usuarios.id')
            .where('emprestimos.livro_id', id)
            .select(
                'usuarios.email',
                'emprestimos.data_emprestimo',
                'emprestimos.data_devolucao'
            )
            .orderBy('emprestimos.data_emprestimo', 'desc');

        res.json({
            livro: { titulo: livroExiste.titulo, autor: livroExiste.autor },
            historicoEmprestimos: historico
        });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao buscar histórico do livro.' });
    }
});

module.exports = router;