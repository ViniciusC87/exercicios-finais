// routes/integracaoRoutes.js
const express = require('express');
const router = express.Router();
const axios = require('axios');
const knex = require('../db/knexInstance');
const authMiddleware = require('../middleware/authMiddleware'); 

router.get('/endereco/:cep', async (req, res) => {
    const { cep } = req.params;
    const cepLimpo = cep.replace(/\D/g, ''); 

    if (cepLimpo.length !== 8) {
        return res.status(400).json({ error: 'CEP inválido. Deve conter 8 dígitos.' });
    }

    try {
        const response = await axios.get(`https://viacep.com.br/ws/${cepLimpo}/json/`);
        const data = response.data;

        if (data.erro) {
            return res.status(404).json({ error: 'CEP não encontrado.' });
        }
        
        res.json({
            cep: data.cep,
            logradouro: data.logradouro,
            bairro: data.bairro,
            cidade: data.localidade,
            estado: data.uf
        });
    } catch (error) {
        console.error('Erro na requisição ViaCEP:', error.message);
        res.status(500).json({ error: 'Falha ao buscar endereço na API ViaCEP.' });
    }
});

router.post('/livros/isbn/:isbn', authMiddleware, async (req, res) => {
    const { isbn } = req.params;

    try {
        const response = await axios.get(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}`);
        
        const item = response.data.items && response.data.items[0];

        if (!item) {
            return res.status(404).json({ error: 'Livro não encontrado para este ISBN.' });
        }

        const titulo = item.volumeInfo.title;
        const autor = item.volumeInfo.authors ? item.volumeInfo.authors[0] : 'Desconhecido'; 

        if (!titulo) {
            return res.status(400).json({ error: 'Dados insuficientes na API externa para cadastro.' });
        }

        const [id] = await knex('livros').insert({ titulo, autor });
        
        res.status(201).json({ 
            message: 'Livro cadastrado com sucesso via ISBN!', 
            livroId: id,
            titulo: titulo,
            autor: autor
        });

    } catch (error) {
        console.error('Erro ao buscar e cadastrar livro por ISBN:', error.message);
        res.status(500).json({ error: 'Erro interno ao processar o ISBN.' });
    }
});

router.get('/dashboard/financeiro', authMiddleware, async (req, res) => {
    const AWESOME_API_BASE = 'https://economia.awesomeapi.com.br/json/last/';

    try {
        const promises = [
            axios.get(`${AWESOME_API_BASE}USD-BRL`),
            axios.get(`${AWESOME_API_BASE}EUR-BRL`),
            axios.get(`${AWESOME_API_BASE}BTC-BRL`)
        ];
        
        const [usdResponse, eurResponse, btcResponse] = await Promise.all(promises);

        const usdData = usdResponse.data['USDBRL'];
        const eurData = eurResponse.data['EURBRL'];
        const btcData = btcResponse.data['BTCBRL'];

        res.json({
            status: 'success',
            cotacoes: {
                dolar: {
                    nome: usdData.name,
                    valor: parseFloat(usdData.bid)
                },
                euro: {
                    nome: eurData.name,
                    valor: parseFloat(eurData.bid)
                },
                bitcoin: {
                    nome: btcData.name,
                    valor: parseFloat(btcData.bid)
                }
            }
        });
    } catch (error) {
        console.error('Erro no Promise.all (Financeiro):', error.message);
        res.status(500).json({ error: 'Falha ao buscar cotações financeiras.' });
    }
});

router.get('/dashboard/completo', authMiddleware, async (req, res) => {
    const usuario_id = req.usuario.id;
    
    const promises = [
        knex('emprestimos')
            .where({ usuario_id: usuario_id, data_devolucao: null })
            .count({ total: 'id' })
            .first(), 
            
        axios.get('https://economia.awesomeapi.com.br/json/last/USD-BRL'),
        
        axios.get('https://www.boredapi.com/api/activity')
    ];

    try {
        const [
            livrosEmprestadosResult, 
            dolarResponse, 
            fatosResponse
        ] = await Promise.all(promises);

        const totalEmprestados = parseInt(livrosEmprestadosResult.total);
        const cotacaoDolar = parseFloat(dolarResponse.data['USDBRL'].bid);
        const fatoAleatorio = fatosResponse.data.activity;

        res.json({
            status: 'success',
            dadosUsuario: {
                total_livros_emprestados: totalEmprestados,
            },
            dadosExternos: {
                cotacao_dolar: cotacaoDolar,
                fato_aleatorio: fatoAleatorio
            }
        });
    } catch (error) {
        console.error('Erro no Promise.all (Completo):', error.message);
        res.status(500).json({ error: 'Falha ao carregar dados do dashboard.' });
    }
});

router.get('/estatisticas', async (req, res) => {
    
    const promises = [
        knex('usuarios').count({ total: 'id' }).first(), 
        knex('livros').count({ total: 'id' }).first(), 
        knex('emprestimos').count({ total: 'id' }).first()
    ];

    try {
        const [
            usuariosResult, 
            livrosResult, 
            emprestimosResult
        ] = await Promise.all(promises);

        const total_usuarios = parseInt(usuariosResult.total);
        const total_livros = parseInt(livrosResult.total);
        const total_emprestimos = parseInt(emprestimosResult.total);

        res.json({ 
            total_usuarios, 
            total_livros, 
            total_emprestimos 
        });
        
    } catch (error) {
        console.error('Erro no Promise.all (Estatísticas):', error.message);
        res.status(500).json({ error: 'Falha ao buscar estatísticas do banco de dados.' });
    }
});

module.exports = router;