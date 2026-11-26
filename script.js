/* ==========================================================================
   SMARTZONE — INTERAKTIV O'YINLAR PLATFORMASI (ASOSIY JAVASCRIPT MANTIG'I)
   ========================================================================== */

// ==========================================
// 1. OVOZ EFFEKTLARI TIZIMI (WEB AUDIO API)
// Tashqi MP3 fayllarsiz toza sintezlangan ovozlar
// ==========================================
class SoundManager {
    constructor() {
        this.enabled = JSON.parse(localStorage.getItem('smartzone_sound') ?? 'true');
        this.ctx = null;
    }

    initContext() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioCtx();
        }
        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
    }

    playTone(freq, type, duration, startTime = 0, vol = 0.15) {
        if (!this.enabled) return;
        this.initContext();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime + startTime);

        gain.gain.setValueAtTime(vol, this.ctx.currentTime + startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + startTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(this.ctx.currentTime + startTime);
        osc.stop(this.ctx.currentTime + startTime + duration);
    }

    playClick() {
        this.playTone(600, 'sine', 0.08, 0, 0.1);
    }

    playStart() {
        this.playTone(440, 'triangle', 0.15, 0, 0.15);
        this.playTone(554, 'triangle', 0.15, 0.12, 0.15);
        this.playTone(659, 'triangle', 0.25, 0.24, 0.18);
    }

    playCorrect() {
        this.playTone(523.25, 'sine', 0.15, 0, 0.18);     // C5
        this.playTone(659.25, 'sine', 0.15, 0.1, 0.18);   // E5
        this.playTone(783.99, 'sine', 0.3, 0.2, 0.2);     // G5
    }

    playWrong() {
        this.playTone(300, 'triangle', 0.18, 0, 0.15);
        this.playTone(230, 'triangle', 0.28, 0.15, 0.15);
    }

    playTickWarning() {
        this.playTone(880, 'sine', 0.09, 0, 0.12);
    }

    playTimeUp() {
        this.playTone(320, 'sawtooth', 0.2, 0, 0.12);
        this.playTone(220, 'sawtooth', 0.4, 0.18, 0.12);
    }

    playWin() {
        const notes = [523.25, 659.25, 783.99, 1046.50];
        notes.forEach((n, idx) => {
            this.playTone(n, 'triangle', 0.25, idx * 0.12, 0.2);
        });
    }

    toggle() {
        this.enabled = !this.enabled;
        localStorage.setItem('smartzone_sound', JSON.stringify(this.enabled));
        if (this.enabled) this.playClick();
        return this.enabled;
    }
}

const sound = new SoundManager();

// ==========================================
// 2. FOYDALANUVCHI PROFILI VA LOCALSTORAGE
// ==========================================
const defaultProfile = {
    username: "Aqlli O'yinchi",
    xp: 0,
    highScore: 0,
    gamesPlayed: 0,
    totalCorrect: 0
};

let userProfile = JSON.parse(localStorage.getItem('smartzone_profile')) || { ...defaultProfile };

function saveProfile() {
    localStorage.setItem('smartzone_profile', JSON.stringify(userProfile));
    updateProfileUI();
}

function calculateLevel(xp) {
    // Har bir level uchun 200 XP kerak
    return Math.floor(xp / 200) + 1;
}

function getLevelRankName(level) {
    if (level < 3) return "Boshlovchi";
    if (level < 6) return "Izlanuvchi";
    if (level < 10) return "Mantiq Ustasi";
    if (level < 15) return "Intellektual Ekspert";
    return "Daho (Grandmaster)";
}

// ==========================================
// 3. YORDAMCHI FUNKSIYALAR (TASODIFIY GENERATORLAR)
// ==========================================
const randInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
const shuffleArr = (arr) => [...arr].sort(() => Math.random() - 0.5);

function makeUniqueOptions(correctVal, generatorFn, count = 4) {
    const set = new Set([String(correctVal)]);
    let safety = 0;
    while (set.size < count && safety < 50) {
        set.add(String(generatorFn()));
        safety++;
    }
    return shuffleArr([...set]);
}

