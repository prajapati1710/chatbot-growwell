import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import { GoogleGenAI } from "@google/genai";
import makeWASocket, { 
    DisconnectReason, 
    useMultiFileAuthState, 
    fetchLatestBaileysVersion,
    makeCacheableSignalKeyStore,
    proto
} from "@whiskeysockets/baileys";
import pino from "pino";
import QRCode from "qrcode";
import fs from "fs";
import Airtable from "airtable";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("growwell.db");

// Initialize DB
db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT
    );
    CREATE TABLE IF NOT EXISTS bookings (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_number TEXT,
        customer_name TEXT,
        booking_date TEXT,
        booking_time TEXT,
        summary TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS chat_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        customer_number TEXT,
        role TEXT,
        content TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE TABLE IF NOT EXISTS ai_disabled_customers (
        customer_number TEXT PRIMARY KEY
    );
    CREATE TABLE IF NOT EXISTS rules (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        keyword TEXT,
        response TEXT,
        context_name TEXT,
        next_context TEXT,
        media_url TEXT,
        media_type TEXT
    );
    CREATE TABLE IF NOT EXISTS user_contexts (
        customer_number TEXT PRIMARY KEY,
        current_context TEXT,
        last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
`);

// Default settings
const defaultSettings = [
    ['company_name', 'GrowWell Management'],
    ['company_description', 'A leading e-commerce growth partner.'],
    ['company_phone', ''],
    ['company_website', ''],
    ['company_working_hours', '9 AM - 6 PM'],
    ['company_services', 'WhatsApp Automation, Lead Generation'],
    ['ai_tone', 'Professional'],
    ['ai_language', 'Hinglish'],
    ['admin_number', ''],
    ['ai_enabled', 'true'],
    ['reply_to_groups', 'false'],
    ['gemini_api_key', ''],
    ['broadcast_message', ''],
    ['broadcast_message2', ''],
    ['broadcast_delay', '10'],
    ['broadcast_batch_size', '1'],
    ['broadcast_batch_delay', '0'],
    ['system_prompt', 'You are a professional sales agent for GrowWell Management. If the user asks something not covered by the chatbot rules, help them politely and guide them back to the main services.'],
    ['airtable_api_key', 'patCCFWFILN16oRUK.4be6d94859898e1cc5f2853db6c6a22a916d173179a855013781353ade7e5a5c'],
    ['airtable_base_id', 'apppKvqA9VVovRmWK'],
    ['airtable_table_name', 'tblWPfsf58sfBj9kC'],
    ['automation_enabled', 'false']
];

const insertSetting = db.prepare("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)");
defaultSettings.forEach(s => insertSetting.run(s[0], s[1]));

// Update system prompt if it was the old one
db.prepare("UPDATE settings SET value = ? WHERE key = 'system_prompt' AND value LIKE '%Amazon, Flipkart, and Meesho%'").run('You are a professional sales agent for GrowWell Management. If the user asks something not covered by the chatbot rules, help them politely and guide them back to the main services.');

// Ensure rules table has media columns
try {
    db.exec("ALTER TABLE rules ADD COLUMN media_url TEXT");
} catch (e) {}
try {
    db.exec("ALTER TABLE rules ADD COLUMN media_type TEXT");
} catch (e) {}

// Default Rules
const defaultRules = [
    ['hi, hello, hey, start', '*Hello Sellers*👋😊\n*Greetings from GrowWell Management!* 🤝✨ \nHum *Amazon* 🛒, *Flipkart* aur *Meesho* 📦 jaise platforms par *complete e-commerce account management* & *Sales Growth Services provide* karte hain 📊🚀 \n*Please option choose karein* 👇\n1️⃣ *Already Selling*\n2️⃣ *Start Selling*\n3️⃣ *Services Details*\n4️⃣ *Book Free Strategy Call*', null, 'main_menu', null, null],
    ['1', '*Got it* 👍\nKaunse *platform* par sell kar rahe ho?\n1️⃣ *Amazon*\n2️⃣ *Flipkart*\n3️⃣ *Messho*', 'main_menu', 'platform_select', null, null],
    ['2', '*Understood* 👍\nKaunse *platform* par start karna chahte ho?\n1️⃣ *Amazon*\n2️⃣ *Flipkart*\n3️⃣ *Messho*', 'main_menu', 'platform_select', null, null],
    ['3', 'I am sharing the complete details of *GrowWell Management* and how our services can help your business grow faster on online marketplaces.\n*GrowWell Management* is a *professional E-commerce Service Provider company* where we offer *complete account management* for sellers on *Amazon, Flipkart, Meesho, Jiomart, Snapdeal, and more*.\n\n⭐ *What We Do For Your Business*\nWe manage your entire online business end-to-end, including:\n👉 *Complete E-commerce Account Management*\n 👉 *Inventory Management*\n 👉 *Product Listing & Listing Enhancement*\n 👉 *Catalog Management*\n 👉 *Product Visibility Growth*\n 👉 *Advertisement Running & Optimization*\n 👉 *Account Health Management*\n 👉 *Handling Returns / Claims / Tickets*\n 👉 *Daily updates, reporting & proper support*\n\n*Our expert team ensures:*\n✔ Higher sales\n ✔ Better product visibility\n ✔ Low advertising cost\n ✔ Professional listings\n ✔ Safe & healthy seller account\n\n⭐*Weekly Work Planning* (First Week Task Plan)\nWe prepare a complete work plan for your business for the first week, ensuring that the tasks are properly organized and executed to help your sales grow faster and your overall account performance improve.\n\n⭐ *Why Sellers Prefer GrowWell Management?*\n ✔ No lock-in period – completely flexible\n ✔ Dedicated account manager\n ✔ Transparent workflow with daily activity reports delivered via WhatsApp and Email.\n ✔ 100% transparent work\n ✔ Fast WhatsApp & call support\n ✔ We focus on client growth, service quality & overall management\n\n\n🎁 Special Offer for This Month\nIf you take our package this month, you will get:\n🎁 25 Product Listings – FREE\n🎁 5 Reviews – FREE\n\n⭐ *Additional Services We Provide*\n💻 Website Designing & Development\n🎨 Graphic Designing\n📈 SEO Services\n📱 Social Media Handling\nYour business gets complete support under one roof.\n\n📞 *Contact Information*\n*Company: *GrowWell Management*\n*Website: www.growwellmanagement.com*\n*Email: contact@growwellmanagement.com*\n*Mobile: 918986517672*\n_______________________________________\nBetter clarity ke liye ek *Free 10–15 Min Strategy Call* kar lete hain.\n*Schedule karne ke liye option choose karein* 👇\n1️⃣ *Today*\n2️⃣ *Tomorrow*\n3️⃣ *Custom Day*', 'main_menu', 'booking_day', null, null],
    ['4', '*Ye exactly wahi area hai jahan hum kaam karte hain* 👍\nBetter clarity ke liye ek *Free 10–15 Min Strategy Call* kar lete hain.\n*Call me milega* 👇\n✔ *Quick Account Analysis*\n✔ *Growth Improvement Plan*\n✔ *Ads Optimization Direction*\n*Schedule karne ke liye option choose karein* 👇\n1️⃣ *Today*\n2️⃣ *Tomorrow*\n3️⃣ *Custom Day*', 'main_menu', 'booking_day', null, null],
    ['1,2,3', '*Okay* 👍\n*Kis category me products hain?*\n(Example: Fashion, Electronics, Home, Beauty etc.)', 'platform_select', 'category_context', null, null],
    ['any', '*Makes sense* 👍\nApprox *monthly sales* range kya chal rahi hai?\n1️⃣ *0–50K*\n2️⃣ *50K–2L*\n3️⃣ *2L–5L*\n4️⃣ *5L+*', 'category_context', 'sales_context', null, null],
    ['1,2,3,4', '*Samjha 👍\n*Abhi sabse bada challenge kis area me aa raha hai?*\n1️⃣ *Low Sales*\n2️⃣ *High Ads Cost*\n3️⃣ *Listing / Visibility Issue*\n4️⃣ *Account Health Problem*', 'sales_context', 'pain_context', null, null],
    ['1,2,3,4', '*Ye exactly wahi area hai jahan hum kaam karte hain* 👍\nBetter clarity ke liye ek *Free 10–15 Min Strategy Call* kar lete hain.\n*Call me milega* 👇\n✔ *Quick Account Analysis*\n✔ *Growth Improvement Plan*\n✔ *Ads Optimization Direction*\n*Schedule karne ke liye option choose karein* 👇\n1️⃣ *Today*\n2️⃣ *Tomorrow*\n3️⃣ *Custom Day*', 'pain_context', 'booking_day', null, null],
    ['1,2,3', '*Perfect* 👍\nPlease apna:\n• *Full Name*\n• *Mobile Number*\n• *Preferred Time*\n*share kar dijiye.*', 'booking_day', 'booking_confirm', null, null],
    ['any', '*Thank you* 👍\nAapki *Free Strategy Call Request* receive ho gayi hai.\n*Team shortly confirm karegi*.\n*Urgent ho to direct call karein* 👇\n📞 918986517672\n🌐 https://growwellmanagement.com', 'booking_confirm', 'done', null, null],
    ['job, hiring, personal, random', 'Currently hum sirf *E-commerce Account Management & Growth Services* handle karte hain 😊\nAgar Amazon, Flipkart ya Messho related help chahiye ho to bataye 👍', null, null, null, null]
];

// Clear and re-insert rules to ensure the "old prompt" (rules) are removed
db.exec("DELETE FROM rules");
const insertRule = db.prepare("INSERT INTO rules (keyword, response, context_name, next_context, media_url, media_type) VALUES (?, ?, ?, ?, ?, ?)");
defaultRules.forEach(r => insertRule.run(r[0], r[1], r[2] || null, r[3] || null, r[4] || null, r[5] || null));

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const PORT = 3000;

// WhatsApp State
let sock: any = null;
let qrCode: string | null = null;
let connectionStatus: 'connecting' | 'open' | 'close' | 'qr' = 'close';
let connectionLogs: string[] = [];

function addLog(msg: string) {
    const timestamp = new Date().toLocaleTimeString();
    const log = `[${timestamp}] ${msg}`;
    console.log(log);
    connectionLogs.unshift(log);
    if (connectionLogs.length > 50) connectionLogs.pop();
}

function formatJid(num: string) {
    if (!num) return null;
    if (num.includes('@')) return num;
    // Remove all non-digits, including the '+' sign
    const clean = num.replace(/\D/g, '');
    return clean ? `${clean}@s.whatsapp.net` : null;
}

async function safeSendMessage(jid: string, content: any, retries = 2) {
    if (!sock) {
        console.error(`Cannot send message to ${jid}: WhatsApp socket is null`);
        return false;
    }
    
    // Even if status is not 'open', we can try to send if sock exists, 
    // but we should log it. Baileys sometimes works even if we haven't processed the 'open' event yet.
    if (connectionStatus !== 'open') {
        console.warn(`Attempting to send message to ${jid} while connection status is ${connectionStatus}`);
    }

    for (let i = 0; i <= retries; i++) {
        try {
            await sock.sendMessage(jid, content);
            console.log(`Successfully sent message to ${jid}${i > 0 ? ` (on retry ${i})` : ''}`);
            return true;
        } catch (err) {
            console.error(`Error sending message to ${jid} (attempt ${i + 1}/${retries + 1}):`, err);
            if (i < retries) {
                const wait = (i + 1) * 2000;
                console.log(`Waiting ${wait}ms before retry...`);
                await new Promise(r => setTimeout(r, wait));
            }
        }
    }
    return false;
}

let broadcastStatus = {
    active: false,
    total: 0,
    sent: 0,
    failed: 0,
    currentNumber: '',
    logs: [] as { number: string, status: 'sent' | 'failed', error?: string }[]
};

async function connectToWhatsApp() {
    addLog('--- Starting WhatsApp Connection ---');
    
    // Clean up existing socket if any
    if (sock) {
        addLog('Closing existing socket before reconnecting...');
        try {
            sock.ev.removeAllListeners('connection.update');
            sock.ev.removeAllListeners('creds.update');
            sock.ev.removeAllListeners('messages.upsert');
            sock.end(undefined);
        } catch (e) {
            addLog(`Error closing existing socket: ${e.message}`);
        }
        sock = null;
    }

    connectionStatus = 'connecting';
    qrCode = null;

    // Watchdog to prevent hanging in 'connecting' state
    const watchdog = setTimeout(() => {
        if (connectionStatus === 'connecting') {
            addLog('Connection watchdog triggered: still connecting after 45s. Retrying...');
            connectToWhatsApp();
        }
    }, 45000);
    
    try {
        // Ensure auth directory exists
        if (!fs.existsSync('auth_info_baileys')) {
            fs.mkdirSync('auth_info_baileys', { recursive: true });
        }

        addLog('Loading auth state...');
        const { state, saveCreds } = await useMultiFileAuthState('auth_info_baileys');
        addLog('Auth state loaded.');
        
        let version;
        try {
            addLog('Fetching Baileys version...');
            const versionResult = await Promise.race([
                fetchLatestBaileysVersion(),
                new Promise((_, reject) => setTimeout(() => reject(new Error('Version fetch timeout')), 10000))
            ]) as any;
            version = versionResult.version;
            addLog(`Baileys version: ${version.join('.')}`);
        } catch (vErr) {
            addLog(`Using fallback Baileys version: ${vErr.message}`);
            version = [2, 3000, 1015901307]; // A more recent fallback version
        }

        sock = makeWASocket({
            version,
            printQRInTerminal: false,
            auth: state,
            logger: pino({ level: 'info' }), // Increased log level for better debugging in hosting
            browser: ['GrowWell AI', 'Chrome', '120.0.0.0'],
            connectTimeoutMs: 90000, // Increased timeout
            defaultQueryTimeoutMs: 60000,
            keepAliveIntervalMs: 30000,
            retryRequestDelayMs: 5000,
        });

        sock.ev.on('connection.update', async (update: any) => {
            const { connection, lastDisconnect, qr } = update;
            
            addLog(`Connection Update: ${connection || 'N/A'} (QR: ${!!qr})`);

            if (qr || connection) {
                clearTimeout(watchdog);
            }
            
            if (qr) {
                addLog('>> New QR Code Received. Generating Data URL...');
                try {
                    qrCode = await QRCode.toDataURL(qr);
                    connectionStatus = 'qr';
                    addLog('>> QR Code Data URL Generated Successfully');
                } catch (qrErr) {
                    addLog(`QR Generation Error: ${qrErr.message}`);
                }
            }

            if (connection === 'close') {
                const statusCode = (lastDisconnect?.error as any)?.output?.statusCode;
                const shouldReconnect = statusCode !== DisconnectReason.loggedOut;
                addLog(`>> Connection Closed. Reason: ${statusCode}, Reconnect: ${shouldReconnect}`);
                
                connectionStatus = 'close';
                qrCode = null;
                
                if (shouldReconnect) {
                    addLog('Scheduling reconnection in 5s...');
                    setTimeout(() => connectToWhatsApp(), 5000);
                }
            } else if (connection === 'open') {
                addLog('>> WhatsApp Connection OPEN');
                connectionStatus = 'open';
                qrCode = null;
            }
        });

        sock.ev.on('creds.update', saveCreds);

        sock.ev.on('messages.upsert', async (m: any) => {
            if (m.type === 'notify' || m.type === 'append') {
                for (const msg of m.messages) {
                    if (msg.key.fromMe || !msg.message) continue;

                    if (msg.key.remoteJid?.endsWith('@g.us')) {
                        const replyToGroups = db.prepare("SELECT value FROM settings WHERE key = 'reply_to_groups'").get()?.value === 'true';
                        if (!replyToGroups) continue;
                    }

                    await handleIncomingMessage(msg);
                }
            }
        });
    } catch (err) {
        addLog(`Critical error in connectToWhatsApp: ${err.message}`);
        connectionStatus = 'close';
        qrCode = null;
        setTimeout(() => connectToWhatsApp(), 10000);
    }
}

async function handleIncomingMessage(msg: any) {
    console.log('--- New Message Received ---');
    try {
        const remoteJid = msg.key.remoteJid;
        if (!remoteJid) {
            console.log('No remoteJid found, skipping.');
            return;
        }
        console.log(`From: ${remoteJid}`);
        
        if (msg.key.fromMe) {
            console.log('Message is from me, skipping.');
            return;
        }
        
        // Deep extraction of message text
        let messageText = "";
        const m = msg.message;

        if (m?.conversation) {
            messageText = m.conversation;
        } else if (m?.extendedTextMessage?.text) {
            messageText = m.extendedTextMessage.text;
        } else if (m?.imageMessage?.caption) {
            messageText = m.imageMessage.caption;
        } else if (m?.videoMessage?.caption) {
            messageText = m.videoMessage.caption;
        } else if (m?.buttonsResponseMessage?.selectedButtonId) {
            messageText = m.buttonsResponseMessage.selectedButtonId;
        } else if (m?.listResponseMessage?.singleSelectReply?.selectedRowId) {
            messageText = m.listResponseMessage.singleSelectReply.selectedRowId;
        } else if (m?.templateButtonReplyMessage?.selectedId) {
            messageText = m.templateButtonReplyMessage.selectedId;
        } else if (m?.ephemeralMessage?.message) {
            // Handle ephemeral messages
            const em = m.ephemeralMessage.message;
            messageText = em.conversation || em.extendedTextMessage?.text || "";
        } else if (m?.viewOnceMessage?.message) {
            // Handle view once messages
            const vom = m.viewOnceMessage.message;
            messageText = vom.conversation || vom.extendedTextMessage?.text || vom.imageMessage?.caption || "";
        }
        
        console.log(`Received message from ${remoteJid}: ${messageText || "[Non-text message]"}`);
        
        if (!messageText) {
            console.log('Could not extract text from message, skipping AI reply.');
            return;
        }

        // Save incoming message to history immediately so it shows up in the Customers view
        db.prepare("INSERT INTO chat_history (customer_number, role, content) VALUES (?, ?, ?)").run(remoteJid, 'user', messageText);
        console.log(`Saved incoming message from ${remoteJid} to history.`);

        // 1. Check for custom rules (Chatbot Rules) - Checked BEFORE AI toggle so rules always work
        const userContext = db.prepare("SELECT current_context FROM user_contexts WHERE customer_number = ?").get(remoteJid) as any;
        const currentContext = userContext?.current_context || null;

        const rules = db.prepare("SELECT * FROM rules").all() as any[];
        
        // Prioritize: 1. Context-specific match, 2. Global match
        let matchedRule = rules.find(r => {
            const keywords = r.keyword.split(',').map((k: string) => k.trim().toLowerCase());
            const keywordMatch = keywords.some((k: string) => k === 'any' || messageText.toLowerCase().includes(k));
            return keywordMatch && r.context_name === currentContext && r.context_name !== null;
        });

        if (!matchedRule) {
            matchedRule = rules.find(r => {
                const keywords = r.keyword.split(',').map((k: string) => k.trim().toLowerCase());
                const keywordMatch = keywords.some((k: string) => k === 'any' || messageText.toLowerCase().includes(k));
                return keywordMatch && (r.context_name === null || r.context_name === "");
            });
        }
        
        if (matchedRule) {
            console.log(`Matched rule for keyword: ${matchedRule.keyword} (Context: ${matchedRule.context_name})`);
            
            // Update user context if specified
            if (matchedRule.next_context) {
                db.prepare("INSERT OR REPLACE INTO user_contexts (customer_number, current_context) VALUES (?, ?)").run(remoteJid, matchedRule.next_context);
                
                // Admin notification for bookings (Rule 9 / context 'done')
                if (matchedRule.next_context === 'done') {
                    const adminNumber = db.prepare("SELECT value FROM settings WHERE key = 'admin_number'").get()?.value;
                    if (adminNumber) {
                        const adminJid = formatJid(adminNumber);
                        if (adminJid) {
                            const notification = `🚨 *New Booking Alert!*\n\nCustomer: ${remoteJid}\nDetails: ${messageText}\n\nPlease check the dashboard for details.`;
                            await safeSendMessage(adminJid, { text: notification });
                        }
                    }
                }
            }

            const jid = formatJid(remoteJid);
            if (jid) {
                let sent = false;
                if (matchedRule.media_url) {
                    const mediaBuffer = Buffer.from(matchedRule.media_url.split(',')[1], 'base64');
                    if (matchedRule.media_type.startsWith('image/')) {
                        sent = await safeSendMessage(jid, { image: mediaBuffer, caption: matchedRule.response });
                    } else if (matchedRule.media_type === 'application/pdf') {
                        sent = await safeSendMessage(jid, { 
                            document: mediaBuffer, 
                            mimetype: 'application/pdf',
                            fileName: 'document.pdf', 
                            caption: matchedRule.response 
                        });
                    }
                } else {
                    sent = await safeSendMessage(jid, { text: matchedRule.response });
                }
                
                if (sent) {
                    db.prepare("INSERT INTO chat_history (customer_number, role, content) VALUES (?, ?, ?)").run(remoteJid, 'model', matchedRule.response);
                } else {
                    console.error(`Failed to send rule response to ${jid}`);
                }
            } else {
                console.error(`Invalid JID for rule response: ${remoteJid}`);
            }
            return;
        }

        // 2. Check AI enabled globally
        const aiEnabledSetting = db.prepare("SELECT value FROM settings WHERE key = 'ai_enabled'").get()?.value;
        const aiEnabled = aiEnabledSetting === 'true';
        console.log(`AI Status: ${aiEnabled} (Setting value: ${aiEnabledSetting})`);
        
        if (!aiEnabled) {
            console.log('AI is globally disabled and no rules matched.');
            return;
        }

        // 3. Check if AI is disabled for this customer
        const isAiDisabled = db.prepare("SELECT customer_number FROM ai_disabled_customers WHERE customer_number = ?").get(remoteJid);
        if (isAiDisabled) {
            console.log(`AI is disabled for customer: ${remoteJid}`);
            return;
        }

        console.log(`No rules matched for "${messageText}". Proceeding to AI...`);

        // 4. AI Response
        try {
            if (!sock) {
                console.error("Cannot process AI: WhatsApp socket not connected.");
                return;
            }
            console.log(`Generating AI response for ${remoteJid}...`);
            const history = db.prepare("SELECT role, content FROM chat_history WHERE customer_number = ? ORDER BY timestamp DESC LIMIT 10").all(remoteJid) as any[];
            const companyName = db.prepare("SELECT value FROM settings WHERE key = 'company_name'").get()?.value || "GrowWell Management";
            const companyDesc = db.prepare("SELECT value FROM settings WHERE key = 'company_description'").get()?.value || "";
            const companyPhone = db.prepare("SELECT value FROM settings WHERE key = 'company_phone'").get()?.value || "";
            const companyWebsite = db.prepare("SELECT value FROM settings WHERE key = 'company_website'").get()?.value || "";
            const companyHours = db.prepare("SELECT value FROM settings WHERE key = 'company_working_hours'").get()?.value || "";
            const companyServices = db.prepare("SELECT value FROM settings WHERE key = 'company_services'").get()?.value || "";
            const aiTone = db.prepare("SELECT value FROM settings WHERE key = 'ai_tone'").get()?.value || "Professional";
            const aiLang = db.prepare("SELECT value FROM settings WHERE key = 'ai_language'").get()?.value || "Hinglish";
            const systemPrompt = db.prepare("SELECT value FROM settings WHERE key = 'system_prompt'").get()?.value || "";

            // Fetch global rules to act as a knowledge base for the AI
            const globalRules = db.prepare("SELECT keyword, response FROM rules WHERE context_name IS NULL OR context_name = ''").all() as any[];
            const knowledgeBase = globalRules.map(r => `- When asked about "${r.keyword}", you can use this information: ${r.response}`).join('\n');

            // Prioritize the key provided by the user in settings
            const dbApiKey = db.prepare("SELECT value FROM settings WHERE key = 'gemini_api_key'").get()?.value;
            const apiKey = dbApiKey || process.env.GEMINI_API_KEY || process.env.API_KEY || "AIzaSyDzSSRjxmtmCjZiBdNYynoJ5E1XACUhzsA";
            
            if (!apiKey) {
                console.error("CRITICAL: Gemini API Key is missing!");
                return;
            }
            console.log(`Using API Key: ${apiKey.substring(0, 5)}...${apiKey.substring(apiKey.length - 4)}`);

            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateContent({
                model: "gemini-3-flash-preview",
                contents: [
                    {
                        role: 'user',
                        parts: [{ text: `System Instruction: ${systemPrompt}. 
                        
                        Business Context:
                        - Company: ${companyName}
                        - About: ${companyDesc}
                        - Services: ${companyServices}
                        - Contact: ${companyPhone}
                        - Website: ${companyWebsite}
                        - Hours: ${companyHours}
                        - Tone: ${aiTone}
                        - Language: ${aiLang}

                        Instructions:
                        - You must respond in ${aiLang}.
                        - Maintain a ${aiTone} tone.
                        - Be helpful, engaging, and conversational.
                        - Use the Knowledge Base provided above to answer questions.
                        - If the user's intent matches a Knowledge Base rule, use that specific information.
                        - If you are unsure, politely ask for more details or provide the contact information.

                        Knowledge Base (Chatbot Rules):
                        ${knowledgeBase || "No specific rules defined."}
                        
                        Booking Rules:
                        - If the user wants to book a call/meeting, extract their name, date, and time. 
                        - If you confirm a booking, start your response with "BOOKING_CONFIRMED: [Name] | [Date] | [Time] | [Summary]".
                        
                        Recent Chat History:
                        ${[...history].reverse().map(h => `${h.role === 'user' ? 'Customer' : 'Assistant'}: ${h.content}`).join('\n')}
                        
                        Customer's New Message: ${messageText}` }]
                    }
                ]
            });

            let text = response.text || "";
            console.log(`AI Response generated for ${remoteJid}: ${text.substring(0, 50)}...`);

            if (text.startsWith("BOOKING_CONFIRMED:")) {
                try {
                    const parts = text.split("|");
                    const details = parts[0].replace("BOOKING_CONFIRMED:", "").trim();
                    const name = details;
                    const date = parts[1]?.trim();
                    const time = parts[2]?.trim();
                    const summary = parts[3]?.trim();

                    db.prepare("INSERT INTO bookings (customer_number, customer_name, booking_date, booking_time, summary) VALUES (?, ?, ?, ?, ?)").run(remoteJid, name, date, time, summary);
                    db.prepare("INSERT INTO ai_disabled_customers (customer_number) VALUES (?)").run(remoteJid);
                    
                    text = text.replace(/BOOKING_CONFIRMED:.*\|.*\|.*\|.*/, "").trim();
                    if (!text) text = `Thank you ${name}! Your booking for ${date} at ${time} is confirmed. Our team will contact you soon.`;

                    // Notify Admin
                    const adminNumber = db.prepare("SELECT value FROM settings WHERE key = 'admin_number'").get()?.value;
                    if (adminNumber) {
                        const adminJid = formatJid(adminNumber);
                        if (adminJid) {
                            await safeSendMessage(adminJid, { text: `🚨 *New Booking Confirmed!*\n\n*Customer:* ${name}\n*Number:* ${remoteJid}\n*Date:* ${date}\n*Time:* ${time}\n*Summary:* ${summary}` });
                        }
                    }
                } catch (bookingErr) {
                    console.error("Error processing booking confirmation:", bookingErr);
                }
            }

            if (text) {
                const jid = formatJid(remoteJid);
                if (jid) {
                    const sent = await safeSendMessage(jid, { text });
                    if (sent) {
                        db.prepare("INSERT INTO chat_history (customer_number, role, content) VALUES (?, ?, ?)").run(remoteJid, 'assistant', text);
                        console.log(`AI message sent to ${remoteJid}`);
                    }
                }
            } else {
                console.warn("AI generated an empty response.");
            }

        } catch (error) {
            console.error(`AI Generation Error for ${remoteJid}:`, error);
        }
    } catch (e) {
        console.error("Fatal Error in handleIncomingMessage:", e);
    }
}

