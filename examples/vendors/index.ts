// Exemplo de vendors em TypeScript - equivalente ao examples/vendors/main.go
import express from 'express';
import { 
  Router, 
  Builder, 
  Engine, 
  InMemoryStore,
  attachEmulator,
  httpHandler,
  africasTalkingHandler,
  vodacomHandler,
  infobipHandler,
  jsonGenericHandler
} from '../../src';

const main = () => {
  // Rotas mínimas
  const router = new Router('/home');
  
  router.show('/home', (c) => {
    return new Builder('/home')
      .withTitle('Hello from Cardinal')
      .opt('Balance', '/balance')
      .exit('Goodbye')
      .prompt(c);
  });
  
  router.input('/home', (c) => {
    return new Builder('/home')
      .opt('Balance', '/balance')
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

  // Handlers para diferentes provedores:
  
  // Handler genérico (campos padrão: sessionId, phoneNumber, text)
  appExpress.post('/ussd', httpHandler(engine));

  // Africa's Talking (formulário)
  appExpress.post('/ussd/at', africasTalkingHandler(engine));

  // Vodacom (JSON)
  appExpress.post('/ussd/voda', vodacomHandler(engine));

  // Infobip (formulário; chaves maiúsculas por padrão)
  appExpress.post('/ussd/infobip', infobipHandler(engine));

  // JSON genérico (chaves personalizadas)
  appExpress.post('/ussd/json', jsonGenericHandler(engine, {
    inSessionId: 'sid',
    inMsisdn: 'from', 
    inText: 'input',
    outTextKey: 'message',
    outContinueKey: 'end',
    outWrapper: { type: 'Response' }
  }));

  // Emulador (bom para testes locais)
  attachEmulator(appExpress, engine);

  const PORT = process.env.PORT || 8080;
  appExpress.listen(PORT, () => {
    console.log(`Exemplo de adaptadores de provedores rodando na porta ${PORT}`);
    console.log(`  - Emulador:        GET /emu`);
    console.log(`  - Genérico padrão: POST /ussd (form: sessionId, msisdn, text)`);
    console.log(`  - Africa's Talking:POST /ussd/at (form: sessionId, msisdn, text)`);
    console.log(`  - Vodacom JSON:    POST /ussd/voda (json: sessionId, msisdn, userInput)`);
    console.log(`  - Infobip form:    POST /ussd/infobip (form: SESSION_ID, msisdn, INPUT)`);
    console.log(`  - JSON genérico:   POST /ussd/json (json: sid, from, input)`);
  });
};

main();