// ==========================================
// 4. 16 TA HAQIQIY MINI-O'YINLAR BAZASI VA DINAMIK SAVOL GENERATORI
// ==========================================
const GAMES_DB = [
    // --- 6-9 YOSH TOIFASI (4 TA O'YIN) ---
    {
        id: 'kids_colors',
        age: '6-9',
        title: 'Rang va Shakl Ovchisi',
        icon: '🎨',
        badgeColor: 'bg-soft-pink',
        desc: "Shakllar va ranglar ketma-ketligidagi yashirin qonuniyatni toping!",
        generateQuestion: (step) => {
            const patterns = [
                { seq: '🔴 🔵 🔴 🔵 🔴 ❓', ans: '🔵', opts: ['🔵', '🟢', '🟡', '🟣'], hint: "Qizil va ko'k doiralar navbatma-navbat kelmoqda." },
                { seq: '🔺 🔺 🟨 🔺 🔺 ❓', ans: '🟨', opts: ['🟨', '🔺', '🟢', '🔵'], hint: "Ikkita uchburchakdan keyin bitta kvadrat keladi." },
                { seq: '🍎 🍌 🍇 🍎 🍌 ❓', ans: '🍇', opts: ['🍇', '🍎', '🍉', '🍌'], hint: "Olma, banan, uzum — xuddi shu tartibni davom ettiring." },
                { seq: '⭐ 🌙 ⭐ 🌙 ⭐ ❓', ans: '🌙', opts: ['🌙', '☀️', '⭐', '☁️'], hint: "Yulduzchadan keyin har doim oy chiqadi." },
                { seq: '🐶 🐱 🐭 🐶 🐱 ❓', ans: '🐭', opts: ['🐭', '🐶', '🐰', '🦊'], hint: "Kuchuk, mushuk va sichqoncha ketma-ketligi." },
                { seq: '🟩 🟨 🟦 🟩 🟨 ❓', ans: '🟦', opts: ['🟦', '🟩', '🟥', '🟨'], hint: "Yashil, sariq va ko'k ranglar takrorlanmoqda." }
            ];
            const item = patterns[(step + randInt(0, patterns.length - 1)) % patterns.length];
            return {
                text: "So'roq belgisi o'rniga qaysi shakl keladi?",
                visual: `<div class="visual-emoji-display">${item.seq}</div>`,
                options: shuffleArr(item.opts),
                answer: item.ans,
                hint: item.hint
            };
        }
    },
    {
        id: 'kids_fruit_math',
        age: '6-9',
        title: 'Mevali Matematika',
        icon: '🍎',
        badgeColor: 'bg-soft-pink',
        desc: "Quvnoq mevalar yordamida qo'shish va ayirish misollarini yeching!",
        generateQuestion: (step) => {
            const a = randInt(2, 8 + step);
            const b = randInt(1, 7 + step);
            const isAdd = Math.random() > 0.35;
            if (isAdd) {
                const ans = a + b;
                return {
                    text: `Savatda ${a} ta olma 🍎 bor edi. Yana ${b} ta olma qo'shildi. Jami nechta bo'ldi?`,
                    visual: `<div class="visual-emoji-display">${'🍎'.repeat(Math.min(a, 5))} + ${'🍎'.repeat(Math.min(b, 5))}</div>`,
                    options: makeUniqueOptions(ans, () => randInt(Math.max(1, ans - 4), ans + 5)),
                    answer: String(ans),
                    hint: `${a} soniga ${b} ni qo'shib sanang.`
                };
            } else {
                const total = a + b;
                const ans = a;
                return {
                    text: `Daraxtda ${total} ta nok 🍐 bor edi. ${b} tasini uzib olishdi. Nechta qoldi?`,
                    visual: `<div class="visual-emoji-display">🍐 (${total} - ${b})</div>`,
                    options: makeUniqueOptions(ans, () => randInt(1, total + 2)),
                    answer: String(ans),
                    hint: `${total} dan ${b} ni ayiring.`
                };
            }
        }
    },
    {
        id: 'kids_odd_one',
        age: '6-9',
        title: 'Ortiqchasini Top',
        icon: '🔍',
        badgeColor: 'bg-soft-pink',
        desc: "To'rtta narsadan qaysi biri bu guruhga umuman mos kelmaydi?",
        generateQuestion: (step) => {
            const groups = [
                { q: "Qaysi biri meva EMAS?", opts: ['🍎 Olma', '🍌 Banan', '🥕 Sabzi', '🍇 Uzum'], ans: '🥕 Sabzi', hint: "Sabzi yer ostida o'sadigan sabzavot." },
                { q: "Qaysi biri ucha olmaydi?", opts: ['🦅 Burgut', '🦋 Kapalak', '🐢 Toshbaqa', '🐝 Asalari'], ans: '🐢 Toshbaqa', hint: "Uning qanotlari yo'q va u juda sekin yuradi." },
                { q: "Qaysi biri suvda yashaydi?", opts: ['🐬 Delfin', '🦁 Sher', '🐘 Fil', '🦒 Jirafa'], ans: '🐬 Delfin', hint: "U okean va dengizlarda suzadi." },
                { q: "Qaysi biri transport EMAS?", opts: ['🚗 Mashina', '✈️ Samolyot', '🚲 Velosiped', '🎸 Gitara'], ans: '🎸 Gitara', hint: "Gitara — musiqa asbobi." },
                { q: "Qaysi biri qishga xos?", opts: ['⛄ Qorbobo', '🏖️ Plyaj', '🍉 Tarvuz', '🌻 Kungaboqar'], ans: '⛄ Qorbobo', hint: "U faqat qor yog'ganda yasaladi." },
                { q: "Qaysi biri juft son?", opts: ['3', '7', '8', '5'], ans: '8', hint: "Bu sonni ikkiga teng bo'lish mumkin." }
            ];
            const item = groups[(step + randInt(0, groups.length - 1)) % groups.length];
            return {
                text: item.q,
                visual: '',
                options: shuffleArr(item.opts),
                answer: item.ans,
                hint: item.hint
            };
        }
    },
    {
        id: 'kids_memory_count',
        age: '6-9',
        title: 'Diqqatli Ko\'zlar',
        icon: '👀',
        badgeColor: 'bg-soft-pink',
        desc: "Berilgan emojilar orasidan so'ralgan belgi necha marta qatnashganini toping!",
        generateQuestion: (step) => {
            const emojis = ['🚀', '🌟', '🎈', '🍀', '💎'];
            const target = emojis[randInt(0, emojis.length - 1)];
            const pool = [];
            let count = 0;
            const totalItems = 10 + Math.min(step * 2, 8);
            for (let i = 0; i < totalItems; i++) {
                const pick = emojis[randInt(0, emojis.length - 1)];
                if (pick === target) count++;
                pool.push(pick);
            }
            if (count === 0) {
                pool[0] = target;
                count = 1;
            }
            return {
                text: `Quyidagi qatorda nechta ${target} belgisi bor?`,
                visual: `<div class="visual-emoji-display" style="font-size:2.1rem; letter-spacing:4px;">${pool.join(' ')}</div>`,
                options: makeUniqueOptions(count, () => randInt(1, 7)),
                answer: String(count),
                hint: `Chapdan o'ngga barmoq bilan bittalab ${target} belgisini sanang.`
            };
        }
    },

    // --- 9-14 YOSH TOIFASI (4 TA O'YIN) ---
    {
        id: 'jr_fast_math',
        age: '9-14',
        title: 'Tezkor Arifmetika',
        icon: '⚡',
        badgeColor: 'bg-soft-blue',
        desc: "Ko'paytirish, bo'lish va aralash amallarni soniyalar ichida hisoblang!",
        generateQuestion: (step) => {
            const a = randInt(4, 12 + step * 2);
            const b = randInt(3, 9 + step);
            const c = randInt(2, 15);
            const ans = a * b + c;
            return {
                text: `Ifodaning qiymatini toping: (${a} × ${b}) + ${c} = ?`,
                visual: `<div class="visual-code-box fs-3">${a} × ${b} + ${c}</div>`,
                options: makeUniqueOptions(ans, () => ans + randInt(-12, 12)),
                answer: String(ans),
                hint: `Avval ${a} ni ${b} ga ko'paytiring (${a * b}), so'ng ${c} ni qo'shing.`
            };
        }
    },
    {
        id: 'jr_number_seq',
        age: '9-14',
        title: 'Raqamlar Zanjiri',
        icon: '🔢',
        badgeColor: 'bg-soft-blue',
        desc: "Sonlar ketma-ketligidagi mantiqiy qadamni aniqlang va keyingi sonni toping.",
        generateQuestion: (step) => {
            const start = randInt(2, 15);
            const diff = randInt(3, 7 + step);
            const mode = step % 2;
            if (mode === 0) {
                // Arifmetik progressiya
                const seq = [start, start + diff, start + diff * 2, start + diff * 3];
                const ans = start + diff * 4;
                return {
                    text: "Keyingi sonni toping:",
                    visual: `<div class="visual-code-box fs-3">${seq.join(', ')}, ?</div>`,
                    options: makeUniqueOptions(ans, () => ans + randInt(-8, 10)),
                    answer: String(ans),
                    hint: `Har bir keyingi son oldingisidan ${diff} taga katta.`
                };
            } else {
                // Geometrik (2 ga ko'paytirish)
                const s = randInt(2, 5);
                const seq = [s, s * 2, s * 4, s * 8];
                const ans = s * 16;
                return {
                    text: "Ketma-ketlikni davom ettiring:",
                    visual: `<div class="visual-code-box fs-3">${seq.join(', ')}, ?</div>`,
                    options: makeUniqueOptions(ans, () => ans + randInt(-15, 20)),
                    answer: String(ans),
                    hint: "Har bir son 2 barobar ortib bormoqda."
                };
            }
        }
    },
    {
        id: 'jr_stroop',
        age: '9-14',
        title: 'Stroop Rang Sinovi',
        icon: '🌈',
        badgeColor: 'bg-soft-blue',
        desc: "So'zning o'zini emas, balki u yozilgan RANGNI toping! Miyani chalg'ituvchi mashq.",
        generateQuestion: () => {
            const colors = [
                { name: 'QIZIL', css: '#ef4444', label: 'Qizil rangda' },
                { name: 'YASHIL', css: '#10b981', label: 'Yashil rangda' },
                { name: "KO'K", css: '#3b82f6', label: "Ko'k rangda" },
                { name: 'SARIQ', css: '#eab308', label: 'Sariq rangda' }
            ];
            const wordObj = colors[randInt(0, colors.length - 1)];
            let inkObj = colors[randInt(0, colors.length - 1)];
            while (inkObj.name === wordObj.name) {
                inkObj = colors[randInt(0, colors.length - 1)];
            }
            return {
                text: "So'zni o'qimang! Matn QAYSI RANGDA yozilgan?",
                visual: `<div class="p-3 bg-dark rounded-4 d-inline-block"><span style="color:${inkObj.css}; font-size:2.6rem; font-weight:900;">${wordObj.name}</span></div>`,
                options: colors.map(c => c.label),
                answer: inkObj.label,
                hint: `So'z "${wordObj.name}" deb yozilgan, lekin harflarning bo'yog'iga qarang.`
            };
        }
    },
    {
        id: 'jr_logic_riddle',
        age: '9-14',
        title: 'Mantiqiy Jumboqlar',
        icon: '🧩',
        badgeColor: 'bg-soft-blue',
        desc: "Zukkolik va mantiqiy tahlilni talab qiluvchi qiziqarli savollar.",
        generateQuestion: (step) => {
            const riddles = [
                { q: "3 ta mushuk 3 ta sichqonni 3 daqiqada tutadi. 100 ta mushuk 100 ta sichqonni necha daqiqada tutadi?", ans: "3 daqiqada", opts: ["3 daqiqada", "100 daqiqada", "30 daqiqada", "1 daqiqada"], hint: "Har bir mushuk o'z sichqonini parallel ravishda 3 daqiqada tutadi." },
                { q: "Yugurish musobaqasida siz 2-o'rindagi ishtirokchini quvib o'tdingiz. Hozir nechanchi o'rindasiz?", ans: "2-o'rinda", opts: ["2-o'rinda", "1-o'rinda", "3-o'rinda", "Oxirgi o'rinda"], hint: "Siz 1-o'rindagini emas, 2-o'rindagini ortda qoldirdingiz." },
                { q: "Bir oilada 5 ta o'g'il bor. Har bir o'g'ilning 1 tadan singlisi bor. Oilada jami nechta farzand bor?", ans: "6 ta", opts: ["6 ta", "10 ta", "5 ta", "7 ta"], hint: "Barcha o'g'illar uchun singil bitta umumiy qiz!" },
                { q: "Soat 3:15 bo'lganda, soat va minut millari orasidagi burchak taxminan qanday bo'ladi?", ans: "O'tkir (7.5°)", opts: ["O'tkir (7.5°)", "To'g'ri (90°)", "O'tmas (120°)", "Yoyiq (180°)"], hint: "Minut mili 3 da turadi, soat mili esa 3 dan biroz pastga siljigan." },
                { q: "Qaysi oyda 28 kun bor?", ans: "Barcha oylarda", opts: ["Barcha oylarda", "Faqat Fevralda", "Faqat Martda", "Hech birida"], hint: "Har bir oy kamida 28 kundan iborat!" }
            ];
            const item = riddles[(step + randInt(0, riddles.length - 1)) % riddles.length];
            return {
                text: item.q,
                visual: '',
                options: shuffleArr(item.opts),
                answer: item.ans,
                hint: item.hint
            };
        }
    },

    // --- 14-19 YOSH TOIFASI (4 TA O'YIN) ---
    {
        id: 'teen_code_logic',
        age: '14-19',
        title: 'Kod Mantiqi (JS/Python)',
        icon: '💻',
        badgeColor: 'bg-soft-purple',
        desc: "Dasturlash shartlari (if/else, sikl) qanday natija qaytarishini aniqlang!",
        generateQuestion: (step) => {
            const x = randInt(3, 12 + step);
            const y = randInt(2, 8);
            const res = (x % 2 === 0) ? (x * y) : (x + y * 2);
            const codeSnippet = `let x = ${x}, y = ${y};\nif (x % 2 === 0) {\n  return x * y;\n} else {\n  return x + y * 2;\n}`;
            return {
                text: "Ushbu kod bajarilganda qanday qiymat qaytadi?",
                visual: `<pre class="visual-code-box">${codeSnippet}</pre>`,
                options: makeUniqueOptions(res, () => res + randInt(-10, 15)),
                answer: String(res),
                hint: `${x} soni juft bo'lsa x*y, toq bo'lsa x + y*2 hisoblanadi.`
            };
        }
    },
    {
        id: 'teen_binary',
        age: '14-19',
        title: 'Binary (0 va 1) Shifri',
        icon: '🤖',
        badgeColor: 'bg-soft-purple',
        desc: "Kompyuter tilidagi ikkilik (Binary) kodni o'nlik sanoq sistemasiga o'giring.",
        generateQuestion: (step) => {
            const num = randInt(5, 15 + step * 3);
            const bin = num.toString(2);
            return {
                text: "Ushbu ikkilik (Binary) son o'nlik sistemada nechaga teng?",
                visual: `<div class="visual-code-box fs-2 tracking-widest">${bin}<sub>(2)</sub></div>`,
                options: makeUniqueOptions(num, () => randInt(3, 35)),
                answer: String(num),
                hint: "O'ngdan chapga qarab 1, 2, 4, 8, 16 darajalarini 1 turgan joylarda qo'shib chiqing."
            };
        }
    },
    {
        id: 'teen_algebra',
        age: '14-19',
        title: 'Tenglamalar Dueli',
        icon: '📐',
        badgeColor: 'bg-soft-purple',
        desc: "Noma'lum X o'zgaruvchisini tezkor hisob-kitob orqali toping.",
        generateQuestion: (step) => {
            const x = randInt(3, 14 + step);
            const a = randInt(2, 6);
            const b = randInt(4, 20);
            const rightSide = a * x + b;
            return {
                text: "Tenglamadan X ning qiymatini toping:",
                visual: `<div class="visual-code-box fs-3">${a}x + ${b} = ${rightSide}</div>`,
                options: makeUniqueOptions(x, () => x + randInt(-5, 6)),
                answer: String(x),
                hint: `${rightSide} dan ${b} ni ayiring va natijani ${a} ga bo'ling.`
            };
        }
    },
    {
        id: 'teen_matrix_pattern',
        age: '14-19',
        title: 'Darajalar va Kvadratlar',
        icon: '🧠',
        badgeColor: 'bg-soft-purple',
        desc: "Sonlarning kvadratlari va kublariga asoslangan mantiqiy qatorni yeching.",
        generateQuestion: (step) => {
            const offset = randInt(1, 5);
            const base = randInt(2, 5 + step);
            // n^2 + offset ketma-ketligi
            const seq = [
                Math.pow(base, 2) + offset,
                Math.pow(base + 1, 2) + offset,
                Math.pow(base + 2, 2) + offset
            ];
            const ans = Math.pow(base + 3, 2) + offset;
            return {
                text: "Murakkab ketma-ketlikdagi keyingi sonni toping:",
                visual: `<div class="visual-code-box fs-3">${seq.join(', ')}, ?</div>`,
                options: makeUniqueOptions(ans, () => ans + randInt(-12, 15)),
                answer: String(ans),
                hint: `Har bir son kvadratlar qatoriga (${base}², ${base+1}², ${base+2}²) +${offset} qo'shilishidan hosil bo'lgan.`
            };
        }
    },

    // --- 19+ YOSH TOIFASI (4 TA O'YIN) ---
    {
        id: 'adult_deduction',
        age: '19+',
        title: 'Deduksiya va Sillogizm',
        icon: '🕵️',
        badgeColor: 'bg-soft-slate',
        desc: "Berilgan mantiqiy asoslardan faqat bitta 100% to'g'ri xulosani chiqaring.",
        generateQuestion: (step) => {
            const cases = [
                {
                    premise: "Barcha dasturchilar kofe ichadi. Ba'zi shaxmatchilar dasturchi.",
                    ans: "Ba'zi shaxmatchilar kofe ichadi",
                    opts: ["Ba'zi shaxmatchilar kofe ichadi", "Barcha shaxmatchilar kofe ichadi", "Hech bir kofe ichuvchi shaxmatchi emas", "Barcha kofe ichuvchilar dasturchi"],
                    hint: "Dasturchi bo'lgan shaxmatchilar avtomatik ravishda kofe ichuvchilar to'plamiga kiradi."
                },
                {
                    premise: "Agar yomg'ir yog'sa, ko'chalar ho'l bo'ladi. Ko'chalar quruq.",
                    ans: "Yomg'ir yog'magan",
                    opts: ["Yomg'ir yog'magan", "Yomg'ir yog'gan", "Shamol esmoqda", "Aniq xulosa yo'q"],
                    hint: "Modus Tollens qoidasi: Agar P -> Q bo'lsa va Q yolg'on bo'lsa, demak P ham yolg'on."
                },
                {
                    premise: "Anvar Sardordan baland, lekin Boburdan past. Jasur esa Boburdan baland.",
                    ans: "Eng pasti — Sardor",
                    opts: ["Eng pasti — Sardor", "Eng balandi — Bobur", "Anvar Jasurdan baland", "Sardor Boburdan baland"],
                    hint: "Bo'y o'sish tartibi: Sardor < Anvar < Bobur < Jasur."
                },
                {
                    premise: "Hech bir A — B emas. Barcha C lar — A dir.",
                    ans: "Hech bir C — B emas",
                    opts: ["Hech bir C — B emas", "Ba'zi C lar — B", "Barcha B lar — C", "Aniq emas"],
                    hint: "C to'plami to'liq A ning ichida joylashgan, A esa B bilan umuman kesishmaydi."
                }
            ];
            const item = cases[(step + randInt(0, cases.length - 1)) % cases.length];
            return {
                text: "Qaysi xulosa mantiqan mutlaqo to'g'ri?",
                visual: `<div class="alert alert-secondary fw-semibold mb-0">"${item.premise}"</div>`,
                options: shuffleArr(item.opts),
                answer: item.ans,
                hint: item.hint
            };
        }
    },
    {
        id: 'adult_cipher',
        age: '19+',
        title: 'Sezar Shifri (Kripto)',
        icon: '🔐',
        badgeColor: 'bg-soft-slate',
        desc: "Alifbo bo'yicha harflarni siljitish orqali shifrlangan so'zni oching!",
        generateQuestion: (step) => {
            const words = ['MANTIQ', 'ZAKOVAT', 'STRATEGIYA', 'ALGORITM', 'DAHO', 'KODLASH'];
            const word = words[(step + randInt(0, words.length - 1)) % words.length];
            const shift = randInt(1, 3);
            const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
            const encoded = word.split('').map(ch => {
                const idx = alpha.indexOf(ch);
                return idx === -1 ? ch : alpha[(idx + shift) % alpha.length];
            }).join('');

            const fakeWords = words.filter(w => w !== word).slice(0, 3);
            return {
                text: `Har bir harf alifboda +${shift} ta oldinga surilgan. Asl so'zni toping:`,
                visual: `<div class="visual-code-box fs-2 tracking-widest">${encoded} (Siljish: +${shift})</div>`,
                options: shuffleArr([word, ...fakeWords]),
                answer: word,
                hint: `Birinchi harf '${encoded[0]}' dan alifboda ${shift} ta orqaga qayting.`
            };
        }
    },
    {
        id: 'adult_finance_percent',
        age: '19+',
        title: 'Moliya va Foiz Mantiqi',
        icon: '📈',
        badgeColor: 'bg-soft-slate',
        desc: "Investitsiya, chegirmalar va foiz o'zgarishlarini tez va aniq hisoblang.",
        generateQuestion: () => {
            const scenarios = [
                {
                    q: "Mahsulot narxi avval 20% ga oshirildi, keyin yangi narx 20% ga tushirildi. Dastlabki narx qanday o'zgardi?",
                    ans: "4% ga kamaydi",
                    opts: ["4% ga kamaydi", "O'zgarmadi (0%)", "4% ga oshdi", "2% ga kamaydi"],
                    hint: "100 so'm deb oling: 100 + 20% = 120. 120 ning 20% i = 24. 120 - 24 = 96."
                },
                {
                    q: "1 000 000 so'm yillik 10% murakkab foiz (ustama) bilan 2 yilga qo'yilsa, jami summa qancha bo'ladi?",
                    ans: "1 210 000 so'm",
                    opts: ["1 210 000 so'm", "1 200 000 so'm", "1 100 000 so'm", "1 250 000 so'm"],
                    hint: "1-yil: 1.1 mln. 2-yil: 1.1 mln + uning 10% i (110 ming) = 1.21 mln."
                },
                {
                    q: "Agar 5 ta mashina 5 ta detalni 5 minutda ishlab chiqarsa, 100 ta mashina 100 ta detalni necha minutda tayyorlaydi?",
                    ans: "5 minutda",
                    opts: ["5 minutda", "100 minutda", "20 minutda", "50 minutda"],
                    hint: "1 ta mashina 1 ta detalni 5 minutda tayyorlaydi."
                },
                {
                    q: "Kitob narxi 60 000 so'm va yana o'z narxining yarmiga teng. Kitob necha so'm turadi?",
                    ans: "120 000 so'm",
                    opts: ["120 000 so'm", "90 000 so'm", "150 000 so'm", "100 000 so'm"],
                    hint: "X = 60 000 + 0.5X tenglamasini yeching."
                }
            ];
            const item = scenarios[randInt(0, scenarios.length - 1)];
            return {
                text: item.q,
                visual: '',
                options: shuffleArr(item.opts),
                answer: item.ans,
                hint: item.hint
            };
        }
    },
    {
        id: 'adult_pro_matrix',
        age: '19+',
        title: 'Pro Raqamlar Matritsasi',
        icon: '👑',
        badgeColor: 'bg-soft-slate',
        desc: "3x3 jadvaldagi qator va ustunlar orasidagi yashirin matematik bog'liqlikni toping.",
        generateQuestion: () => {
            const r1a = randInt(2, 6), r1b = randInt(3, 7);
            const r2a = randInt(4, 8), r2b = randInt(2, 6);
            const r3a = randInt(3, 9), r3b = randInt(4, 8);
            // Qoida: (A * B) - 1 = C
            const c1 = r1a * r1b - 1;
            const c2 = r2a * r2b - 1;
            const ans = r3a * r3b - 1;

            const matrixHtml = `
                <div class="visual-code-box text-center fs-4">
                    <div>[ ${r1a} &nbsp;|&nbsp; ${r1b} &nbsp;|&nbsp; ${c1} ]</div>
                    <div>[ ${r2a} &nbsp;|&nbsp; ${r2b} &nbsp;|&nbsp; ${c2} ]</div>
                    <div class="text-warning">[ ${r3a} &nbsp;|&nbsp; ${r3b} &nbsp;|&nbsp; ? ]</div>
                </div>
            `;
            return {
                text: "Har bir qatordagi qonuniyatni topib, '?' o'rnidagi sonni aniqlang:",
                visual: matrixHtml,
                options: makeUniqueOptions(ans, () => ans + randInt(-10, 12)),
                answer: String(ans),
                hint: "Birinchi ikki sonni bir-biriga ko'paytirib, natijadan 1 ni ayiring."
            };
        }
    }
];

