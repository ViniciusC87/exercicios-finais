// routes/emprestimosRoutes.js
const express = require('express');
const router = express.Router();
const knex = require('../db/knexInstance');
const authMiddleware = require('../middleware/authMiddleware'); 

router.post('/', authMiddleware, async (req, res) => {
    const usuario_id = req.usuario.id;
    const { livro_id } = req.body; 

    if (!livro_id) {
        return res.status(400).json({ error: 'O livro_id é obrigatório.' });
    }

    try {
        const livroExiste = await knex('livros').where({ id: livro_id }).first();
        if (!livroExiste) {
            return res.status(404).json({ error: 'Livro não encontrado.' });
        }

        const emprestimoAtivo = await knex('emprestimos')
            .where({ livro_id: livro_id, data_devolucao: null })
            .first();

        if (emprestimoAtivo) {
            return res.status(409).json({ error: 'O livro já está emprestado no momento.' });
        }

        const [id] = await knex('emprestimos').insert({
            usuario_id, 
            livro_id 
        });

        res.status(201).json({ 
            message: 'Empréstimo registrado com sucesso!', 
            emprestimoId: id 
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao registrar empréstimo.' });
    }
});

router.put('/:livro_id/devolver', authMiddleware, async (req, res) => {
    const { livro_id } = req.params;
    const usuario_id = req.usuario.id;

    try {
        const count = await knex('emprestimos')
            .where({ 
                livro_id: livro_id, 
                usuario_id: usuario_id, 
                data_devolucao: null 
            })
            .update({ 
                data_devolucao: knex.fn.now()
            });
            
        if (count === 0) {
            return res.status(404).json({ 
                error: 'Empréstimo ativo não encontrado para este livro e usuário.' 
            });
        }

        res.json({ message: 'Devolução registrada com sucesso. Livro disponível.' });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao registrar devolução.' });
    }
});

router.get('/meus', authMiddleware, async (req, res) => {
    const usuario_id = req.usuario.id;

    try {
        const historico = await knex('emprestimos')
            .join('livros', 'emprestimos.livro_id', '=', 'livros.id')
            .where('emprestimos.usuario_id', usuario_id) 
            .select(
                'emprestimos.id as emprestimo_id', 
                'livros.titulo',
                'livros.autor',
                'emprestimos.data_emprestimo',
                'emprestimos.data_devolucao'
            )
            .orderBy('emprestimos.data_emprestimo', 'desc');

        res.json(historico);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao buscar histórico de empréstimos.' });
    }
});

module.exports = router;