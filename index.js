import makeWASocket, { useMultiFileAuthState, DisconnectReason } from "@whiskeysockets/baileys"
import qrcode from "qrcode-terminal"
import express from "express"

const app = express()
app.use(express.json())

// === WEBHOOK (kirim ke aplikasi PHP kamu)
const WEBHOOK_URL = "https://domain-php-kamu.com/webhook-wa.php"

// === SERVER EXPRESS
app.get("/", (req, res) => {
    res.json({ status: "running", wa: "connected" })
})

const PORT = process.env.PORT || 3000
app.listen(PORT, () => console.log("Server berjalan di port " + PORT))

// === INISIALISASI WHATSAPP
async function connectWA() {
    const { state, saveCreds } = await useMultiFileAuthState("session")

    const sock = makeWASocket({
        auth: state,
        printQRInTerminal: true
    })

    // QR SCAN
    sock.ev.on("connection.update", (update) => {
        const { connection, qr } = update
        if(qr) qrcode.generate(qr, {small:true})

        if(connection === "close")
            connectWA()
        else
            console.log("WA Status:", connection)
    })

    // UPDATE SESSION
    sock.ev.on("creds.update", saveCreds)

    // MENERIMA PESAN
    sock.ev.on("messages.upsert", async (m) => {
        const msg = m.messages[0]
        console.log("Pesan diterima:", msg.message)

        // bisa dikirim ke webhook (PHP)
        // fetch(WEBHOOK_URL, {
        //     method: "POST",
        //     headers: {"Content-Type":"application/json"},
        //     body: JSON.stringify(msg)
        // })
    })

    // API KIRIM PESAN
    app.post("/send", async (req, res) => {
        try {
            const { to, message } = req.body
            await sock.sendMessage(to + "@s.whatsapp.net", { text: message })
            res.json({ success: true })
        } catch (err) {
            res.json({ error: err.message })
        }
    })
}

connectWA()