// ==========================================
// 5. O'YIN HOLATI (GAME ENGINE STATE)
// ==========================================
let gameState = {
    selectedGame: null,
    isDailyChallenge: false,
    timePerQuestion: 25,
    totalQuestions: 6,
    currentIndex: 0,
    score: 0,
    correctCount: 0,
    combo: 0,
    timerInterval: null,
    timeLeft: 25,
    currentQuestionObj: null,
    isAnswered: false
};

// Bootstrap Modal obyektlari
let setupModal, playModal, resultModal;

// ==========================================
// 6. DOM YUKLANGANDA ISHGA TUSHUVCHI KODLAR
// ==========================================
document.addEventListener('DOMContentLoaded', () => {
    setupModal = new bootstrap.Modal(document.getElementById('gameSetupModal'));
    playModal = new bootstrap.Modal(document.getElementById('gamePlayModal'));
    resultModal = new bootstrap.Modal(document.getElementById('gameResultModal'));

    updateSoundButtonUI();
    updateProfileUI();
    renderGamesCatalog('all');
    renderLeaderboard();
    bindGlobalEvents();
});

function bindGlobalEvents() {
    // Ovozni yoqish/o'chirish
    document.getElementById('soundToggleBtn').addEventListener('click', () => {
        sound.toggle();
        updateSoundButtonUI();
    });

    // Barcha click-sound tugmalariga ovoz ulash
    document.body.addEventListener('click', (e) => {
        if (e.target.closest('.click-sound')) {
            sound.playClick();
        }
    });

    // Yosh toifasi kartalarini bosganda katalogga o'tish va filtrlash
    document.querySelectorAll('.select-age-btn, .age-card').forEach(el => {
        el.addEventListener('click', (e) => {
            const age = el.getAttribute('data-age');
            if (!age) return;
            sound.playClick();
            filterCatalogByAge(age);
            document.getElementById('gamesCatalogContainer').scrollIntoView({ behavior: 'smooth' });
        });
    });

    // Katalog filter tugmalari
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const filter = btn.getAttribute('data-filter');
            filterCatalogByAge(filter);
        });
    });

    // Hero tasodifiy o'yin tugmasi
    document.getElementById('heroQuickPlayBtn').addEventListener('click', () => {
        const randomGame = GAMES_DB[randInt(0, GAMES_DB.length - 1)];
        openGameSetup(randomGame.id);
    });

    // Kunlik challenge tugmasi
    document.getElementById('startDailyChallengeBtn').addEventListener('click', () => {
        startDailyChallenge();
    });

    // Vaqt variantlarini tanlash (20, 25, 30, 35 soniya)
    document.querySelectorAll('.time-choice-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.time-choice-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            gameState.timePerQuestion = parseInt(btn.getAttribute('data-time'), 10);
        });
    });

    // O'yinni modaldan boshlash
    document.getElementById('launchGameBtn').addEventListener('click', () => {
        setupModal.hide();
        startGameSession(gameState.selectedGame, gameState.timePerQuestion, false);
    });

    // Hint (Yordam) tugmasi
    document.getElementById('hintBtn').addEventListener('click', () => {
        const hintBox = document.getElementById('hintBox');
        if (hintBox.classList.contains('d-none') && gameState.currentQuestionObj) {
            document.getElementById('hintText').textContent = gameState.currentQuestionObj.hint;
            hintBox.classList.remove('d-none');
        }
    });

    // O'yindan muddatidan oldin chiqish
    document.getElementById('quitGameBtn').addEventListener('click', () => {
        clearInterval(gameState.timerInterval);
        playModal.hide();
    });

    // Yana o'ynash tugmasi
    document.getElementById('playAgainBtn').addEventListener('click', () => {
        resultModal.hide();
        if (gameState.isDailyChallenge) {
            startDailyChallenge();
        } else {
            startGameSession(gameState.selectedGame, gameState.timePerQuestion, false);
        }
    });

    // Ismni o'zgartirish tugmasi
    document.getElementById('editNameBtn').addEventListener('click', () => {
        const newName = prompt("Yangi ismingizni kiriting:", userProfile.username);
        if (newName && newName.trim().length >= 2) {
            userProfile.username = newName.trim().slice(0, 22);
            saveProfile();
            renderLeaderboard();
        }
    });
}

