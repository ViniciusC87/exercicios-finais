// routes/usuariosRoutes.js
const express = require('express');
const router = express.Router();
const knex = require('../db/knexInstance');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

const SALT_ROUNDS = 10;

router.post('/cadastro', async (req, res) => {
    const { email, senha } = req.body;
    
    if (!email || !senha) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
    }

    try {
        const hashedPassword = await bcrypt.hash(senha, SALT_ROUNDS);
        
        const [id] = await knex('usuarios').insert({ email, senha: hashedPassword });
        
        res.status(201).json({ 
            message: 'Usuário cadastrado com sucesso!', 
            userId: id 
        });
    } catch (error) {
        if (error.message.includes('unique')) { 
            return res.status(409).json({ error: 'Email já cadastrado.' });
        }
        console.error(error);
        res.status(500).json({ error: 'Erro interno ao cadastrar usuário.' });
    }
});

router.post('/login', async (req, res) => {
    const { email, senha } = req.body;

    if (!email || !senha) {
        return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
    }

    try {
        const usuario = await knex('usuarios').where({ email }).first();

        if (!usuario) {
            return res.status(401).json({ error: 'Credenciais inválidas (Email ou Senha incorretos).' });
        }

        const isMatch = await bcrypt.compare(senha, usuario.senha); 

        if (!isMatch) {
            return res.status(401).json({ error: 'Credenciais inválidas (Email ou Senha incorretos).' });
        }

        const token = jwt.sign(
            { 
                id: usuario.id, 
                email: usuario.email 
            },
            process.env.JWT_SECRET,
            { 
                expiresIn: '1h'
            } 
        );

        res.json({ 
            message: 'Login realizado com sucesso.', 
            token 
        });
        
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Erro no servidor durante o login.' });
    }
});

module.exports = router;