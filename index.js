const express = require('express');
const cors = require('cors');
const fs = require('fs');
const app = express();
const PORT = process.env.PORT || 3000;
const ARCHIVO_DB = './datos.json';

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

function leerPedidos() {
    if (!fs.existsSync(ARCHIVO_DB)) {
        const inicial = [{ id: 1, cliente: "Javier", detalle: "2x Refresco 2L", estado: "Pendiente" }];
        fs.writeFileSync(ARCHIVO_DB, JSON.stringify(inicial, null, 2));
        return inicial;
    }
    return JSON.parse(fs.readFileSync(ARCHIVO_DB, 'utf8'));
}

function guardarPedidos(lista) {
    fs.writeFileSync(ARCHIVO_DB, JSON.stringify(lista, null, 2));
}

app.get('/', (req, res) => {
    const pedidos = leerPedidos();
    const listaHtml = pedidos.map(p => `
        <div class="item ${p.estado === 'Entregado' ? 'hecho' : ''}">
            <div>
                <strong>#${p.id} - ${p.cliente}</strong><br>
                <span>${p.detalle}</span> <small>(${p.estado})</small>
            </div>
            <div class="acciones">
                ${p.estado !== 'Entregado' ? `<a href="/entregar/${p.id}" class="btn-ok">✔</a>` : ''}
                <a href="/borrar/${p.id}" class="btn-del">🗑</a>
            </div>
        </div>
    `).join('');

    res.send(`
        <!DOCTYPE html>
        <html lang="es">
        <head>
            <meta charset="utf-8">
            <meta name="viewport" content="width=device-width, initial-scale=1">
            <title>API Node.js Persistente</title>
            <style>
                body { font-family: sans-serif; background: #0f172a; color: #f8fafc; padding: 20px; }
                .card { background: #1e293b; padding: 20px; border-radius: 12px; max-width: 500px; margin: auto; }
                input, button { width: 100%; padding: 11px; margin: 6px 0; border-radius: 8px; border: none; box-sizing: border-box; font-size: 15px; }
                button { background: #22c55e; color: #0f172a; font-weight: bold; cursor: pointer; }
                .item { background: #334155; padding: 12px; border-radius: 8px; margin: 8px 0; display: flex; justify-content: space-between; align-items: center; }
                .item.hecho { opacity: 0.6; border-left: 4px solid #22c55e; }
                .acciones a { text-decoration: none; padding: 6px 10px; border-radius: 6px; font-weight: bold; margin-left: 5px; display: inline-block; }
                .btn-ok { background: #22c55e; color: #0f172a; }
                .btn-del { background: #ef4444; color: white; }
            </style>
        </head>
        <body>
            <div class="card">
                <h2>💾 Pedidos Conectados a App</h2>
                <form action="/nuevo" method="POST">
                    <input type="text" name="cliente" placeholder="Nombre del cliente" required>
                    <input type="text" name="detalle" placeholder="Pedido (ej. 3x Salteñas)" required>
                    <button type="submit">+ Guardar Pedido</button>
                </form>
                <h3>Lista Persistente:</h3>
                ${listaHtml || '<p style="color:#94a3b8;">No hay pedidos guardados.</p>'}
                <p style="margin-top:15px;"><small>API JSON: <a href="/api/pedidos" style="color:#38bdf8;">/api/pedidos</a></small></p>
            </div>
        </body>
        </html>
    `);
});

app.post('/nuevo', (req, res) => {
    const { cliente, detalle } = req.body;
    if (cliente && detalle) {
        const pedidos = leerPedidos();
        const nuevoId = pedidos.length ? Math.max(...pedidos.map(p => p.id)) + 1 : 1;
        pedidos.push({ id: nuevoId, cliente, detalle, estado: "Pendiente" });
        guardarPedidos(pedidos);
    }
    res.redirect('/');
});

// Nueva ruta API para recibir pedidos desde la App Android
app.post('/api/pedidos', (req, res) => {
    const { cliente, detalle } = req.body;
    if (!cliente || !detalle) return res.status(400).json({ ok: false, error: "Faltan datos" });
    const pedidos = leerPedidos();
    const nuevoId = pedidos.length ? Math.max(...pedidos.map(p => p.id)) + 1 : 1;
    const nuevo = { id: nuevoId, cliente, detalle, estado: "Pendiente" };
    pedidos.push(nuevo);
    guardarPedidos(pedidos);
    res.json({ ok: true, mensaje: `Pedido #${nuevoId} guardado en Node.js`, pedido: nuevo });
});

app.get('/entregar/:id', (req, res) => {
    const pedidos = leerPedidos();
    const p = pedidos.find(x => x.id === parseInt(req.params.id));
    if (p) { p.estado = "Entregado"; guardarPedidos(pedidos); }
    res.redirect('/');
});

app.get('/borrar/:id', (req, res) => {
    const pedidos = leerPedidos().filter(x => x.id !== parseInt(req.params.id));
    guardarPedidos(pedidos);
    res.redirect('/');
});

app.get('/api/pedidos', (req, res) => {
    const pedidos = leerPedidos();
    res.json({ ok: true, total: pedidos.length, pedidos });
});

app.listen(PORT, () => {
    console.log(`Servidor activo en puerto ${PORT}`);
});