function updateSoundButtonUI() {
    const btn = document.getElementById('soundToggleBtn');
    const icon = document.getElementById('soundIcon');
    if (sound.enabled) {
        btn.classList.remove('muted');
        icon.className = 'bi bi-volume-up-fill';
    } else {
        btn.classList.add('muted');
        icon.className = 'bi bi-volume-mute-fill';
    }
}

// ==========================================
// 7. O'YINLAR KATALOGINI CHIZISH VA FILTRLASH
// ==========================================
function filterCatalogByAge(ageFilter) {
    document.querySelectorAll('.filter-btn').forEach(b => {
        b.classList.toggle('active', b.getAttribute('data-filter') === ageFilter);
    });

    const titleEl = document.getElementById('selectedCategoryTitle');
    const descEl = document.getElementById('selectedCategoryDesc');

    const titles = {
        'all': ["Barcha Mashhur O'yinlar (16 ta)", "Istalgan yosh toifasidagi o'yinni tanlab o'ynashingiz mumkin"],
        '6-9': ["6–9 yosh: Kichik Kashfiyotchilar", "Ranglar, shakllar va qiziqarli mantiqiy mashqlar"],
        '9-14': ["9–14 yosh: Yosh Mantiqchilar", "Tezkor arifmetika, sonlar zanjiri va diqqat sinovlari"],
        '14-19': ["14–19 yosh: Kod va Strategiya", "Dasturlash mantiqi, binary kod va tenglamalar"],
        '19+': ["19+ yosh: Intellektual Pro", "Kattalar uchun deduksiya, shifrlash va matritsa jumboqlari"]
    };

    titleEl.textContent = titles[ageFilter][0];
    descEl.textContent = titles[ageFilter][1];

    renderGamesCatalog(ageFilter);
}

