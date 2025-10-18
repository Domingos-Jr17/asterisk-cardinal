"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Exemplo de vendors em TypeScript - equivalente ao examples/vendors/main.go
const express_1 = __importDefault(require("express"));
const src_1 = require("../src");
const main = () => {
    // Rotas mínimas
    const router = new src_1.Router('/home');
    router.show('/home', (c) => {
        return new src_1.Builder('/home')
            .withTitle('Hello from Cardinal')
            .opt('Balance', '/balance')
            .exit('Goodbye')
            .prompt(c);
    });
    router.input('/home', (c) => {
        return new src_1.Builder('/home')
            .opt('Balance', '/balance')
            .exit('Goodbye')
            .handle(c);
    });
    router.show('/balance', (c) => {
        return new src_1.Builder('/balance')
            .withTitle('Balance: 123.45 MZN')
            .back('/home')
            .prompt(c);
    });
    router.input('/balance', (c) => {
        return new src_1.Builder('/balance')
            .back('/home')
            .handle(c);
    });
    // Engine + store
    const app = router.mount();
    const store = new src_1.InMemoryStore();
    const engine = new src_1.Engine(app, { store, sessionTTL: 60 }); // 60 seconds
    // Configurar servidor Express
    const appExpress = (0, express_1.default)();
    appExpress.use(express_1.default.json());
    appExpress.use(express_1.default.urlencoded({ extended: true }));
    // Handlers para diferentes provedores:
    // Handler genérico (campos padrão: sessionId, phoneNumber, text)
    appExpress.post('/ussd', (0, src_1.httpHandler)(engine));
    // Africa's Talking (formulário)
    appExpress.post('/ussd/at', (0, src_1.africasTalkingHandler)(engine));
    // Vodacom (JSON)
    appExpress.post('/ussd/voda', (0, src_1.vodacomHandler)(engine));
    // Infobip (formulário; chaves maiúsculas por padrão)
    appExpress.post('/ussd/infobip', (0, src_1.infobipHandler)(engine));
    // JSON genérico (chaves personalizadas)
    appExpress.post('/ussd/json', (0, src_1.jsonGenericHandler)(engine, {
        inSessionId: 'sid',
        inMsisdn: 'from',
        inText: 'input',
        outTextKey: 'message',
        outContinueKey: 'end',
        outWrapper: { type: 'Response' }
    }));
    // Emulador (bom para testes locais)
    (0, src_1.attachEmulator)(appExpress, engine);
    const PORT = process.env.PORT || 8080;
    appExpress.listen(PORT, () => {
        console.log(`Exemplo de adaptadores de provedores rodando na porta ${PORT}`);
        console.log(`  - Emulador:        GET /emu`);
        console.log(`  - Genérico padrão: POST /ussd (form: sessionId, phoneNumber, text)`);
        console.log(`  - Africa's Talking:POST /ussd/at (form: sessionId, phoneNumber, text)`);
        console.log(`  - Vodacom JSON:    POST /ussd/voda (json: sessionId, msisdn, userInput)`);
        console.log(`  - Infobip form:    POST /ussd/infobip (form: SESSION_ID, MSISDN, INPUT)`);
        console.log(`  - JSON genérico:   POST /ussd/json (json: sid, from, input)`);
    });
};
main().catch(console.error);
