// Exemplo básico em TypeScript - equivalente ao examples/basic/main.go
import express from 'express';
import { 
  Router, 
  Builder, 
  Engine, 
  InMemoryStore,
  CON,
  END,
  attachEmulator,
  httpHandler
} from '../../src';

const main = () => {
  const router = new Router('/home');

  // Rotas regulares
  router.show('/home', (c) => {
    return new Builder('/home')
      .withTitle('Welcome')
      .opt('Check Balance', '/balance')
      .opt('Buy Airtime', '/amount')
      .exit('Goodbye')
      .prompt(c);
  });
  
  router.input('/home', (c) => {
    return new Builder('/home')
      .opt('Check Balance', '/balance')
      .opt('Buy Airtime', '/amount')
      .exit('Goodbye')
      .handle(c);
  });

  router.show('/balance', (c) => {
    return new Builder('/balance')
      .withTitle('Balance: 123.45 MZN')
      .back('/home')
      .prompt(c);
  });

  router.input('/balance', (c) => {
    return new Builder('/balance')
      .back('/home')
      .handle(c);
  });

  // Engine + store
  const app = router.mount();
  const store = new InMemoryStore();
  const engine = new Engine(app, { store, sessionTTL: 60 }); // 60 seconds

  // Configurar servidor Express
  const appExpress = express();
  appExpress.use(express.json());
  appExpress.use(express.urlencoded({ extended: true }));

  // Handler para USSD genérico
  appExpress.post('/ussd', httpHandler(engine));

  // Anexar emulador para testes
  attachEmulator(appExpress, engine);

  const PORT = process.env.PORT || 8080;
  appExpress.listen(PORT, () => {
    console.log(`Cardinal TypeScript exemplo básico rodando na porta ${PORT}`);
    console.log(`  - Emulador: GET /emu`);
    console.log(`  - USSD: POST /ussd`);
  });
};

main();