function renderGamesCatalog(filter) {
    const grid = document.getElementById('gamesGrid');
    const filtered = filter === 'all' ? GAMES_DB : GAMES_DB.filter(g => g.age === filter);

    grid.innerHTML = filtered.map(game => `
        <div class="col-md-6 col-lg-3">
            <div class="game-item-card">
                <div class="d-flex justify-content-between align-items-start">
                    <div class="game-card-icon ${game.badgeColor}">${game.icon}</div>
                    <span class="badge bg-light text-dark border rounded-pill px-2 py-1">${game.age} yosh</span>
                </div>
                <h5 class="fw-bold mb-2">${game.title}</h5>
                <p class="text-muted small mb-4 flex-grow-1">${game.desc}</p>
                <button class="btn btn-outline-primary w-100 rounded-pill fw-bold play-card-btn click-sound" data-id="${game.id}">
                    <i class="bi bi-play-fill me-1"></i> O'ynash
                </button>
            </div>
        </div>
    `).join('');

    grid.querySelectorAll('.play-card-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            openGameSetup(btn.getAttribute('data-id'));
        });
    });
}

// ==========================================
// 8. O'YIN SOZLAMALARI VA SESSIYANI BOSHLASH
// ==========================================
function openGameSetup(gameId) {
    const game = GAMES_DB.find(g => g.id === gameId);
    if (!game) return;

    gameState.selectedGame = game;
    document.getElementById('setupAgeBadge').textContent = `${game.age} yosh toifasi`;
    document.getElementById('setupGameIcon').textContent = game.icon;
    document.getElementById('setupGameTitle').textContent = game.title;
    document.getElementById('setupGameDesc').textContent = game.desc;

    setupModal.show();
}

