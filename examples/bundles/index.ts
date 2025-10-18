// Exemplo de bundles em TypeScript - equivalente ao examples/bundles/main.go
import express from 'express';
import { 
  Router, 
  Builder, 
  Engine, 
  InMemoryStore,
  Paginator,
  CON,
  attachEmulator,
  httpHandler
} from '../../src';

// Função auxiliar para converter string para número
const mustAtoi = (s: string, def: number): number => {
  const n = parseInt(s, 10);
  return isNaN(n) ? def : n;
};

const main = () => {
  // --- Catálogo de exemplo (12 pacotes)
  const bundles = [
    "Daily 100MB / 10 MZN",
    "Daily 500MB / 20 MZN", 
    "Daily 1GB / 30 MZN",
    "Weekly 1GB / 50 MZN",
    "Weekly 2GB / 90 MZN",
    "Weekly 5GB / 200 MZN",
    "Monthly 1GB / 100 MZN",
    "Monthly 5GB / 400 MZN",
    "Monthly 10GB / 700 MZN",
    "Night 1GB / 15 MZN",
    "Night 3GB / 40 MZN",
    "Night 10GB / 100 MZN",
  ];

  // --- Roteador
  const router = new Router('/home');

  // Home: ponto de entrada → leva à lista de pacotes paginada
  router.show('/home', (c) => {
    return new Builder('/home')
      .withTitle('Bem-vindo')
      .opt('Pacotes de Dados', '/bundles/1')
      .exit('Até logo')
      .prompt(c);
  });
  
  router.input('/home', (c) => {
    return new Builder('/home')
      .opt('Pacotes de Dados', '/bundles/1')
      .exit('Até logo')
      .handle(c);
  });

  // --- Paginator: 5 itens por página, rótulos personalizados, voltar para /home
  const p = new Paginator({
    basePath: '/bundles',
    items: bundles,
    size: 5,
    title: 'Pacotes de Dados',
    prevLabel: 'Anterior',
    nextLabel: 'Seguinte',
    backTo: '/home'
  });

  // Lista paginada: /bundles/:page
  router.show('/bundles/:page', (c) => {
    const page = mustAtoi(c.param('page'), 1);
    return p.render(page).prompt(c);
  });
  
  router.input('/bundles/:page', (c) => {
    const page = mustAtoi(c.param('page'), 1);
    return p.render(page).handle(c);
  });

  // Confirmação de item: /bundles/item/:idx (idx é o índice absoluto no catálogo)
  router.show('/bundles/item/:idx', (c) => {
    const idx = mustAtoi(c.param('idx'), -1);
    if (idx < 0 || idx >= bundles.length) {
      return CON("Item inválido.\n0) Voltar");
    }
    const chosen = bundles[idx];
    return new Builder('/bundles/item/:idx')
      .withTitle(`Confirmar\n${chosen}?`)
      .end('Sim', 'Compra concluída.')
      .back('/bundles/1')
      .prompt(c);
  });
  
  router.input('/bundles/item/:idx', (c) => {
    return new Builder('/bundles/item/:idx')
      .end('Sim', 'Compra concluída.')
      .back('/bundles/1')
      .handle(c);
  });

  // --- Engine, Store, Transport + Emulator
  const app = router.mount();
  const store = new InMemoryStore();
  const engine = new Engine(app, { store, sessionTTL: 60 }); // 60 seconds

  const appExpress = express();
  appExpress.use(express.json());
  appExpress.use(express.urlencoded({ extended: true }));

  // Handlers
  appExpress.post('/ussd', httpHandler(engine));
  attachEmulator(appExpress, engine); // /emu and /emu/send

  const PORT = process.env.PORT || 8080;
  appExpress.listen(PORT, () => {
    console.log(`Exemplo de bundles rodando na porta ${PORT} — USSD: /ussd  | Emulator: /emu`);
  });
};

main();