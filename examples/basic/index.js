"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Exemplo básico em TypeScript - equivalente ao examples/basic/main.go
const express_1 = __importDefault(require("express"));
const src_1 = require("../src");
const main = () => {
    const router = new src_1.Router('/home');
    // Rotas regulares
    router.show('/home', (c) => {
        return new src_1.Builder('/home')
            .withTitle('Welcome')
            .opt('Check Balance', '/balance')
            .opt('Buy Airtime', '/amount')
            .exit('Goodbye')
            .prompt(c);
    });
    router.input('/home', (c) => {
        return new src_1.Builder('/home')
            .opt('Check Balance', '/balance')
            .opt('Buy Airtime', '/amount')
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
    // Handler para USSD genérico
    appExpress.post('/ussd', (0, src_1.httpHandler)(engine));
    // Anexar emulador para testes
    (0, src_1.attachEmulator)(appExpress, engine);
    const PORT = process.env.PORT || 8080;
    appExpress.listen(PORT, () => {
        console.log(`Cardinal TypeScript exemplo básico rodando na porta ${PORT}`);
        console.log(`  - Emulador: GET /emu`);
        console.log(`  - USSD: POST /ussd`);
    });
};
main().catch(console.error);