function startDailyChallenge() {
    gameState.selectedGame = null;
    startGameSession(null, 25, true);
}

function startGameSession(gameObj, timeLimit, isDaily) {
    sound.playStart();
    gameState.isDailyChallenge = isDaily;
    gameState.timePerQuestion = timeLimit;
    gameState.totalQuestions = isDaily ? 7 : 6;
    gameState.currentIndex = 0;
    gameState.score = 0;
    gameState.correctCount = 0;
    gameState.combo = 0;

    updateArenaHeader();
    playModal.show();
    loadNextQuestion();
}

function updateArenaHeader() {
    document.getElementById('arenaProgress').textContent = `Savol: ${gameState.currentIndex + 1} / ${gameState.totalQuestions}`;
    document.getElementById('arenaCombo').textContent = `🔥 Combo: x${Math.max(1, gameState.combo)}`;
    document.getElementById('arenaScore').textContent = gameState.score;
}

function loadNextQuestion() {
    if (gameState.currentIndex >= gameState.totalQuestions) {
        finishGameSession();
        return;
    }

    gameState.isAnswered = false;
    updateArenaHeader();

    // Hint va Feedbackni yashirish
    document.getElementById('hintBox').classList.add('d-none');
    const feedback = document.getElementById('feedbackBanner');
    feedback.classList.add('d-none');

    // Savol generatsiya qilish (Kunlik challenge bo'lsa har safar har xil o'yindan oladi)
    const activeGame = gameState.isDailyChallenge
        ? GAMES_DB[(gameState.currentIndex * 2 + randInt(0, 3)) % GAMES_DB.length]
        : gameState.selectedGame;

    document.getElementById('arenaGameName').textContent = gameState.isDailyChallenge
        ? `⚡ Kunlik Challenge: ${activeGame.title}`
        : `${activeGame.icon} ${activeGame.title}`;

    const qObj = activeGame.generateQuestion(gameState.currentIndex);
    gameState.currentQuestionObj = qObj;

    // Animatsiyani qayta ishga tushirish
    const qContainer = document.getElementById('questionContainer');
    qContainer.classList.remove('question-enter');
    void qContainer.offsetWidth; // reflow
    qContainer.classList.add('question-enter');

    document.getElementById('questionVisual').innerHTML = qObj.visual || '';
    document.getElementById('questionText').textContent = qObj.text;

    const optionsGrid = document.getElementById('optionsGrid');
    optionsGrid.innerHTML = qObj.options.map(opt => `
        <div class="col-md-6">
            <button type="button" class="option-btn" data-val="${escapeHtml(opt)}">${opt}</button>
        </div>
    `).join('');

    optionsGrid.querySelectorAll('.option-btn').forEach(btn => {
        btn.addEventListener('click', () => handleAnswerSubmit(btn));
    });

    startQuestionTimer();
}

