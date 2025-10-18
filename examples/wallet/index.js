"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// Exemplo de wallet em TypeScript - equivalente ao examples/wallet/main.go
const express_1 = __importDefault(require("express"));
const src_1 = require("../src");
class WalletSvc {
    constructor(accts, start) {
        this.accts = [...accts];
        this.bal = new Map();
        this.logs = [];
        for (let i = 0; i < accts.length; i++) {
            this.bal.set(accts[i], start[i]);
        }
    }
    accounts() {
        return [...this.accts];
    }
    balance(acc) {
        return this.bal.get(acc) || 0;
    }
    // has reports whether msisdn belongs to this wallet.
    has(msisdn) {
        return this.bal.has(msisdn);
    }
    transfer(from, to, amount, ref) {
        if (from === to) {
            return new Error('same account');
        }
        if (!this.bal.has(from)) {
            return new Error('unknown source');
        }
        if (!this.bal.has(to)) {
            return new Error('unknown destination');
        }
        if (amount <= 0) {
            return new Error('invalid amount');
        }
        const currentBalance = this.bal.get(from) || 0;
        if (currentBalance < amount) {
            return new Error('insufficient funds');
        }
        // apply
        this.bal.set(from, currentBalance - amount);
        const toBalance = this.bal.get(to) || 0;
        this.bal.set(to, toBalance + amount);
        const now = new Date();
        this.logs.push({ time: now, from, to, amount, type: 'DEBIT', ref }, { time: now, from, to, amount, type: 'CREDIT', ref });
        return null; // No error
    }
    // LastEntries merges newest-first across all logs, capped to n
    lastEntries(n) {
        const cp = [...this.logs];
        cp.sort((a, b) => b.time.getTime() - a.time.getTime());
        if (cp.length > n) {
            return cp.slice(0, n);
        }
        return cp;
    }
}
// ---------------- helpers ----------------
const digits = (s) => {
    if (s === '') {
        return false;
    }
    for (const char of s) {
        if (char < '0' || char > '9') {
            return false;
        }
    }
    return true;
};
// parse "100" major to 10000 minor (two decimals)
const parseMajorToMinor = (s) => {
    // only integers in demo; adapt to decimals if needed
    let n = 0;
    for (const char of s) {
        n = n * 10 + (char.charCodeAt(0) - '0'.charCodeAt(0));
    }
    return n * 100;
};
const fmtAmount = (minor) => {
    return `${Math.floor(minor / 100)}.${minor % 100 < 10 ? '0' : ''}${minor % 100} MZN`;
};
const fmtMinor = (minor) => {
    return `${Math.floor(minor / 100)}.${minor % 100 < 10 ? '0' : ''}${minor % 100}`;
};
const mustString = async (c, k) => {
    const result = await c.get(k);
    if (typeof result === 'string') {
        return result;
    }
    return '';
};
const mustInt64 = async (c, k) => {
    const result = await c.get(k);
    if (typeof result === 'number') {
        return result;
    }
    if (typeof result === 'string') {
        const parsed = parseInt(result, 10);
        return isNaN(parsed) ? 0 : parsed;
    }
    return 0;
};
const main = () => {
    // ----- Dados/serviço de exemplo
    const svc = new WalletSvc(["+258840000001", "+258840000002", "+258840000003"], [50000, 75000, 25000] // unidades menores (centavos): 500.00, 750.00, 250.00
    );
    // ----- Roteador e middlewares
    const router = new src_1.Router('/home');
    // Exemplo: adicione seus próprios middlewares (Recover/Logging/RateLimit/etc.) se desejar
    // router.use(middleware.Recover(), middleware.Logging());
    // ----- Home
    router.show('/home', (c) => {
        return new src_1.Builder('/home')
            .withTitle('Mobile Wallet')
            .opt('My Wallet', '/wallet')
            .opt('Mini-statement', '/wallet/history')
            .exit('Goodbye.')
            .prompt(c);
    });
    router.input('/home', (c) => {
        return new src_1.Builder('/home')
            .opt('My Wallet', '/wallet')
            .opt('Mini-statement', '/wallet/history')
            .exit('Goodbye.')
            .handle(c);
    });
    // ----- Seção de carteira
    router.show('/wallet', (c) => {
        return new src_1.Builder('/wallet')
            .withTitle('Wallet')
            .opt('Balances', '/wallet/balances')
            .opt('Transfer', '/wallet/transfer/start') // início inteligente usa MSISDN do chamador
            .back('/home')
            .prompt(c);
    });
    router.input('/wallet', (c) => {
        return new src_1.Builder('/wallet')
            .opt('Balances', '/wallet/balances')
            .opt('Transfer', '/wallet/transfer/start')
            .back('/home')
            .handle(c);
    });
    // ----- Saldos (mostra 3 MSISDNs; marca chamador como (you))
    router.show('/wallet/balances', async (c) => {
        const lines = ['Balances'];
        for (const acc of svc.accounts()) {
            let tag = '';
            if (acc === c.req.msisdn.trim()) {
                tag = ' (you)';
            }
            lines.push(`${acc}: ${fmtAmount(svc.balance(acc))}${tag}`);
        }
        return (0, src_1.CON)(lines.join('\n') + '\n0) Back');
    });
    router.input('/wallet/balances', (c) => {
        // qualquer entrada -> voltar
        return new src_1.Builder('/wallet/balances').back('/wallet').handle(c);
    });
    // ----- Fluxo de transferência: início inteligente -> destinatário -> valor -> confirmar
    // Início inteligente: se o MSISDN do chamador for uma das contas, use como origem; caso contrário, volte.
    router.show('/wallet/transfer/start', async (c) => {
        const caller = c.req.msisdn.trim();
        if (svc.has(caller)) {
            await c.set('_xfer_src', caller);
            c.redirect('/wallet/transfer/dest/' + caller);
            return (0, src_1.CON)(''); // engine fará SHOW em seguida
        }
        c.redirect('/wallet/transfer/source');
        return (0, src_1.CON)('');
    });
    router.input('/wallet/transfer/start', async (c) => {
        const caller = c.req.msisdn.trim();
        if (svc.has(caller)) {
            await c.set('_xfer_src', caller);
            c.redirect('/wallet/transfer/dest/' + caller);
            return (0, src_1.CON)('');
        }
        c.redirect('/wallet/transfer/source');
        return (0, src_1.CON)('');
    });
    // Seleção manual de origem (usado apenas se o MSISDN do chamador não for uma conta própria)
    router.show('/wallet/transfer/source', (c) => {
        const b = new src_1.Builder('/wallet/transfer/source').withTitle('Choose source');
        for (const acc of svc.accounts()) {
            b.opt(acc, '/wallet/transfer/dest/' + acc);
        }
        b.back('/wallet');
        return b.prompt(c);
    });
    router.input('/wallet/transfer/source', (c) => {
        const b = new src_1.Builder('/wallet/transfer/source');
        for (const acc of svc.accounts()) {
            b.opt(acc, '/wallet/transfer/dest/' + acc);
        }
        b.back('/wallet');
        return b.handle(c);
    });
    // Escolher destinatário (excluir origem)
    router.show('/wallet/transfer/dest/:src', (c) => {
        const src = c.param('src');
        const b = new src_1.Builder('/wallet/transfer/dest/:src').withTitle('Destination');
        for (const acc of svc.accounts()) {
            if (acc === src) {
                continue;
            }
            b.opt(acc, '/wallet/transfer/amount/' + src + '/' + acc);
        }
        b.back('/wallet/transfer/source');
        return b.prompt(c);
    });
    router.input('/wallet/transfer/dest/:src', (c) => {
        const src = c.param('src');
        const b = new src_1.Builder('/wallet/transfer/dest/:src');
        for (const acc of svc.accounts()) {
            if (acc === src) {
                continue;
            }
            b.opt(acc, '/wallet/transfer/amount/' + src + '/' + acc);
        }
        b.back('/wallet/transfer/source');
        return b.handle(c);
    });
    // Digitar valor (formulário livre)
    router.show('/wallet/transfer/amount/:src/:dst', async (c) => {
        await c.set('_xfer_src', c.param('src'));
        await c.set('_xfer_dst', c.param('dst'));
        return (0, src_1.CON)('Enter amount (MZN):');
    });
    router.input('/wallet/transfer/amount/:src/:dst', async (c) => {
        const inValue = c.inValue.trim();
        if (!digits(inValue) || inValue === '0') {
            return (0, src_1.CON)('Invalid amount. Try again:');
        }
        // armazenar unidades menores
        const amt = parseMajorToMinor(inValue); // "100" -> 10000
        await c.set('_xfer_amt', amt);
        c.redirect('/wallet/transfer/confirm');
        return (0, src_1.CON)('');
    });
    // Confirmar transferência
    router.show('/wallet/transfer/confirm', async (c) => {
        const src = await mustString(c, '_xfer_src');
        const dst = await mustString(c, '_xfer_dst');
        const amt = await mustInt64(c, '_xfer_amt');
        const title = `Transfer ${fmtMinor(amt)}\nFrom ${src}\nTo   ${dst} ?`;
        return new src_1.Builder('/wallet/transfer/confirm')
            .withTitle(title)
            .end('Confirm', 'Processing...')
            .back('/wallet/transfer/source')
            .prompt(c);
    });
    router.input('/wallet/transfer/confirm', async (c) => {
        // Confirmação idempotente: aplicar apenas uma vez por sessão.
        const applied = await c.get('_xfer_done');
        if (applied === true) {
            return (0, src_1.END)('Already processed.');
        }
        const src = await mustString(c, '_xfer_src');
        const dst = await mustString(c, '_xfer_dst');
        const amt = await mustInt64(c, '_xfer_amt');
        // Verificações básicas
        if (src === '' || dst === '' || amt <= 0) {
            return (0, src_1.END)('Invalid transfer request.');
        }
        // Aplicar
        const err = svc.transfer(src, dst, amt, 'USSD');
        if (err) {
            return (0, src_1.END)('Transfer failed: ' + err.message);
        }
        await c.set('_xfer_done', true);
        return (0, src_1.END)('Transfer complete.');
    });
    // ----- Extrato resumido
    router.show('/wallet/history', (c) => {
        // Fundir as últimas 5 entradas de todas as contas e mostrar as mais recentes primeiro
        const entries = svc.lastEntries(5);
        if (entries.length === 0) {
            return (0, src_1.CON)('No recent activity.\n0) Back');
        }
        const lines = ['Recent activity'];
        for (const e of entries) {
            const sign = e.type === 'DEBIT' ? '-' : '+';
            lines.push(`${e.time.getHours().toString().padStart(2, '0')}:${e.time.getMinutes().toString().padStart(2, '0')} ` +
                `${sign}${fmtMinor(e.amount)} ${e.from} → ${e.to} (${e.ref})`);
        }
        return (0, src_1.CON)(lines.join('\n') + '\n0) Back');
    });
    router.input('/wallet/history', (c) => {
        return new src_1.Builder('/wallet/history').back('/home').handle(c);
    });
    // ----- Conectar engine + emulador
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
        console.log(`Exemplo de carteira rodando na porta ${PORT} — USSD: /ussd  | Emulator: /emu`);
    });
};
main().catch(console.error);
