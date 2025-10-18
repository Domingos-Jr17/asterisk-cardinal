"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Exemplo de bundles em TypeScript - equivalente ao examples/bundles/main.go
const express_1 = __importDefault(require("express"));
const src_1 = require("../src");
// Função auxiliar para converter string para número
const mustAtoi = (s, def) => {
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
    const router = new src_1.Router('/home');
    // Home: ponto de entrada → leva à lista de pacotes paginada
    router.show('/home', (c) => {
        return new src_1.Builder('/home')
            .withTitle('Bem-vindo')
            .opt('Pacotes de Dados', '/bundles/1')
            .exit('Até logo')
            .prompt(c);
    });
    router.input('/home', (c) => {
        return new src_1.Builder('/home')
            .opt('Pacotes de Dados', '/bundles/1')
            .exit('Até logo')
            .handle(c);
    });
    // --- Paginator: 5 itens por página, rótulos personalizados, voltar para /home
    const p = new src_1.Paginator({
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
            return { continue: true, message: "Item inválido.\n0) Voltar" };
        }
        const chosen = bundles[idx];
        return new src_1.Builder('/bundles/item/:idx')
            .withTitle(`Confirmar\n${chosen}?`)
            .end('Sim', 'Compra concluída.')
            .back('/bundles/1')
            .prompt(c);
    });
    router.input('/bundles/item/:idx', (c) => {
        return new src_1.Builder('/bundles/item/:idx')
            .end('Sim', 'Compra concluída.')
            .back('/bundles/1')
            .handle(c);
    });
    // --- Engine, Store, Transport + Emulator
    const app = router.mount();
    const store = new src_1.InMemoryStore();
    const engine = new src_1.Engine(app, { store, sessionTTL: 60 }); // 60 seconds
    const appExpress = (0, express_1.default)();
    appExpress.use(express_1.default.json());
    appExpress.use(express_1.default.urlencoded({ extended: true }));
    // Handlers
    appExpress.post('/ussd', (0, src_1.httpHandler)(engine));
    (0, src_1.attachEmulator)(appExpress, engine); // /emu and /emu/send
    const PORT = process.env.PORT || 8080;
    appExpress.listen(PORT, () => {
        console.log(`Exemplo de bundles rodando na porta ${PORT} — USSD: /ussd  | Emulator: /emu`);
    });
};
main().catch(console.error);