function escapeHtml(str) {
    return String(str).replace(/"/g, '&quot;');
}

// ==========================================
// 9. COUNTDOWN TIMER TIZIMI (20/25/30/35 SONIYA)
// ==========================================
function startQuestionTimer() {
    clearInterval(gameState.timerInterval);
    gameState.timeLeft = gameState.timePerQuestion;
    updateTimerUI();

    gameState.timerInterval = setInterval(() => {
        gameState.timeLeft--;
        updateTimerUI();

        // Oxirgi 5 soniyada ogohlantiruvchi ovoz
        if (gameState.timeLeft <= 5 && gameState.timeLeft > 0) {
            sound.playTickWarning();
        }

        if (gameState.timeLeft <= 0) {
            clearInterval(gameState.timerInterval);
            handleTimeExpired();
        }
    }, 1000);
}

function updateTimerUI() {
    const display = document.getElementById('timerDisplay');
    const pill = document.getElementById('timerPill');
    const bar = document.getElementById('timerProgressBar');

    display.textContent = gameState.timeLeft;
    const pct = (gameState.timeLeft / gameState.timePerQuestion) * 100;
    bar.style.width = `${pct}%`;

    pill.classList.remove('warning', 'danger');
    bar.classList.remove('bg-success', 'bg-warning', 'bg-danger');

    if (gameState.timeLeft <= 5) {
        pill.classList.add('danger');
        bar.classList.add('bg-danger');
    } else if (gameState.timeLeft <= Math.ceil(gameState.timePerQuestion * 0.4)) {
        pill.classList.add('warning');
        bar.classList.add('bg-warning');
    } else {
        bar.classList.add('bg-success');
    }
}

// ==========================================
// 10. JAVOBNI TEKSHIRISH VA BALL HISOBLASH
// ==========================================
function handleAnswerSubmit(selectedBtn) {
    if (gameState.isAnswered) return;
    gameState.isAnswered = true;
    clearInterval(gameState.timerInterval);

    const userAns = selectedBtn.textContent.trim();
    const correctAns = String(gameState.currentQuestionObj.answer).trim();
    const allBtns = document.querySelectorAll('.option-btn');
    allBtns.forEach(b => b.disabled = true);

    const feedback = document.getElementById('feedbackBanner');
    feedback.classList.remove('d-none', 'text-success', 'text-danger');

    if (userAns === correctAns) {
        sound.playCorrect();
        selectedBtn.classList.add('correct');

        gameState.correctCount++;
        gameState.combo++;

        // Ball hisoblash: Asosiy 100 + Tezlik bonusi + Combo bonusi
        const speedBonus = gameState.timeLeft * 4;
        const comboBonus = (gameState.combo - 1) * 25;
        const earned = 100 + speedBonus + comboBonus;
        gameState.score += earned;

        feedback.classList.add('text-success');
        feedback.innerHTML = `✅ Barakalla! +${earned} ball (Tezlik bonusi: +${speedBonus})`;

        // Kichik konfetti effekti
        if (typeof confetti === 'function') {
            confetti({ particleCount: 35, spread: 55, origin: { y: 0.7 } });
        }
    } else {
        sound.playWrong();
        selectedBtn.classList.add('wrong');
        gameState.combo = 0;

        // To'g'ri javobni ko'rsatish
        allBtns.forEach(b => {
            if (b.textContent.trim() === correctAns) {
                b.classList.add('correct');
            }
        });

        feedback.classList.add('text-danger');
        feedback.innerHTML = `❌ Noto'g'ri! To'g'ri javob: <u>${correctAns}</u>`;
    }

    updateArenaHeader();

    setTimeout(() => {
        gameState.currentIndex++;
        loadNextQuestion();
    }, 1500);
}

function handleTimeExpired() {
    if (gameState.isAnswered) return;
    gameState.isAnswered = true;
    sound.playTimeUp();
    gameState.combo = 0;

    const correctAns = String(gameState.currentQuestionObj.answer).trim();
    document.querySelectorAll('.option-btn').forEach(b => {
        b.disabled = true;
        if (b.textContent.trim() === correctAns) {
            b.classList.add('correct');
        }
    });

    const feedback = document.getElementById('feedbackBanner');
    feedback.classList.remove('d-none', 'text-success');
    feedback.classList.add('text-danger');
    feedback.innerHTML = `⏰ Vaqt tugadi! To'g'ri javob: <u>${correctAns}</u>`;

    setTimeout(() => {
        gameState.currentIndex++;
        loadNextQuestion();
    }, 1600);
}

// ==========================================
// 11. O'YIN YAKUNI VA NATIJALARNI SAQLASH
// ==========================================
function finishGameSession() {
    playModal.hide();

    const oldLevel = calculateLevel(userProfile.xp);
    const multiplier = gameState.isDailyChallenge ? 2 : 1;
    const earnedXp = Math.round((gameState.score / 5) * multiplier) + (gameState.correctCount * 15);

    userProfile.xp += earnedXp;
    userProfile.gamesPlayed += 1;
    userProfile.totalCorrect += gameState.correctCount;
    if (gameState.score > userProfile.highScore) {
        userProfile.highScore = gameState.score;
    }

    const newLevel = calculateLevel(userProfile.xp);
    saveProfile();
    renderLeaderboard();

    // Motivatsion xabar tanlash
    const accuracy = gameState.correctCount / gameState.totalQuestions;
    let title = "Ajoyib Harakat!";
    let motivation = "Yana bir urinish — siz bundan ham yaxshiroq natija qila olasiz!";
    let emoji = "🎯";

    if (accuracy >= 0.8) {
        sound.playWin();
        title = "Fantastik G'alaba!";
        motivation = "Zo'r! Miyangiz bugun juda yuqori tezlikda va aniq ishladi!";
        emoji = "🏆";
        if (typeof confetti === 'function') {
            confetti({ particleCount: 110, spread: 80, origin: { y: 0.6 } });
        }
    } else if (accuracy >= 0.5) {
        sound.playWin();
        title = "Yaxshi Natija!";
        motivation = "Mantiqiy fikrlashingiz tobora kuchayib bormoqda. Davom eting!";
        emoji = "🌟";
    }

    document.getElementById('resultEmoji').textContent = emoji;
    document.getElementById('resultTitle').textContent = title;
    document.getElementById('resultMotivation').textContent = motivation;
    document.getElementById('finalCorrectDisplay').textContent = `${gameState.correctCount}/${gameState.totalQuestions}`;
    document.getElementById('finalXpDisplay').textContent = `+${earnedXp} XP`;

    // Level oshganini tekshirish
    const levelAlert = document.getElementById('levelUpAlert');
    if (newLevel > oldLevel) {
        levelAlert.textContent = `🎉 TABRIKLAYMIZ! Siz yangi Level ${newLevel} (${getLevelRankName(newLevel)}) darajasiga chiqdingiz!`;
        levelAlert.classList.remove('d-none');
    } else {
        levelAlert.classList.add('d-none');
    }

    // Ball count-up animatsiyasi
    animateCountUp('finalScoreDisplay', 0, gameState.score, 900);

    resultModal.show();
}

function animateCountUp(elementId, start, end, duration) {
    const el = document.getElementById(elementId);
    const startTime = performance.now();
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const currentVal = Math.floor(start + (end - start) * progress);
        el.textContent = currentVal;
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    requestAnimationFrame(update);
}

// ==========================================
// 12. PROFIL VA REYTING JADVALINI YANGILASH
// ==========================================
function updateProfileUI() {
    const level = calculateLevel(userProfile.xp);
    const rank = getLevelRankName(level);
    const currentLevelXp = userProfile.xp % 200;
    const progressPct = (currentLevelXp / 200) * 100;

    document.getElementById('navLevel').textContent = `Level ${level}`;
    document.getElementById('navXp').textContent = `${userProfile.xp} XP`;

    document.getElementById('profileUsername').textContent = userProfile.username;
    document.getElementById('profileLevelBadge').textContent = `Level ${level} — ${rank}`;
    document.getElementById('profileXpText').textContent = `${currentLevelXp} / 200 XP`;
    document.getElementById('xpProgressBar').style.width = `${progressPct}%`;

    document.getElementById('statHighScore').textContent = userProfile.highScore;
    document.getElementById('statGamesPlayed').textContent = userProfile.gamesPlayed;
    document.getElementById('statTotalCorrect').textContent = userProfile.totalCorrect;
}

function renderLeaderboard() {
    const mockPlayers = [
        { name: "Azizbek Daho", xp: 1850, isUser: false },
        { name: "Madina Logic", xp: 1420, isUser: false },
        { name: "Sardor CodeMaster", xp: 980, isUser: false },
        { name: "Nilufar IQ", xp: 540, isUser: false },
        { name: `${userProfile.username} (Siz)`, xp: userProfile.xp, isUser: true }
    ];

    mockPlayers.sort((a, b) => b.xp - a.xp);

    const tbody = document.getElementById('leaderboardBody');
    tbody.innerHTML = mockPlayers.map((p, index) => {
        const lvl = calculateLevel(p.xp);
        const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `${index + 1}`;
        const rowClass = p.isUser ? 'table-primary fw-bold' : '';
        return `
            <tr class="${rowClass}">
                <td>${medal}</td>
                <td>${p.name}</td>
                <td><span class="badge bg-secondary-subtle text-dark rounded-pill">Level ${lvl}</span></td>
                <td class="text-end fw-bold text-primary">${p.xp} XP</td>
            </tr>
        `;
    }).join('');
}