// API Routes
console.log("Registering API routes...");
app.get("/api/whatsapp/status", (req, res) => {
    res.json({ 
        status: connectionStatus, 
        qr: qrCode,
        logs: connectionLogs,
        heartbeat: new Date().toISOString()
    });
});

app.post("/api/whatsapp/reconnect", async (req, res) => {
    console.log('Manual Reconnect Requested');
    try {
        if (sock) {
            try {
                sock.ev.removeAllListeners('connection.update');
                sock.end(undefined);
            } catch (e) {}
            sock = null;
        }
        qrCode = null;
        connectionStatus = 'connecting';
        await connectToWhatsApp();
        res.json({ success: true });
    } catch (e: any) {
        console.error('Reconnect API Error:', e);
        res.status(500).json({ error: e.message });
    }
});

app.post("/api/whatsapp/logout", async (req, res) => {
    try {
        if (sock) {
            await sock.logout().catch(() => {});
        }
        // Remove auth folder
        if (fs.existsSync('auth_info_baileys')) {
            fs.rmSync('auth_info_baileys', { recursive: true, force: true });
        }
        connectionStatus = 'close';
        qrCode = null;
        sock = null;
        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

app.post("/api/whatsapp/reset", async (req, res) => {
    try {
        if (sock) {
            await sock.logout().catch(() => {});
        }
        if (fs.existsSync('auth_info_baileys')) {
            fs.rmSync('auth_info_baileys', { recursive: true, force: true });
        }
        connectionStatus = 'close';
        qrCode = null;
        sock = null;
        await connectToWhatsApp();
        res.json({ success: true });
    } catch (e: any) {
        res.status(500).json({ error: e.message });
    }
});

app.post("/api/whatsapp/test", async (req, res) => {
    const { number, message } = req.body;
    if (!number || !message) return res.status(400).json({ error: "Number and message are required" });
    
    const jid = formatJid(number);
    if (!jid) return res.status(400).json({ error: "Invalid phone number format" });
    
    const sent = await safeSendMessage(jid, { text: message });
    if (sent) {
        res.json({ success: true });
    } else {
        res.status(500).json({ error: "Failed to send message. Check if WhatsApp is connected." });
    }
});

app.get("/api/settings", (req, res) => {
    const settings = db.prepare("SELECT * FROM settings").all();
    res.json(settings);
});

app.post("/api/settings", (req, res) => {
    const { key, value } = req.body;
    db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run(key, value);
    res.json({ success: true });
});

app.get("/api/bookings", (req, res) => {
    const bookings = db.prepare("SELECT * FROM bookings ORDER BY created_at DESC").all();
    res.json(bookings);
});

app.get("/api/stats", (req, res) => {
    const aiConversations = db.prepare("SELECT COUNT(*) as count FROM chat_history WHERE role = 'model'").get() as any;
    
    // For growth, we can compare with last 7 days vs previous 7 days
    const lastWeek = db.prepare("SELECT COUNT(*) as count FROM chat_history WHERE role = 'model' AND timestamp > datetime('now', '-7 days')").get() as any;
    const prevWeek = db.prepare("SELECT COUNT(*) as count FROM chat_history WHERE role = 'model' AND timestamp <= datetime('now', '-7 days') AND timestamp > datetime('now', '-14 days')").get() as any;
    
    let growth = 0;
    if (prevWeek.count > 0) {
        growth = Math.round(((lastWeek.count - prevWeek.count) / prevWeek.count) * 100);
    } else if (lastWeek.count > 0) {
        growth = 100;
    }

    let broadcastSuccess = 0;
    if (broadcastStatus.total > 0) {
        broadcastSuccess = Math.round((broadcastStatus.sent / broadcastStatus.total) * 1000) / 10;
    }

    res.json({
        aiConversations: aiConversations.count || 0,
        aiGrowth: growth,
        broadcastSuccess: broadcastSuccess,
        broadcastStatus: broadcastStatus.total > 0 ? (broadcastSuccess > 90 ? 'High' : 'Normal') : 'N/A'
    });
});

app.post("/api/broadcast", async (req, res) => {
    const { numbers, message, message2, media, mediaType, delay = 10, batchSize = 1, batchDelay = 0 } = req.body;
    
    if (broadcastStatus.active) {
        return res.status(400).json({ error: "A broadcast is already in progress" });
    }

    broadcastStatus = {
        active: true,
        total: numbers.length,
        sent: 0,
        failed: 0,
        currentNumber: '',
        logs: []
    };

    res.json({ success: true, message: "Broadcast started" });

    const airtableApiKey = db.prepare("SELECT value FROM settings WHERE key = 'airtable_api_key'").get()?.value;
    const airtableBaseId = db.prepare("SELECT value FROM settings WHERE key = 'airtable_base_id'").get()?.value;
    const airtableTableName = db.prepare("SELECT value FROM settings WHERE key = 'airtable_table_name'").get()?.value;

    let airtable: any = null;
    if (airtableApiKey && airtableBaseId) {
        airtable = new Airtable({ apiKey: airtableApiKey }).base(airtableBaseId);
    }

    let count = 0;
    for (const numObj of numbers) {
        if (!broadcastStatus.active) break;

        const num = typeof numObj === 'string' ? numObj : numObj.number;
        let airtableId = typeof numObj === 'object' ? numObj.id : null;
        broadcastStatus.currentNumber = num;

        try {
            const cleanNum = formatJid(num);
            if (!cleanNum) throw new Error("Invalid phone number format");
            
            console.log(`Attempting to send broadcast to ${cleanNum}`);

            let sent = false;
            // Send Media if exists
            if (media) {
                const mediaBuffer = Buffer.from(media.split(',')[1], 'base64');
                if (mediaType.startsWith('image/')) {
                    sent = await safeSendMessage(cleanNum, { image: mediaBuffer, caption: message });
                } else if (mediaType === 'application/pdf') {
                    sent = await safeSendMessage(cleanNum, { 
                        document: mediaBuffer, 
                        mimetype: 'application/pdf',
                        fileName: 'document.pdf', 
                        caption: message 
                    });
                }
            } else {
                sent = await safeSendMessage(cleanNum, { text: message });
            }

            if (!sent) {
                console.error(`safeSendMessage returned false for ${cleanNum}`);
                throw new Error("Failed to send message via WhatsApp");
            }

            // Send second message if exists
            if (message2) {
                console.log(`Sending second message to ${cleanNum}...`);
                await new Promise(r => setTimeout(r, 2000));
                const sent2 = await safeSendMessage(cleanNum, { text: message2 });
                console.log(`Second message sent status: ${sent2}`);
            }

            console.log(`Broadcast sent successfully to ${cleanNum}`);
            
            if (airtable && airtableTableName) {
                try {
                    if (airtableId) {
                        await airtable(airtableTableName).update(airtableId, { "Status": "Sent" });
                    } else {
                        // Create new record for manual entry
                        await airtable(airtableTableName).create({
                            "Whatsapp No.": num,
                            "Status": "Sent",
                            "name": "Manual Entry"
                        });
                    }
                } catch (airtableErr) {
                    console.error(`Airtable success update failed for ${num}:`, airtableErr);
                }
            }

            broadcastStatus.sent++;
            broadcastStatus.logs.unshift({ number: num, status: 'sent' });

            count++;
            if (batchSize > 0 && count % batchSize === 0 && batchDelay > 0) {
                console.log(`Batch size reached. Waiting for ${batchDelay} seconds...`);
                await new Promise(r => setTimeout(r, batchDelay * 1000));
            } else {
                await new Promise(r => setTimeout(r, delay * 1000));
            }
        } catch (e: any) {
            console.error(`Failed to send broadcast to ${num}`, e);
            broadcastStatus.failed++;
            broadcastStatus.logs.unshift({ number: num, status: 'failed', error: e.message });

            if (airtable && airtableTableName) {
                try {
                    if (airtableId) {
                        await airtable(airtableTableName).update(airtableId, { "Status": "Not Sent" });
                    } else {
                        await airtable(airtableTableName).create({
                            "Whatsapp No.": num,
                            "Status": "Not Sent",
                            "name": "Manual Entry"
                        });
                    }
                } catch (err) {
                    console.error("Failed to update/create Airtable status", err);
                }
            }
        }
    }
    broadcastStatus.active = false;
});

app.get("/api/broadcast/status", (req, res) => {
    res.json(broadcastStatus);
});

app.post("/api/broadcast/stop", (req, res) => {
    broadcastStatus.active = false;
    res.json({ success: true });
});

app.get("/api/airtable/pending", async (req, res) => {
    const airtableApiKey = db.prepare("SELECT value FROM settings WHERE key = 'airtable_api_key'").get()?.value;
    const airtableBaseId = db.prepare("SELECT value FROM settings WHERE key = 'airtable_base_id'").get()?.value;
    const airtableTableName = db.prepare("SELECT value FROM settings WHERE key = 'airtable_table_name'").get()?.value;

    if (!airtableApiKey || !airtableBaseId || !airtableTableName) {
        return res.status(400).json({ error: "Airtable not configured" });
    }

    try {
        const airtable = new Airtable({ apiKey: airtableApiKey }).base(airtableBaseId);
        const records = await airtable(airtableTableName).select({
            filterByFormula: "{Status} = 'Pending'"
        }).all();

        const pending = records.map(r => ({
            id: r.id,
            name: r.get("name"),
            number: r.get("Whatsapp No.")
        }));

        res.json(pending);
    } catch (e) {
        console.error("Airtable fetch error", e);
        res.status(500).json({ error: e.message });
    }
});

// Daily Automation (9 AM - 8 PM)
setInterval(async () => {
    const automationEnabled = db.prepare("SELECT value FROM settings WHERE key = 'automation_enabled'").get()?.value === 'true';
    if (!automationEnabled) return;

    const now = new Date();
    const hour = now.getHours();
    
    // Only run between 9 AM and 8 PM
    if (hour < 9 || hour >= 20) return;

    // Check if we should send a message now (e.g., every 15 minutes)
    // For simplicity, we'll just fetch one pending and send it if it's been a while
    // In a real app, you'd track the last send time
    // Here we'll just fetch one and send it
    
    const airtableApiKey = db.prepare("SELECT value FROM settings WHERE key = 'airtable_api_key'").get()?.value;
    const airtableBaseId = db.prepare("SELECT value FROM settings WHERE key = 'airtable_base_id'").get()?.value;
    const airtableTableName = db.prepare("SELECT value FROM settings WHERE key = 'airtable_table_name'").get()?.value;

    if (!airtableApiKey || !airtableBaseId || !airtableTableName) return;

    try {
        const airtable = new Airtable({ apiKey: airtableApiKey }).base(airtableBaseId);
        const records = await airtable(airtableTableName).select({
            filterByFormula: "{Status} = 'Pending'",
            maxRecords: 1
        }).all();

        if (records.length > 0) {
            const record = records[0];
            const num = record.get("Whatsapp No.") as string;
            const name = record.get("name") as string;
            
            const cleanNum = formatJid(num);
            if (cleanNum && sock && connectionStatus === 'open') {
                const message = `Hello ${name}! How can we help you today?`;
                const sent = await safeSendMessage(cleanNum, { text: message });
                if (sent) {
                    await airtable(airtableTableName).update(record.id, { "Status": "Sent" });
                    console.log(`Automated message sent to ${cleanNum}`);
                }
            }
        }
    } catch (e) {
        console.error("Automation error", e);
    }
}, 15 * 60 * 1000); // Check every 15 minutes

app.get("/api/rules", (req, res) => {
    const rules = db.prepare("SELECT * FROM rules").all();
    res.json(rules);
});

app.post("/api/rules", (req, res) => {
    const { keyword, response, context_name, next_context, media_url, media_type } = req.body;
    db.prepare("INSERT INTO rules (keyword, response, context_name, next_context, media_url, media_type) VALUES (?, ?, ?, ?, ?, ?)").run(keyword, response, context_name || null, next_context || null, media_url || null, media_type || null);
    res.json({ success: true });
});

app.put("/api/rules/:id", (req, res) => {
    const { id } = req.params;
    const { keyword, response, context_name, next_context, media_url, media_type } = req.body;
    db.prepare("UPDATE rules SET keyword = ?, response = ?, context_name = ?, next_context = ?, media_url = ?, media_type = ? WHERE id = ?").run(keyword, response, context_name || null, next_context || null, media_url || null, media_type || null, id);
    res.json({ success: true });
});

app.delete("/api/rules/:id", (req, res) => {
    const { id } = req.params;
    db.prepare("DELETE FROM rules WHERE id = ?").run(id);
    res.json({ success: true });
});

app.post("/api/ai/test", async (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "Message is required" });

    try {
        // Check rules first
        const rules = db.prepare("SELECT * FROM rules").all() as any[];
        const matchedRule = rules.find(r => {
            const keywords = r.keyword.split(',').map((k: string) => k.trim().toLowerCase());
            return keywords.some((k: string) => message.toLowerCase().includes(k));
        });

        if (matchedRule) {
            return res.json({ response: `[RULE MATCHED: ${matchedRule.keyword}]\n${matchedRule.response}` });
        }

        const companyName = db.prepare("SELECT value FROM settings WHERE key = 'company_name'").get()?.value || "GrowWell Management";
        const companyDesc = db.prepare("SELECT value FROM settings WHERE key = 'company_description'").get()?.value || "";
        const companyPhone = db.prepare("SELECT value FROM settings WHERE key = 'company_phone'").get()?.value || "";
        const companyWebsite = db.prepare("SELECT value FROM settings WHERE key = 'company_website'").get()?.value || "";
        const companyHours = db.prepare("SELECT value FROM settings WHERE key = 'company_working_hours'").get()?.value || "";
        const companyServices = db.prepare("SELECT value FROM settings WHERE key = 'company_services'").get()?.value || "";
        const aiTone = db.prepare("SELECT value FROM settings WHERE key = 'ai_tone'").get()?.value || "Professional";
        const aiLang = db.prepare("SELECT value FROM settings WHERE key = 'ai_language'").get()?.value || "Hinglish";
        const systemPrompt = db.prepare("SELECT value FROM settings WHERE key = 'system_prompt'").get()?.value || "";

        // Fetch global rules to act as a knowledge base for the AI
        const globalRules = db.prepare("SELECT keyword, response FROM rules WHERE context_name IS NULL OR context_name = ''").all() as any[];
        const knowledgeBase = globalRules.map(r => `- When asked about "${r.keyword}", you can use this information: ${r.response}`).join('\n');

        // Prioritize the key provided by the user in settings
        const dbApiKey = db.prepare("SELECT value FROM settings WHERE key = 'gemini_api_key'").get()?.value;
        const apiKey = dbApiKey || process.env.GEMINI_API_KEY || process.env.API_KEY || "AIzaSyDzSSRjxmtmCjZiBdNYynoJ5E1XACUhzsA";
        
        if (!apiKey) return res.status(500).json({ error: "Gemini API Key missing. Please check your AI Configuration." });

        const ai = new GoogleGenAI({ apiKey });
        const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: [
                {
                    role: 'user',
                    parts: [{ text: `System Instruction: ${systemPrompt}. 
                    
                    Business Context:
                    - Company: ${companyName}
                    - About: ${companyDesc}
                    - Services: ${companyServices}
                    - Contact: ${companyPhone}
                    - Website: ${companyWebsite}
                    - Hours: ${companyHours}
                    - Tone: ${aiTone}
                    - Language: ${aiLang}
                    
                    Instructions:
                    - You must respond in ${aiLang}.
                    - Maintain a ${aiTone} tone.
                    - Be helpful, engaging, and conversational.
                    - Use the Knowledge Base provided above to answer questions.
                    - If the user's intent matches a Knowledge Base rule, use that specific information.
                    - If you are unsure, politely ask for more details or provide the contact information.

                    Knowledge Base (Chatbot Rules):
                    ${knowledgeBase || "No specific rules defined."}

                    Booking Rules:
                    - If the user wants to book a call/meeting, extract their name, date, and time. 
                    - If you confirm a booking, start your response with "BOOKING_CONFIRMED: [Name] | [Date] | [Time] | [Summary]".
                    
                    User: ${message}` }]
                }
            ]
        });

        res.json({ response: response.text });
    } catch (error: any) {
        console.error("Test AI Error:", error);
        res.status(500).json({ error: error.message });
    }
});

