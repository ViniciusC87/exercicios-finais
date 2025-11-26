exports.up = function(knex) {
  return knex.schema.createTable('emprestimos', function(table) {
    table.increments('id').primary(); 

    table.integer('usuario_id')
         .unsigned() 
         .notNullable()
         .references('id').inTable('usuarios') 
         .onDelete('CASCADE'); 

    table.integer('livro_id')
         .unsigned()
         .notNullable()
         .references('id').inTable('livros') 
         .onDelete('CASCADE'); 

    table.timestamp('data_emprestimo').defaultTo(knex.fn.now());

    table.timestamp('data_devolucao').nullable(); 
    
    table.timestamps(true, true);
  });
};

exports.down = function(knex) {
  return knex.schema.dropTable('emprestimos');
};