app.get("/api/customers", (req, res) => {
    const customers = db.prepare(`
        SELECT DISTINCT customer_number, 
        (SELECT content FROM chat_history WHERE customer_number = ch.customer_number ORDER BY timestamp DESC LIMIT 1) as last_message,
        (SELECT timestamp FROM chat_history WHERE customer_number = ch.customer_number ORDER BY timestamp DESC LIMIT 1) as last_timestamp,
        EXISTS(SELECT 1 FROM ai_disabled_customers WHERE customer_number = ch.customer_number) as ai_disabled
        FROM chat_history ch
        ORDER BY last_timestamp DESC
    `).all();
    res.json(customers);
});

app.post("/api/customers/toggle-ai", (req, res) => {
    const { customer_number, disabled } = req.body;
    if (disabled) {
        db.prepare("INSERT OR IGNORE INTO ai_disabled_customers (customer_number) VALUES (?)").run(customer_number);
    } else {
        db.prepare("DELETE FROM ai_disabled_customers WHERE customer_number = ?").run(customer_number);
    }
    res.json({ success: true });
});

app.get("/api/customers/:number/history", (req, res) => {
    const history = db.prepare("SELECT * FROM chat_history WHERE customer_number = ? ORDER BY timestamp ASC").all(req.params.number);
    res.json(history);
});

async function startServer() {
    console.log(`Starting server in ${process.env.NODE_ENV || 'development'} mode...`);
    
    if (process.env.NODE_ENV !== "production") {
        const vite = await createViteServer({
            server: { middlewareMode: true },
            appType: "spa",
        });
        app.use(vite.middlewares);
    } else {
        const distPath = path.join(__dirname, "dist");
        if (fs.existsSync(distPath)) {
            app.use(express.static(distPath));
            app.get("*", (req, res) => {
                res.sendFile(path.join(distPath, "index.html"));
            });
        } else {
            console.warn("Production mode enabled but 'dist' folder not found. Falling back to Vite middleware if possible.");
            // In some environments, we might want to fallback or just error out.
            // For now, let's just log it.
        }
    }

    const server = app.listen(PORT, "0.0.0.0", () => {
        console.log(`Server running on http://localhost:${PORT}`);
        connectToWhatsApp().catch(err => {
            console.error("Failed to connect to WhatsApp:", err);
        });
    });

    server.on('error', (e: any) => {
        if (e.code === 'EADDRINUSE') {
            console.error(`❌ Error: Port ${PORT} is already in use.`);
            console.error(`👉 Please close any other running instances of this app or other programs using port ${PORT}.`);
            process.exit(1);
        } else {
            console.error("Server error:", e);
        }
    });
}

startServer();
