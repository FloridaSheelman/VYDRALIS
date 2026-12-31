window.escapeHtml = window.escapeHtml || function(value) { return String(value ?? "").replace(/[&<>"\']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "\'": "&#39;" })[char]); };
(() => {
  const escapeHtml = window.escapeHtml;
  const cfg = window.VYDRALIS_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const configured = /^https:\/\/.+\.supabase\.co$/.test(cfg.SUPABASE_URL || "") && (cfg.SUPABASE_ANON_KEY || "").length > 20 && !String(cfg.SUPABASE_URL).includes("YOUR-PROJECT");
  const dict = {
    en:{navPlatform:"Platform",navRoadmap:"Roadmap",navAbout:"About",signIn:"Sign in",getStarted:"Get started",eyebrow:"A NEW INTELLIGENCE PLATFORM",heroTitle:"Intelligence<br><em>without borders.</em>",heroLead:"One connected platform for thinking, creating, learning and building — designed for a multilingual world.",createAccount:"Create your account",explorePlatform:"Explore the platform",builtForEveryone:"Built for everyone",languagesLine:"Global vision · Multilingual by design",platformTitle:"A platform with a bigger picture.",platformLead:"A modular foundation built to bring powerful capabilities into one coherent experience.",foundation:"FOUNDATION",planned:"PLANNED",coreDesc:"The platform layer: identity, secure access, user workspace and the foundation for future modules.",brainDesc:"Reasoning, planning and intelligent task orchestration.",memoryDesc:"Private, user-controlled context and long-term recall.",languageDesc:"A multilingual experience with a roadmap toward 100+ languages.",voiceDesc:"Speech, image and video understanding capabilities.",coderDesc:"A development workspace for software, games and tools.",creatorDesc:"Creative workflows for visual and digital content.",agentDesc:"Controlled multi-step agents for real-world workflows.",roadmapTitle:"Built in stages.<br><em>Designed for scale.</em>",roadmapLead:"We are laying the secure foundation first. Intelligence modules will be introduced only when they are genuinely implemented and tested.",stageOne:"Platform foundation",stageOneStatus:"IN PROGRESS",comingNext:"UP NEXT",moreModules:"Memory · Language · Voice · Vision · Coder · Creator · Agent",ctaTitle:"The foundation<br>starts here.",ctaLead:"Create an account and be part of the platform as it takes shape.",joinEarly:"Join the early access",footerNote:"A platform in development.",foundationStatus:"FOUNDATION BUILD"},
    ru:{navPlatform:"Платформа",navRoadmap:"План",navAbout:"О проекте",signIn:"Войти",getStarted:"Начать",eyebrow:"НОВАЯ ИНТЕЛЛЕКТУАЛЬНАЯ ПЛАТФОРМА",heroTitle:"Интеллект<br><em>без границ.</em>",heroLead:"Единая платформа для мышления, творчества, обучения и разработки — для многоязычного мира.",createAccount:"Создать аккаунт",explorePlatform:"Изучить платформу",builtForEveryone:"Создана для всех",languagesLine:"Глобальное видение · Мультиязычность",platformTitle:"Платформа с большим замыслом.",platformLead:"Модульная основа, объединяющая возможности в единую экосистему.",foundation:"ОСНОВА",planned:"В ПЛАНАХ",coreDesc:"Слой платформы: учётные записи, защищённый доступ, рабочее пространство и основа будущих модулей.",brainDesc:"Рассуждение, планирование и интеллектуальная координация задач.",memoryDesc:"Приватный контекст пользователя и долговременная память.",languageDesc:"Мультиязычная система с целью поддержки более 100 языков.",voiceDesc:"Работа с речью, изображениями и видео.",coderDesc:"Среда разработки программ, игр и инструментов.",creatorDesc:"Инструменты создания визуального и цифрового контента.",agentDesc:"Управляемые агенты для выполнения многоэтапных задач.",roadmapTitle:"Поэтапная разработка.<br><em>Масштабная цель.</em>",roadmapLead:"Сначала создаётся защищённая основа. Интеллектуальные модули появятся только после реальной реализации и тестирования.",stageOne:"Основа платформы",stageOneStatus:"В РАЗРАБОТКЕ",comingNext:"СЛЕДУЮЩИЙ ЭТАП",moreModules:"Память · Языки · Голос · Зрение · Кодер · Творчество · Агент",ctaTitle:"Создание основы<br>начинается здесь.",ctaLead:"Создайте аккаунт и следите за развитием платформы.",joinEarly:"Получить ранний доступ",footerNote:"Платформа в разработке.",foundationStatus:"РАЗРАБОТКА ОСНОВЫ"},
    tg:{navPlatform:"Платформа",navRoadmap:"Нақша",navAbout:"Дар бораи мо",signIn:"Ворид шудан",getStarted:"Оғоз кардан",eyebrow:"ПЛАТФОРМАИ НАВИ ЗЕҲНӢ",heroTitle:"Зеҳн<br><em>бе марз.</em>",heroLead:"Платформаи ягона барои андеша, эҷод, омӯзиш ва таҳия — барои ҷаҳони бисёрзабона.",createAccount:"Ҳисоб эҷод кунед",explorePlatform:"Омӯхтани платформа",builtForEveryone:"Барои ҳама сохта шудааст",languagesLine:"Диди ҷаҳонӣ · Бисёрзабона",platformTitle:"Платформа бо ҳадафи бузург.",platformLead:"Асоси модулӣ барои муттаҳид кардани имкониятҳо дар як муҳит.",foundation:"АСОС",planned:"ДАР НАҚША",coreDesc:"Қабати платформа: ҳисобҳо, дастрасии бехатар ва муҳити корбар.",brainDesc:"Фикрронӣ, банақшагирӣ ва идоракунии вазифаҳо.",memoryDesc:"Хотираи хусусӣ ва контексти идорашавандаи корбар.",languageDesc:"Платформаи бисёрзабона бо ҳадафи дастгирии зиёда аз 100 забон.",voiceDesc:"Кор бо овоз, тасвир ва видео.",coderDesc:"Муҳити таҳияи нармафзор, бозиҳо ва абзорҳо.",creatorDesc:"Воситаҳои эҷоди муҳтавои рақамӣ.",agentDesc:"Агентҳои идорашаванда барои вазифаҳои бисёрмарҳила.",roadmapTitle:"Марҳила ба марҳила.<br><em>Барои рушди калон.</em>",roadmapLead:"Аввал асоси бехатар сохта мешавад. Модулҳо танҳо пас аз татбиқ ва санҷиши воқеӣ илова мешаванд.",stageOne:"Асоси платформа",stageOneStatus:"ДАР РАВАНД",comingNext:"ҚАДАМИ НАВБАТӢ",moreModules:"Хотира · Забон · Овоз · Биноӣ · Кодер · Эҷод · Агент",ctaTitle:"Сохтани асос<br>аз ҳамин ҷо оғоз мешавад.",ctaLead:"Ҳисоб эҷод кунед ва рушди платформаро пайгирӣ намоед.",joinEarly:"Дастрасии пешакӣ",footerNote:"Платформа дар ҳоли таҳия.",foundationStatus:"СОХТАНИ АСОС"}
    ,es:{navPlatform:"Plataforma",navRoadmap:"Hoja de ruta",navAbout:"Acerca de",signIn:"Iniciar sesión",getStarted:"Comenzar",eyebrow:"UNA NUEVA PLATAFORMA INTELIGENTE",heroTitle:"Inteligencia<br><em>sin fronteras.</em>",heroLead:"Una plataforma unificada para pensar, crear, aprender y desarrollar en un mundo multilingüe.",createAccount:"Crear cuenta",explorePlatform:"Explorar la plataforma",builtForEveryone:"Creada para todos",languagesLine:"Visión global · Multilingüe",platformTitle:"Una plataforma con una gran visión.",platformLead:"Una base modular que reúne capacidades en un ecosistema.",foundation:"FUNDACIÓN",planned:"PLANIFICADO",coreDesc:"Capa de plataforma: cuentas, acceso seguro, espacio de trabajo y base para futuros módulos.",brainDesc:"Razonamiento, planificación y coordinación inteligente de tareas.",memoryDesc:"Contexto privado del usuario y memoria a largo plazo.",languageDesc:"Experiencia multilingüe con una hoja de ruta hacia más de 100 idiomas.",voiceDesc:"Interacción con voz, imágenes y vídeo.",coderDesc:"Entorno para desarrollar software, juegos y herramientas.",creatorDesc:"Herramientas para crear contenido visual y digital.",agentDesc:"Agentes controlados para ejecutar tareas de varios pasos.",roadmapTitle:"Desarrollo por etapas.<br><em>Una meta ambiciosa.</em>",roadmapLead:"Primero se construye una base segura. Los módulos inteligentes llegarán solo después de implementarse y probarse de verdad.",stageOne:"Fundación de la plataforma",stageOneStatus:"EN DESARROLLO",comingNext:"SIGUIENTE ETAPA",moreModules:"Memoria · Idiomas · Voz · Visión · Código · Creación · Agente",ctaTitle:"La construcción de la base<br>comienza aquí.",ctaLead:"Crea una cuenta y sigue el desarrollo de la plataforma.",joinEarly:"Obtener acceso anticipado",footerNote:"Plataforma en desarrollo.",foundationStatus:"FUNDACIÓN EN DESARROLLO"},
    fr:{navPlatform:"Plateforme",navRoadmap:"Feuille de route",navAbout:"À propos",signIn:"Se connecter",getStarted:"Commencer",eyebrow:"UNE NOUVELLE PLATEFORME INTELLIGENTE",heroTitle:"L’intelligence<br><em>sans frontières.</em>",heroLead:"Une plateforme unifiée pour réfléchir, créer, apprendre et développer dans un monde multilingue.",createAccount:"Créer un compte",explorePlatform:"Explorer la plateforme",builtForEveryone:"Conçue pour tous",languagesLine:"Vision mondiale · Multilingue",platformTitle:"Une plateforme porteuse d’une grande ambition.",platformLead:"Une base modulaire qui réunit les capacités dans un écosystème.",foundation:"FONDATION",planned:"PRÉVU",coreDesc:"Couche de plateforme : comptes, accès sécurisé, espace de travail et base des futurs modules.",brainDesc:"Raisonnement, planification et coordination intelligente des tâches.",memoryDesc:"Contexte privé de l’utilisateur et mémoire à long terme.",languageDesc:"Expérience multilingue avec un objectif à terme de plus de 100 langues.",voiceDesc:"Interaction avec la voix, les images et la vidéo.",coderDesc:"Environnement de développement de logiciels, jeux et outils.",creatorDesc:"Outils de création de contenu visuel et numérique.",agentDesc:"Agents contrôlés pour exécuter des tâches en plusieurs étapes.",roadmapTitle:"Développement par étapes.<br><em>Une grande ambition.</em>",roadmapLead:"Une base sécurisée d’abord. Les modules intelligents seront ajoutés uniquement après une mise en œuvre et des tests réels.",stageOne:"Fondation de la plateforme",stageOneStatus:"EN COURS",comingNext:"PROCHAINE ÉTAPE",moreModules:"Mémoire · Langues · Voix · Vision · Code · Création · Agent",ctaTitle:"La construction de la base<br>commence ici.",ctaLead:"Créez un compte et suivez l’évolution de la plateforme.",joinEarly:"Obtenir un accès anticipé",footerNote:"Plateforme en développement.",foundationStatus:"FONDATION EN COURS"}
    ,de:{navPlatform:"Plattform",navRoadmap:"Roadmap",navAbout:"Über uns",signIn:"Anmelden",getStarted:"Loslegen",eyebrow:"EINE NEUE INTELLIGENTE PLATTFORM",heroTitle:"Intelligenz<br><em>ohne Grenzen.</em>",heroLead:"Eine einheitliche Plattform zum Denken, Gestalten, Lernen und Entwickeln in einer mehrsprachigen Welt.",createAccount:"Konto erstellen",explorePlatform:"Plattform entdecken",builtForEveryone:"Für alle entwickelt",languagesLine:"Globale Vision · Mehrsprachig",platformTitle:"Eine Plattform mit großer Vision.",platformLead:"Ein modulares Fundament vereint Fähigkeiten in einem Ökosystem.",foundation:"FUNDAMENT",planned:"GEPLANT",coreDesc:"Plattformebene: Konten, sicherer Zugriff, Arbeitsbereich und Grundlage für künftige Module.",brainDesc:"Schlussfolgern, Planung und intelligente Aufgabenkoordination.",memoryDesc:"Privater Benutzerkontext und Langzeitgedächtnis.",languageDesc:"Mehrsprachige Erfahrung mit dem Ziel von über 100 Sprachen.",voiceDesc:"Interaktion per Sprache, Bild und Video.",coderDesc:"Umgebung zur Entwicklung von Software, Spielen und Tools.",creatorDesc:"Werkzeuge zur Erstellung visueller und digitaler Inhalte.",agentDesc:"Kontrollierte Agenten für mehrstufige Aufgaben.",roadmapTitle:"Entwicklung in Etappen.<br><em>Ein großes Ziel.</em>",roadmapLead:"Zuerst entsteht ein sicheres Fundament. Intelligente Module folgen erst nach echter Implementierung und Prüfung.",stageOne:"Plattformfundament",stageOneStatus:"IN ENTWICKLUNG",comingNext:"ALS NÄCHSTES",moreModules:"Gedächtnis · Sprachen · Sprache · Vision · Code · Kreativstudio · Agent",ctaTitle:"Der Aufbau des Fundaments<br>beginnt hier.",ctaLead:"Erstelle ein Konto und verfolge die Entwicklung der Plattform.",joinEarly:"Frühzugang erhalten",footerNote:"Plattform in Entwicklung.",foundationStatus:"FUNDAMENT IN ENTWICKLUNG"},
    pt:{navPlatform:"Plataforma",navRoadmap:"Roteiro",navAbout:"Sobre",signIn:"Entrar",getStarted:"Começar",eyebrow:"UMA NOVA PLATAFORMA INTELIGENTE",heroTitle:"Inteligência<br><em>sem fronteiras.</em>",heroLead:"Uma plataforma unificada para pensar, criar, aprender e desenvolver em um mundo multilíngue.",createAccount:"Criar conta",explorePlatform:"Explorar a plataforma",builtForEveryone:"Feita para todos",languagesLine:"Visão global · Multilíngue",platformTitle:"Uma plataforma com uma grande visão.",platformLead:"Uma base modular reúne capacidades em um único ecossistema.",foundation:"FUNDAÇÃO",planned:"PLANEJADO",coreDesc:"Camada da plataforma: contas, acesso seguro, espaço de trabalho e base para módulos futuros.",brainDesc:"Raciocínio, planejamento e coordenação inteligente de tarefas.",memoryDesc:"Contexto privado do usuário e memória de longo prazo.",languageDesc:"Experiência multilíngue com meta de mais de 100 idiomas.",voiceDesc:"Interação por voz, imagens e vídeo.",coderDesc:"Ambiente para desenvolver software, jogos e ferramentas.",creatorDesc:"Ferramentas para criar conteúdo visual e digital.",agentDesc:"Agentes controlados para executar tarefas em várias etapas.",roadmapTitle:"Desenvolvimento por etapas.<br><em>Uma meta ambiciosa.</em>",roadmapLead:"Primeiro, uma base segura. Os módulos inteligentes só chegam depois de serem implementados e testados de verdade.",stageOne:"Fundação da plataforma",stageOneStatus:"EM DESENVOLVIMENTO",comingNext:"PRÓXIMA ETAPA",moreModules:"Memória · Idiomas · Voz · Visão · Código · Criação · Agente",ctaTitle:"A construção da base<br>começa aqui.",ctaLead:"Crie uma conta e acompanhe o desenvolvimento da plataforma.",joinEarly:"Obter acesso antecipado",footerNote:"Plataforma em desenvolvimento.",foundationStatus:"FUNDAÇÃO EM DESENVOLVIMENTO"},
    zh:{navPlatform:"平台",navRoadmap:"开发路线图",navAbout:"关于",signIn:"登录",getStarted:"开始使用",eyebrow:"全新的智能平台",heroTitle:"智能<br><em>无界。</em>",heroLead:"面向多语言世界的一体化平台，帮助用户思考、创作、学习和开发。",createAccount:"创建账户",explorePlatform:"探索平台",builtForEveryone:"为所有人打造",languagesLine:"全球愿景 · 多语言",platformTitle:"一个拥有宏大愿景的平台。",platformLead:"模块化基础架构，将多种能力整合到统一生态中。",foundation:"基础架构",planned:"计划中",coreDesc:"平台层：账户、安全访问、工作区以及未来模块的基础。",brainDesc:"推理、规划和智能任务协调。",memoryDesc:"用户私有上下文与长期记忆。",languageDesc:"多语言体验，目标逐步支持 100 多种语言。",voiceDesc:"语音、图像和视频交互。",coderDesc:"用于开发软件、游戏和工具的环境。",creatorDesc:"用于创建视觉和数字内容的工具。",agentDesc:"可控的多步骤任务执行代理。",roadmapTitle:"分阶段开发。<br><em>实现宏大目标。</em>",roadmapLead:"先建立安全可靠的基础。智能模块只有在真正实现并通过测试后才会推出。",stageOne:"平台基础架构",stageOneStatus:"开发中",comingNext:"下一阶段",moreModules:"记忆 · 语言 · 语音 · 视觉 · 编程 · 创作 · 智能代理",ctaTitle:"基础建设<br>从这里开始。",ctaLead:"创建账户，关注平台的开发进度。",joinEarly:"申请提前体验",footerNote:"平台正在开发中。",foundationStatus:"基础架构开发中"}
    ,tr:{navPlatform:"Platform",navRoadmap:"Yol haritası",navAbout:"Hakkında",signIn:"Giriş yap",getStarted:"Başla",eyebrow:"YENİ BİR AKILLI PLATFORM",heroTitle:"Sınırları<br><em>aşan zekâ.</em>",heroLead:"Çok dilli bir dünyada düşünmek, üretmek, öğrenmek ve geliştirmek için birleşik platform.",createAccount:"Hesap oluştur",explorePlatform:"Platformu keşfet",builtForEveryone:"Herkes için tasarlandı",languagesLine:"Küresel vizyon · Çok dilli",platformTitle:"Büyük bir vizyona sahip platform.",platformLead:"Modüler temel, yetenekleri tek bir ekosistemde birleştirir.",foundation:"TEMEL",planned:"PLANLANDI",coreDesc:"Platform katmanı: hesaplar, güvenli erişim, çalışma alanı ve gelecekteki modüller için temel.",brainDesc:"Akıl yürütme, planlama ve akıllı görev koordinasyonu.",memoryDesc:"Özel kullanıcı bağlamı ve uzun süreli bellek.",languageDesc:"100'den fazla dile ulaşmayı hedefleyen çok dilli deneyim.",voiceDesc:"Ses, görüntü ve video ile etkileşim.",coderDesc:"Yazılım, oyun ve araç geliştirme ortamı.",creatorDesc:"Görsel ve dijital içerik oluşturma araçları.",agentDesc:"Çok adımlı görevleri yürüten kontrollü ajanlar.",roadmapTitle:"Aşamalı geliştirme.<br><em>Büyük bir hedef.</em>",roadmapLead:"Önce güvenli bir temel kurulur. Akıllı modüller ancak gerçekten uygulanıp test edildikten sonra gelir.",stageOne:"Platform temeli",stageOneStatus:"GELİŞTİRİLİYOR",comingNext:"SIRADAKİ AŞAMA",moreModules:"Bellek · Diller · Ses · Görüntü · Kod · Yaratım · Ajan",ctaTitle:"Temelin oluşturulması<br>burada başlıyor.",ctaLead:"Bir hesap oluştur ve platformun gelişimini takip et.",joinEarly:"Erken erişim al",footerNote:"Platform geliştirme aşamasında.",foundationStatus:"TEMEL GELİŞTİRİLİYOR"},
    id:{navPlatform:"Platform",navRoadmap:"Peta jalan",navAbout:"Tentang",signIn:"Masuk",getStarted:"Mulai",eyebrow:"PLATFORM CERDAS BARU",heroTitle:"Kecerdasan<br><em>tanpa batas.</em>",heroLead:"Platform terpadu untuk berpikir, berkreasi, belajar, dan mengembangkan dalam dunia multibahasa.",createAccount:"Buat akun",explorePlatform:"Jelajahi platform",builtForEveryone:"Dibuat untuk semua orang",languagesLine:"Visi global · Multibahasa",platformTitle:"Platform dengan visi besar.",platformLead:"Fondasi modular menyatukan berbagai kemampuan dalam satu ekosistem.",foundation:"FONDASI",planned:"DIRANCANG",coreDesc:"Lapisan platform: akun, akses aman, ruang kerja, dan fondasi untuk modul mendatang.",brainDesc:"Penalaran, perencanaan, dan koordinasi tugas yang cerdas.",memoryDesc:"Konteks pribadi pengguna dan memori jangka panjang.",languageDesc:"Pengalaman multibahasa dengan target lebih dari 100 bahasa.",voiceDesc:"Interaksi melalui suara, gambar, dan video.",coderDesc:"Lingkungan untuk mengembangkan perangkat lunak, game, dan alat.",creatorDesc:"Alat untuk membuat konten visual dan digital.",agentDesc:"Agen terkontrol untuk menjalankan tugas bertahap.",roadmapTitle:"Pengembangan bertahap.<br><em>Tujuan besar.</em>",roadmapLead:"Bangun fondasi yang aman terlebih dahulu. Modul cerdas hadir setelah benar-benar diterapkan dan diuji.",stageOne:"Fondasi platform",stageOneStatus:"SEDANG DIKEMBANGKAN",comingNext:"TAHAP BERIKUTNYA",moreModules:"Memori · Bahasa · Suara · Visi · Kode · Kreasi · Agen",ctaTitle:"Pembangunan fondasi<br>dimulai di sini.",ctaLead:"Buat akun dan ikuti perkembangan platform.",joinEarly:"Dapatkan akses awal",footerNote:"Platform sedang dikembangkan.",foundationStatus:"FONDASI SEDANG DIKEMBANGKAN"}
    ,ja:{navPlatform:"プラットフォーム",navRoadmap:"ロードマップ",navAbout:"概要",signIn:"ログイン",getStarted:"始める",eyebrow:"新しいインテリジェントプラットフォーム",heroTitle:"知性に<br><em>境界はない。</em>",heroLead:"多言語の世界で考え、創造し、学び、開発するための統合プラットフォーム。",createAccount:"アカウントを作成",explorePlatform:"プラットフォームを見る",builtForEveryone:"すべての人のために",languagesLine:"グローバルなビジョン · 多言語対応",platformTitle:"大きなビジョンを持つプラットフォーム。",platformLead:"モジュール式の基盤で機能をひとつのエコシステムに統合します。",foundation:"基盤",planned:"予定",coreDesc:"アカウント、安全なアクセス、ワークスペース、将来のモジュールの基盤。",brainDesc:"推論、計画、タスクのインテリジェントな調整。",memoryDesc:"ユーザー専用コンテキストと長期メモリ。",languageDesc:"100以上の言語を目指す多言語体験。",voiceDesc:"音声、画像、動画による対話。",coderDesc:"ソフトウェア、ゲーム、ツールの開発環境。",creatorDesc:"ビジュアルおよびデジタルコンテンツの制作ツール。",agentDesc:"複数ステップのタスクを実行する制御されたエージェント。",roadmapTitle:"段階的な開発。<br><em>大きな目標。</em>",roadmapLead:"まず安全な基盤を構築します。インテリジェントなモジュールは実装とテストの完了後に提供します。",stageOne:"プラットフォーム基盤",stageOneStatus:"開発中",comingNext:"次の段階",moreModules:"メモリ · 言語 · 音声 · ビジョン · コード · クリエイター · エージェント",ctaTitle:"基盤の構築は<br>ここから始まります。",ctaLead:"アカウントを作成して開発の進捗を確認しましょう。",joinEarly:"早期アクセスを取得",footerNote:"プラットフォームは開発中です。",foundationStatus:"基盤を開発中"},
    ko:{navPlatform:"플랫폼",navRoadmap:"로드맵",navAbout:"소개",signIn:"로그인",getStarted:"시작하기",eyebrow:"새로운 지능형 플랫폼",heroTitle:"지능에는<br><em>경계가 없습니다.</em>",heroLead:"다국어 환경에서 사고하고, 창작하고, 배우고, 개발할 수 있는 통합 플랫폼입니다.",createAccount:"계정 만들기",explorePlatform:"플랫폼 둘러보기",builtForEveryone:"모두를 위해 제작",languagesLine:"글로벌 비전 · 다국어",platformTitle:"큰 비전을 가진 플랫폼.",platformLead:"모듈형 기반이 다양한 기능을 하나의 생태계로 통합합니다.",foundation:"기반",planned:"예정",coreDesc:"계정, 보안 액세스, 작업 공간 및 향후 모듈을 위한 플랫폼 계층.",brainDesc:"추론, 계획 및 지능형 작업 조정.",memoryDesc:"사용자 전용 컨텍스트와 장기 메모리.",languageDesc:"100개 이상의 언어를 목표로 하는 다국어 경험.",voiceDesc:"음성, 이미지 및 동영상 상호작용.",coderDesc:"소프트웨어, 게임 및 도구 개발 환경.",creatorDesc:"시각 및 디지털 콘텐츠 제작 도구.",agentDesc:"여러 단계의 작업을 수행하는 제어형 에이전트.",roadmapTitle:"단계별 개발.<br><em>큰 목표.</em>",roadmapLead:"먼저 안전한 기반을 구축합니다. 지능형 모듈은 실제 구현과 테스트가 끝난 뒤에 추가됩니다.",stageOne:"플랫폼 기반",stageOneStatus:"개발 중",comingNext:"다음 단계",moreModules:"메모리 · 언어 · 음성 · 비전 · 코드 · 크리에이터 · 에이전트",ctaTitle:"기반 구축이<br>여기서 시작됩니다.",ctaLead:"계정을 만들고 플랫폼 개발 과정을 확인하세요.",joinEarly:"얼리 액세스 받기",footerNote:"플랫폼 개발 중.",foundationStatus:"기반 개발 중"},
    hi:{navPlatform:"प्लेटफ़ॉर्म",navRoadmap:"रोडमैप",navAbout:"परिचय",signIn:"साइन इन",getStarted:"शुरू करें",eyebrow:"एक नया बुद्धिमान प्लेटफ़ॉर्म",heroTitle:"बुद्धिमत्ता<br><em>सीमाओं से परे।</em>",heroLead:"बहुभाषी दुनिया में सोचने, बनाने, सीखने और विकसित करने के लिए एक एकीकृत प्लेटफ़ॉर्म।",createAccount:"खाता बनाएँ",explorePlatform:"प्लेटफ़ॉर्म देखें",builtForEveryone:"सभी के लिए बनाया गया",languagesLine:"वैश्विक दृष्टि · बहुभाषी",platformTitle:"एक बड़े विज़न वाला प्लेटफ़ॉर्म।",platformLead:"मॉड्यूलर आधार क्षमताओं को एक ही इकोसिस्टम में जोड़ता है।",foundation:"आधार",planned:"योजनाबद्ध",coreDesc:"खाते, सुरक्षित पहुँच, कार्यक्षेत्र और भविष्य के मॉड्यूल के लिए प्लेटफ़ॉर्म परत।",brainDesc:"तर्क, योजना और बुद्धिमान कार्य समन्वय।",memoryDesc:"निजी उपयोगकर्ता संदर्भ और दीर्घकालिक मेमोरी।",languageDesc:"100 से अधिक भाषाओं के लक्ष्य वाला बहुभाषी अनुभव।",voiceDesc:"आवाज़, छवि और वीडियो के माध्यम से संवाद।",coderDesc:"सॉफ़्टवेयर, गेम और टूल विकसित करने का वातावरण।",creatorDesc:"दृश्य और डिजिटल सामग्री बनाने के उपकरण।",agentDesc:"कई चरणों वाले कार्य करने वाले नियंत्रित एजेंट।",roadmapTitle:"चरणबद्ध विकास।<br><em>एक बड़ा लक्ष्य।</em>",roadmapLead:"पहले सुरक्षित आधार बनाया जाता है। बुद्धिमान मॉड्यूल वास्तविक कार्यान्वयन और परीक्षण के बाद ही जोड़े जाएँगे।",stageOne:"प्लेटफ़ॉर्म का आधार",stageOneStatus:"विकास जारी",comingNext:"अगला चरण",moreModules:"मेमोरी · भाषाएँ · आवाज़ · विज़न · कोड · क्रिएटर · एजेंट",ctaTitle:"आधार का निर्माण<br>यहीं से शुरू होता है।",ctaLead:"खाता बनाएँ और प्लेटफ़ॉर्म की प्रगति देखें।",joinEarly:"अर्ली एक्सेस पाएँ",footerNote:"प्लेटफ़ॉर्म विकासाधीन है।",foundationStatus:"आधार का विकास जारी"},
    it:{navPlatform:"Piattaforma",navRoadmap:"Tabella di marcia",navAbout:"Informazioni",signIn:"Accedi",getStarted:"Inizia",eyebrow:"UNA NUOVA PIATTAFORMA INTELLIGENTE",heroTitle:"Intelligenza<br><em>senza confini.</em>",heroLead:"Una piattaforma unificata per pensare, creare, imparare e sviluppare in un mondo multilingue.",createAccount:"Crea account",explorePlatform:"Esplora la piattaforma",builtForEveryone:"Creata per tutti",languagesLine:"Visione globale · Multilingue",platformTitle:"Una piattaforma con una grande visione.",platformLead:"Una base modulare riunisce le capacità in un unico ecosistema.",foundation:"FONDAMENTA",planned:"PIANIFICATO",coreDesc:"Livello della piattaforma: account, accesso sicuro, area di lavoro e base per i moduli futuri.",brainDesc:"Ragionamento, pianificazione e coordinamento intelligente delle attività.",memoryDesc:"Contesto privato dell'utente e memoria a lungo termine.",languageDesc:"Esperienza multilingue con l'obiettivo di oltre 100 lingue.",voiceDesc:"Interazione tramite voce, immagini e video.",coderDesc:"Ambiente per sviluppare software, giochi e strumenti.",creatorDesc:"Strumenti per creare contenuti visivi e digitali.",agentDesc:"Agenti controllati per eseguire attività in più passaggi.",roadmapTitle:"Sviluppo per fasi.<br><em>Un obiettivo ambizioso.</em>",roadmapLead:"Prima si costruisce una base sicura. I moduli intelligenti arriveranno solo dopo un'implementazione e una verifica reali.",stageOne:"Fondamenta della piattaforma",stageOneStatus:"IN SVILUPPO",comingNext:"PROSSIMA FASE",moreModules:"Memoria · Lingue · Voce · Visione · Codice · Creatività · Agente",ctaTitle:"La costruzione delle fondamenta<br>inizia qui.",ctaLead:"Crea un account e segui lo sviluppo della piattaforma.",joinEarly:"Ottieni accesso anticipato",footerNote:"Piattaforma in sviluppo.",foundationStatus:"FONDAMENTA IN SVILUPPO"},
    nl:{navPlatform:"Platform",navRoadmap:"Roadmap",navAbout:"Over",signIn:"Inloggen",getStarted:"Aan de slag",eyebrow:"EEN NIEUW INTELLIGENT PLATFORM",heroTitle:"Intelligentie<br><em>zonder grenzen.</em>",heroLead:"Een geïntegreerd platform om te denken, creëren, leren en ontwikkelen in een meertalige wereld.",createAccount:"Account aanmaken",explorePlatform:"Platform verkennen",builtForEveryone:"Gemaakt voor iedereen",languagesLine:"Wereldwijde visie · Meertalig",platformTitle:"Een platform met een grote visie.",platformLead:"Een modulaire basis brengt mogelijkheden samen in één ecosysteem.",foundation:"FUNDAMENT",planned:"GEPLAND",coreDesc:"Platformlaag: accounts, veilige toegang, werkruimte en basis voor toekomstige modules.",brainDesc:"Redeneren, plannen en intelligente taakcoördinatie.",memoryDesc:"Privé gebruikerscontext en langetermijngeheugen.",languageDesc:"Meertalige ervaring met als doel meer dan 100 talen.",voiceDesc:"Interactie via spraak, afbeeldingen en video.",coderDesc:"Omgeving voor het ontwikkelen van software, games en tools.",creatorDesc:"Hulpmiddelen voor het maken van visuele en digitale content.",agentDesc:"Gecontroleerde agents voor meerstapstaken.",roadmapTitle:"Ontwikkeling in fases.<br><em>Een ambitieus doel.</em>",roadmapLead:"Eerst bouwen we een veilige basis. Intelligente modules volgen pas na echte implementatie en tests.",stageOne:"Platformfundament",stageOneStatus:"IN ONTWIKKELING",comingNext:"VOLGENDE FASE",moreModules:"Geheugen · Talen · Spraak · Visie · Code · Creatie · Agent",ctaTitle:"De bouw van het fundament<br>begint hier.",ctaLead:"Maak een account aan en volg de ontwikkeling van het platform.",joinEarly:"Vroege toegang aanvragen",footerNote:"Platform in ontwikkeling.",foundationStatus:"FUNDAMENT IN ONTWIKKELING"}
    ,ar:{navPlatform:"المنصة",navRoadmap:"خارطة الطريق",navAbout:"حول",signIn:"تسجيل الدخول",getStarted:"ابدأ الآن",eyebrow:"منصة ذكية جديدة",heroTitle:"ذكاء<br><em>بلا حدود.</em>",heroLead:"منصة موحدة للتفكير والإبداع والتعلم والتطوير في عالم متعدد اللغات.",createAccount:"إنشاء حساب",explorePlatform:"استكشف المنصة",builtForEveryone:"مصممة للجميع",languagesLine:"رؤية عالمية · متعددة اللغات",platformTitle:"منصة برؤية طموحة.",platformLead:"تجمع البنية المعيارية القدرات في منظومة واحدة.",foundation:"الأساس",planned:"مخطط",coreDesc:"طبقة المنصة: الحسابات والوصول الآمن ومساحة العمل وأساس الوحدات المستقبلية.",brainDesc:"الاستدلال والتخطيط والتنسيق الذكي للمهام.",memoryDesc:"سياق المستخدم الخاص والذاكرة طويلة الأمد.",languageDesc:"تجربة متعددة اللغات بهدف تجاوز 100 لغة.",voiceDesc:"التفاعل بالصوت والصور والفيديو.",coderDesc:"بيئة لتطوير البرامج والألعاب والأدوات.",creatorDesc:"أدوات لإنشاء المحتوى المرئي والرقمي.",agentDesc:"وكلاء مضبوطون لتنفيذ المهام متعددة الخطوات.",roadmapTitle:"تطوير على مراحل.<br><em>هدف طموح.</em>",roadmapLead:"نبني أساسًا آمنًا أولًا. لن تُطرح الوحدات الذكية إلا بعد تنفيذها واختبارها فعليًا.",stageOne:"أساس المنصة",stageOneStatus:"قيد التطوير",comingNext:"المرحلة التالية",moreModules:"الذاكرة · اللغات · الصوت · الرؤية · البرمجة · الإبداع · الوكلاء",ctaTitle:"يبدأ بناء الأساس<br>من هنا.",ctaLead:"أنشئ حسابًا وتابع تطور المنصة.",joinEarly:"احصل على وصول مبكر",footerNote:"المنصة قيد التطوير.",foundationStatus:"الأساس قيد التطوير"},
    he:{navPlatform:"הפלטפורמה",navRoadmap:"מפת דרכים",navAbout:"אודות",signIn:"התחברות",getStarted:"מתחילים",eyebrow:"פלטפורמה חכמה חדשה",heroTitle:"תבונה<br><em>ללא גבולות.</em>",heroLead:"פלטפורמה מאוחדת לחשיבה, יצירה, למידה ופיתוח בעולם רב־לשוני.",createAccount:"יצירת חשבון",explorePlatform:"לחקור את הפלטפורמה",builtForEveryone:"נבנתה עבור כולם",languagesLine:"חזון גלובלי · רב־לשוני",platformTitle:"פלטפורמה עם חזון גדול.",platformLead:"תשתית מודולרית מאחדת יכולות במערכת אקולוגית אחת.",foundation:"תשתית",planned:"בתכנון",coreDesc:"שכבת הפלטפורמה: חשבונות, גישה מאובטחת, סביבת עבודה ובסיס למודולים עתידיים.",brainDesc:"הסקה, תכנון ותיאום משימות חכם.",memoryDesc:"הקשר משתמש פרטי וזיכרון לטווח ארוך.",languageDesc:"חוויה רב־לשונית עם יעד של יותר מ-100 שפות.",voiceDesc:"אינטראקציה באמצעות קול, תמונות ווידאו.",coderDesc:"סביבה לפיתוח תוכנה, משחקים וכלים.",creatorDesc:"כלים ליצירת תוכן חזותי ודיגיטלי.",agentDesc:"סוכנים מבוקרים לביצוע משימות מרובות שלבים.",roadmapTitle:"פיתוח בשלבים.<br><em>מטרה שאפתנית.</em>",roadmapLead:"תחילה נבנה תשתית מאובטחת. מודולים חכמים יגיעו רק לאחר מימוש ובדיקות אמיתיים.",stageOne:"תשתית הפלטפורמה",stageOneStatus:"בפיתוח",comingNext:"השלב הבא",moreModules:"זיכרון · שפות · קול · ראייה · קוד · יצירה · סוכנים",ctaTitle:"בניית התשתית<br>מתחילה כאן.",ctaLead:"צור חשבון ועקוב אחר התפתחות הפלטפורמה.",joinEarly:"קבלת גישה מוקדמת",footerNote:"הפלטפורמה בפיתוח.",foundationStatus:"התשתית בפיתוח"}
  };
  let mode = "signup", session = null;
  const showToast = (msg, bad=false) => { const el=$("toast"); el.textContent=translateError(msg); el.classList.remove("hidden","bad"); if(bad)el.classList.add("bad"); setTimeout(()=>el.classList.add("hidden"),4200); };
  const api = async (path, options={}) => { const response=await fetch(cfg.SUPABASE_URL+path,{...options,headers:{"content-type":"application/json","apikey":cfg.SUPABASE_ANON_KEY,...(options.headers||{})}}); const data=await response.json().catch(()=>({})); if(!response.ok)throw new Error(data.msg||data.message||data.error_description||data.error||"Request failed"); return data; };
  const openAuth = (next) => { setMode(next); $("authModal").classList.remove("hidden"); document.body.classList.add("modal-open"); $("authMessage").textContent=""; };
  const closeAuth = () => { $("authModal").classList.add("hidden"); document.body.classList.remove("modal-open"); };
  const setMode = (next) => { mode=next; const signup=mode==="signup"; const i18n=window.VYDRALIS_WORKSPACE_I18N; $("authTitle").textContent=i18n?.get(signup?"authSignupTitle":"authLoginTitle",language?.value)||"VYDRALIS"; $("authSubtitle").textContent=i18n?.get(signup?"authSignupSubtitle":"authLoginSubtitle",language?.value)||""; $("nameLabel").classList.toggle("hidden",!signup); $("password").autocomplete=signup?"new-password":"current-password"; $("password").placeholder=i18n?.get("password",language?.value)||"Password"; $("authSubmit").textContent=i18n?.get(signup?"authSignupButton":"authLoginButton",language?.value)||"Continue"; $("tabSignup").classList.toggle("active",signup); $("tabLogin").classList.toggle("active",!signup); };
  const setUser = (user) => { session = user && user.access_token ? user : user ? {...JSON.parse(localStorage.getItem("vydralis_session")||"{}"),user} : null; const account = session?.user || user; $("loginTop").classList.toggle("hidden",!!account); $("signupTop").classList.toggle("hidden",!!account); $("heroStart").classList.toggle("hidden",!!account); $("ctaSignup").classList.toggle("hidden",!!account); $("userAvatar").classList.toggle("hidden",!account); $("userAvatar").textContent=(account?.email||"U").slice(0,1).toUpperCase(); if(account) $("userAvatar").title=account.email||"Account"; if(account) showDashboard(); else closeDashboard(); };
  const language = $("language");
  const translateError = (message) => window.VYDRALIS_WORKSPACE_I18N?.translateError(message,language.value) || String(message||"");
  const languageRuntime = window.VYDRALIS_LANGUAGE;
  const applyLanguage = (lang) => { const selected=languageRuntime?languageRuntime.apply(lang):lang; const d=dict[selected]||dict.en; document.documentElement.lang=selected; document.querySelectorAll("[data-i18n]").forEach(el=>{if(d[el.dataset.i18n])el.innerHTML=d[el.dataset.i18n];}); localStorage.setItem("vydralis_lang",selected); if($("wsLanguage") && $("wsLanguage").value!==selected) $("wsLanguage").value=selected; window.VYDRALIS_WORKSPACE_I18N?.apply(selected); setMode(mode); return selected; };
  language.value=languageRuntime?languageRuntime.initial():((localStorage.getItem("vydralis_lang")||"en")); applyLanguage(language.value); language.addEventListener("change",()=>applyLanguage(language.value));
  ["loginTop","tabLogin"].forEach(id=>$(id).addEventListener("click",()=>openAuth("login")));
  ["signupTop","heroStart","ctaSignup","tabSignup"].forEach(id=>$(id).addEventListener("click",()=>openAuth("signup")));
  let pendingHomePrompt=sessionStorage.getItem("vydralis_pending_prompt")||"";
  const homeForm=$("homePromptForm");
  if(homeForm){homeForm.addEventListener("submit",e=>{e.preventDefault();const value=$("homePrompt").value.trim();if(value){pendingHomePrompt=value;sessionStorage.setItem("vydralis_pending_prompt",value);if(session){showDashboard().then(()=>{ $("wsInput").value=pendingHomePrompt;pendingHomePrompt="";sessionStorage.removeItem("vydralis_pending_prompt");$("wsComposer").requestSubmit();});}else openAuth("signup");}});$("homePrompt").addEventListener("focus",()=>{if(!session) $("homePrompt").placeholder="Create an account to start your private chat…";});document.querySelectorAll("[data-prompt]").forEach(b=>b.addEventListener("click",()=>{$("homePrompt").value=b.dataset.prompt;session?showDashboard():openAuth("signup");}));$("homeAttach").addEventListener("click",()=>openAuth("signup"));}
  const startOAuth = (provider) => {
    if(!configured){$("authMessage").textContent="Authentication is not connected yet.";return;}
    const redirect=encodeURIComponent(location.origin+location.pathname);
    location.href=cfg.SUPABASE_URL+"/auth/v1/authorize?provider="+encodeURIComponent(provider)+"&redirect_to="+redirect;
  };
  $("googleAuth")?.addEventListener("click",()=>startOAuth("google"));
  $("githubAuth")?.addEventListener("click",()=>startOAuth("github"));
  // Supabase returns the session in the URL fragment after OAuth.
  try{
    const hash=new URLSearchParams(location.hash.replace(/^#/,""));
    const access=hash.get("access_token"),refresh=hash.get("refresh_token");
    if(access){const oauthSession={access_token:access,refresh_token:refresh,token_type:hash.get("token_type")||"bearer",expires_in:Number(hash.get("expires_in")||3600),user:null};localStorage.setItem("vydralis_session",JSON.stringify(oauthSession));history.replaceState(null,"",location.pathname+location.search);}
  }catch{}
  $("modalClose").addEventListener("click",closeAuth); $("authModal").addEventListener("click",e=>{if(e.target===$("authModal"))closeAuth();}); document.addEventListener("keydown",e=>{if(e.key==="Escape")closeAuth();});
  // Sign-out is handled inside the authenticated workspace; avatar opens it.
  $("authForm").addEventListener("submit",async e=>{e.preventDefault(); const msg=$("authMessage"); msg.textContent=""; if(!configured){msg.textContent="Authentication is not connected yet. Supabase project settings must be configured before accounts can be created.";return;} const email=$("email").value.trim(),password=$("password").value; $("authSubmit").disabled=true; $("authSubmit").textContent="Please wait…"; try { if(mode==="signup"){const result=await api("/auth/v1/signup",{method:"POST",body:JSON.stringify({email,password,data:{display_name:$("displayName").value.trim()}})}); if(result.access_token){localStorage.setItem("vydralis_session",JSON.stringify(result));setUser(result.user||{email,access_token:result.access_token});closeAuth();showToast("Account created. Welcome to VYDRALIS.");if(pendingHomePrompt){await showDashboard();$("wsInput").value=pendingHomePrompt;pendingHomePrompt="";$("wsComposer").requestSubmit();}}else{msg.textContent="Registration received. Check your email to confirm your account, then sign in.";}}else{const result=await api("/auth/v1/token?grant_type=password",{method:"POST",body:JSON.stringify({email,password})});localStorage.setItem("vydralis_session",JSON.stringify(result));setUser(result.user||{email,access_token:result.access_token});closeAuth();showToast("Signed in successfully.");if(pendingHomePrompt){await showDashboard();$("wsInput").value=pendingHomePrompt;pendingHomePrompt="";$("wsComposer").requestSubmit();}}}catch(err){msg.textContent=translateError(err.message);}finally{$("authSubmit").disabled=false;setMode(mode);} });
  async function restoreSession(){
    const saved=localStorage.getItem("vydralis_session");
    if(!saved||!configured)return;
    let stored;
    try{stored=JSON.parse(saved);}catch{localStorage.removeItem("vydralis_session");return;}
    if(!stored?.access_token){localStorage.removeItem("vydralis_session");return;}
    try{
      const userUrl=cfg.SUPABASE_URL+"/auth/v1/user";
      const userHeaders={apikey:cfg.SUPABASE_ANON_KEY,authorization:"Bearer "+stored.access_token};
      let response=await fetch(userUrl,{headers:userHeaders,cache:"no-store"});
      // Supabase can briefly return 429/5xx during startup or regional incidents.
      // Retry once before attempting token refresh or showing a warning.
      if(response.status===429||response.status>=500){
        await new Promise(resolve=>setTimeout(resolve,800));
        response=await fetch(userUrl,{headers:userHeaders,cache:"no-store"});
      }
      if(response.ok){const user=await response.json();setUser({...stored,user});return;}
      if(stored.refresh_token){
        const refreshed=await fetch(cfg.SUPABASE_URL+"/auth/v1/token?grant_type=refresh_token",{method:"POST",headers:{"content-type":"application/json",apikey:cfg.SUPABASE_ANON_KEY},body:JSON.stringify({refresh_token:stored.refresh_token}),cache:"no-store"});
        if(refreshed.ok){
          const next=await refreshed.json();
          if(next.access_token){localStorage.setItem("vydralis_session",JSON.stringify(next));setUser(next);return;}
        }
        if((response.status===400||response.status===401)&&(refreshed.status===400||refreshed.status===401)){
          localStorage.removeItem("vydralis_session");setUser(null);return;
        }
        showToast("Supabase session service is temporarily unavailable (HTTP "+response.status+"). Your saved session was kept.",true);
        return;
      }
      if(response.status===400||response.status===401){localStorage.removeItem("vydralis_session");setUser(null);return;}
      showToast("Supabase could not verify the saved session (HTTP "+response.status+"). The session was kept; retry shortly.",true);
    }catch{
      showToast("Network unavailable. Your saved session was kept.",true);
    }
  }
  restoreSession();
  if(!configured){const note=document.createElement("div");note.className="config-note";note.textContent="Preview mode · account services are awaiting Supabase configuration";document.body.appendChild(note);}
  if(cfg.API_URL&&!cfg.API_URL.includes("YOUR-WORKER"))fetch(cfg.API_URL.replace(/\/$/,"")+"/health").then(r=>r.json()).then(data=>{if(data.status!=="ok")throw Error("API offline");}).catch(()=>showToast("API service is not reachable yet.",true));

  // Authenticated workspace: profile and private conversations are backed by RLS-protected tables.
  const workspaceStyle = document.createElement("style");
  workspaceStyle.textContent = "\n.workspace-layer{position:fixed;inset:0;z-index:8;height:100dvh;min-height:0;overflow:hidden;display:grid;grid-template-columns:248px minmax(0,1fr);background:#000;color:#e8e7e3;font-family:var(--font)}\n.workspace-side{background:#111110;border-right:1px solid #292825;padding:15px 12px;display:flex;flex-direction:column;min-height:0}\n.workspace-side .brand{margin:0 0 27px;padding:0 8px;font-size:14px;letter-spacing:.1em}.workspace-side .brand-mark{width:30px;height:30px;border-radius:50%;background:#242320;border-color:#4b4944;color:#f0efec;box-shadow:none}\n.workspace-side button{width:100%;padding:11px 12px;text-align:left;border:1px solid transparent;border-radius:9px;background:none;color:#aaa79f;font:500 12px var(--font);cursor:pointer}\n.workspace-side button:hover,.workspace-side button.active{background:#242320;color:#f1efea;border-color:#393834}\n.workspace-side .new-conversation{background:#e8e6e1;color:#171614;margin-bottom:20px;font-weight:700}\n.workspace-account{margin-top:auto;border-top:1px solid #292825;padding:13px 7px 8px;color:#929087;font-size:10px;overflow-wrap:anywhere}\n.workspace-content{min-width:0;min-height:0;display:flex;flex-direction:column;background:#000}\n.workspace-head{height:58px;flex:0 0 58px;border-bottom:1px solid #242320;display:flex;align-items:center;justify-content:space-between;padding:0 25px}\n.workspace-head .eyebrow{font-size:8px;color:#89867f}.workspace-head h2{font:500 15px var(--display);margin:3px 0;color:#e9e7e2}\n.workspace-close{border:1px solid #393834!important;border-radius:8px!important;background:#151513!important;color:#c9c6bf!important;width:auto!important;padding:8px 11px!important;text-align:center!important;font-size:10px!important}\n.workspace-body{padding:0;min-height:0;flex:1;overflow:hidden}\n#wsChatPane{height:100%;min-height:0}\n.workspace-chat{height:100%;min-height:0;display:grid;grid-template-columns:220px minmax(0,1fr);border:0;border-radius:0;overflow:hidden;background:#000}\n.workspace-threads{background:#080808;border-right:1px solid #242320;padding:18px 11px;overflow:auto}\n.workspace-threads .eyebrow{font-size:8px;color:#77746d}\n.workspace-threads button{display:block;width:100%;padding:10px;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border:0;border-radius:8px;background:none;color:#aaa79f;font:11px var(--font);cursor:pointer}\n.workspace-threads button.active,.workspace-threads button:hover{background:#242320;color:#f1efea}\n.workspace-conversation{min-width:0;min-height:0;display:flex;flex-direction:column;align-items:center;background:#000}\n.workspace-messages{width:min(100%,850px);flex:1 1 auto;min-height:0;overflow-y:auto;padding:35px 25px 28px;display:flex;flex-direction:column;gap:22px;overscroll-behavior:contain}\n.workspace-message{max-width:min(82%,700px);padding:13px 17px;border-radius:19px 19px 5px 19px;background:#242320;border:1px solid #33312c;color:#eeece6;font-size:14px;line-height:1.75;white-space:pre-wrap;overflow-wrap:anywhere;box-shadow:none}\n.workspace-message.mine{align-self:flex-end;background:#292824;border-color:#3b3933;color:#f3f1eb}\n.workspace-message small{display:block;margin-top:7px;color:#89867e;font-size:8px;letter-spacing:.08em}\n.workspace-empty{margin:auto;text-align:center;padding:25px;color:#a09d95;font-size:14px;line-height:1.8}\n.workspace-notice{width:min(100%,790px);flex:0 0 auto;margin:0 auto 10px;padding:9px 13px;border:1px solid #38352e;border-radius:11px;background:#171613;color:#aaa69c;font-size:9px;line-height:1.5}\n.workspace-composer{width:min(calc(100% - 42px),800px);flex:0 0 auto;margin:0 auto 22px;display:grid;grid-template-columns:minmax(0,1fr) 42px;align-items:end;gap:10px;padding:13px 14px 10px;border:1px solid #45423b;border-radius:22px;background:#1e1d1b;box-shadow:0 14px 40px #0008}\n.workspace-composer:focus-within{border-color:#77736b}\n.workspace-composer textarea{width:100%;background:none;border:0;outline:0;color:#f3f1eb;resize:vertical;min-height:42px;max-height:150px;padding:8px;font:14px/1.6 var(--font)}\n.workspace-composer textarea::placeholder{color:#85817a}\n.workspace-composer button{height:39px;width:39px;border:0;border-radius:50%;background:#e8e6e1;color:#171614;font-size:21px;font-weight:700;cursor:pointer}\n.workspace-composer button:disabled{opacity:.55;cursor:wait}\n.workspace-composer small{grid-column:1/3;color:#858179;font-size:9px;padding:0 8px 2px}\n.workspace-profile{max-width:650px;margin:35px auto;background:#171614;border:1px solid #393834;border-radius:14px;padding:28px}\n.workspace-profile input,.workspace-profile select{background:#080808;border-color:#393834;color:#eee}\n.workspace-status{color:#89867e;font-size:10px}\n.workspace-toast{font-size:11px;color:#83c9a0;min-height:18px;margin-top:12px}\n .ws-vision{max-width:760px}.ws-vision input[type=file],.ws-vision textarea{width:100%;margin-top:7px;background:#080808;border:1px solid #393834;border-radius:8px;color:#eee;padding:10px}.ws-vision form{display:grid;gap:12px}.ws-vision-card{display:grid;grid-template-columns:112px minmax(0,1fr);gap:13px;padding:12px;margin:10px 0;border:1px solid #393834;border-radius:11px;background:#111}.ws-vision-card img{width:112px;height:90px;object-fit:cover;border-radius:7px;background:#222}.ws-vision-card p{font-size:11px;color:#aaa;overflow-wrap:anywhere}.ws-vision-card button{border:1px solid #5b3939;background:#241515;color:#f0b5b5;border-radius:7px;padding:7px 10px;font-size:10px}@media(max-width:760px){.ws-vision-card{grid-template-columns:82px minmax(0,1fr)}.ws-vision-card img{width:82px;height:82px}}\n@media(max-width:760px){.workspace-layer{grid-template-columns:58px minmax(0,1fr)}.workspace-side{padding:12px 5px}.workspace-side .brand{font-size:0;justify-content:center;padding:0;margin:0 0 22px}.workspace-side .brand-mark{margin:0}.workspace-side button{font-size:0;text-align:center;padding:12px 4px}.workspace-side button:before{content:\"◈\";font-size:16px}.workspace-side .new-conversation{font-size:0}.workspace-side .new-conversation:before{content:\"＋\";font-size:20px}.workspace-account{font-size:0;padding:12px 0}.workspace-chat{grid-template-columns:minmax(0,1fr)}.workspace-threads{display:none}.workspace-head{height:54px;flex-basis:54px;padding:0 12px}.workspace-body{padding:0}.workspace-messages{padding:23px 13px 15px}.workspace-message{max-width:91%;font-size:13px}.workspace-composer{width:calc(100% - 18px);margin:0 auto 10px;padding:9px 10px 8px}.workspace-composer textarea{font-size:13px}.workspace-notice{width:calc(100% - 18px);margin-bottom:8px;font-size:8px}.workspace-profile{margin:18px 10px;padding:20px}}\n";
  workspaceStyle.textContent += "\n.ws-memory-consent{margin:18px 0;padding:13px;border:1px solid #393834;border-radius:10px;background:#111}.ws-memory-consent label{display:flex;align-items:center;gap:8px;margin:0;color:#ddd}.ws-memory-consent #wsMemorySuggestions{display:inline-block;width:auto;margin:0}.ws-memory-consent .workspace-status{margin:8px 0 0}.ws-memory{max-width:760px}.ws-memory-list-head{display:flex;align-items:center;justify-content:space-between;margin-top:30px;border-top:1px solid #393834;padding-top:18px}.ws-memory-list-head h3{font:500 15px var(--display);margin:0}.ws-memory-list{display:grid;gap:10px;margin-top:12px}.ws-memory-item{padding:14px;border:1px solid #393834;border-radius:11px;background:#10100f}.ws-memory-item-top{display:flex;justify-content:space-between;gap:10px;align-items:center}.ws-memory-item-top strong{font-size:12px;color:#eee}.ws-memory-item-top span{font-size:9px;color:#8caaa3;text-transform:uppercase}.ws-memory-item p{font-size:12px;line-height:1.65;color:#c6c2b9;white-space:pre-wrap;overflow-wrap:anywhere}.ws-memory-actions{display:flex;gap:8px}.ws-memory-actions button{border:1px solid #45423b;border-radius:7px;background:#1d1c19;color:#d7d3ca;padding:6px 10px;font:10px var(--font)}.ws-memory-actions button[data-memory-delete]{color:#e3a2a2}.ws-memory textarea{width:100%;background:#080808;border:1px solid #393834;border-radius:8px;color:#eee;padding:11px;font:13px/1.5 var(--font);resize:vertical}.ws-memory label{display:block;margin:13px 0;color:#aaa;font-size:11px}.ws-memory input,.ws-memory select{display:block;width:100%;margin-top:6px}";
  document.head.appendChild(workspaceStyle);
  const workspace = document.createElement("div");
  workspace.id = "workspaceLayer";
  workspace.className = "workspace-layer hidden";
  workspace.innerHTML = '<aside class="workspace-side"><div class="brand"><span class="brand-mark">V</span><span>VYDRALIS</span></div><button class="new-conversation" id="wsNew">＋ New conversation</button><button class="active" data-wpane="chat">◈ &nbsp; Chat</button><button data-wpane="modules">▦ &nbsp; Modules</button><button data-wpane="profile">◎ &nbsp; Profile</button><button data-wpane="memory">✧ &nbsp; Memory</button><button data-wpane="vision">▧ &nbsp; Vision</button><div class="workspace-account" id="wsAccount"></div><button id="wsSignOut">↪ &nbsp; Sign out</button></aside><div class="workspace-content"><header class="workspace-head"><div><div class="eyebrow">PERSONAL WORKSPACE</div><h2 id="wsTitle">Chat</h2></div><button class="workspace-close" id="wsClose">Close workspace ×</button></header><div class="workspace-body"><section id="wsChatPane"><div class="workspace-chat"><div class="workspace-threads"><div class="eyebrow">RECENT CONVERSATIONS</div><div id="wsThreads"></div></div><div class="workspace-conversation"><div class="workspace-messages" id="wsMessages"><div class="workspace-empty">Your private workspace is ready.<br>Create a conversation to begin.</div></div><form class="workspace-composer" id="wsComposer"><textarea id="wsInput" rows="1" placeholder="Write a message…" required></textarea><button type="button" id="wsMic" class="ws-mic" aria-label="Start voice input" title="Voice input">🎙</button><button type="submit" id="wsSend">↑</button><small id="wsVoiceStatus">Text chat and voice input share this conversation. Voice uses your browser speech services.</small></form></div></div></section><section id="wsModulesPane" class="hidden"><div class="module-grid"><article class="module-card featured"><h3>FOUNDATION</h3><p>Authentication, profile and private conversation storage.</p><span class="status status-live">ACTIVE</span></article><article class="module-card"><h3>VYDRALIS BRAIN</h3><p>Reasoning and model orchestration.</p><span class="status">IN DEVELOPMENT</span></article><article class="module-card"><h3>MEMORY</h3><p>Personal context and long-term recall.</p><span class="status">IN DEVELOPMENT</span></article><article class="module-card"><h3>LANGUAGE</h3><p>Multilingual experience.</p><span class="status">IN DEVELOPMENT</span></article></div></section><section id="wsMemoryPane" class="hidden"><div class="workspace-profile ws-memory"><div class="eyebrow">PRIVATE LONG-TERM MEMORY</div><h2>Your memory</h2><p class="workspace-status">Only you can access these records. Add facts, preferences, goals or project notes that VYDRALIS should use as context.</p><div class="ws-memory-consent"><label><input type="checkbox" id="wsMemorySuggestions"> <span id="wsMemorySuggestionsLabel">Allow future memory suggestions</span></label><p class="workspace-status" id="wsMemorySuggestionsNote">This saves your preference only. Automatic extraction is not active until a private Brain runtime is connected.</p></div><form id="wsMemoryForm"><label>Memory title<input id="wsMemoryKey" type="text" maxlength="120" placeholder="e.g. preferred language" required></label><label>Category<select id="wsMemoryCategory"><option value="preference">Preference</option><option value="profile">Profile</option><option value="goal">Goal</option><option value="project">Project</option><option value="fact">Fact</option><option value="instruction">Instruction</option></select></label><label>Memory content<textarea id="wsMemoryContent" rows="3" maxlength="4000" placeholder="What should VYDRALIS remember?" required></textarea></label><label>Importance<select id="wsMemoryImportance"><option value="5">5 · Highest</option><option value="4">4 · High</option><option value="3" selected>3 · Normal</option><option value="2">2 · Low</option><option value="1">1 · Lowest</option></select></label><button class="btn btn-primary" id="wsMemorySave" type="submit">Save memory</button><div class="workspace-toast" id="wsMemoryMsg"></div></form><div class="ws-memory-list-head"><h3 id="wsMemorySuggestionsTitle">Suggested memories</h3></div><div id="wsMemorySuggestionList" class="ws-memory-list"><p class="workspace-status">No pending suggestions.</p></div><div class="ws-memory-list-head"><h3>Saved memories</h3><label class="ws-memory-filter"><input type="checkbox" id="wsMemoryShowInactive"> Show archived</label><button type="button" class="workspace-close" id="wsMemoryRefresh">Refresh</button></div><div id="wsMemoryList" class="ws-memory-list"><p class="workspace-status">Loading your memories…</p></div></div></section><section id="wsVisionPane" class="hidden"><div class="workspace-profile ws-vision"><div class="eyebrow">PRIVATE VISUAL MEMORY</div><h2>Visual memory</h2><p class="workspace-status">Upload private reference images. Files are stored in a private bucket and each record is isolated to your account. Supported: JPEG, PNG, WebP · maximum 10 MB.</p><form id="wsVisionForm"><label>Image<input id="wsVisionFile" type="file" accept="image/jpeg,image/png,image/webp" required></label><label>Description (optional)<textarea id="wsVisionDescription" rows="2" maxlength="1000" placeholder="Describe what this image represents…"></textarea></label><button class="btn btn-primary" id="wsVisionUpload" type="submit">Upload to visual memory</button><div class="workspace-toast" id="wsVisionMsg" role="status"></div></form><div class="ws-memory-list-head"><h3>Your images</h3><button type="button" class="workspace-close" id="wsVisionRefresh">Refresh</button></div><div id="wsVisionList" class="ws-memory-list"><p class="workspace-status">Loading visual memory…</p></div></div></section><section id="wsProfilePane" class="hidden"><div class="workspace-profile"><div class="eyebrow">ACCOUNT SETTINGS</div><h2 id="wsEmail"></h2><form id="wsProfileForm"><label>Display name<input id="wsName" type="text" placeholder="Your name"></label><label>Preferred language<select id="wsLanguage"><option value="en">English</option><option value="ru">Русский</option><option value="tg">Тоҷикӣ</option><option value="es">Español</option><option value="fr">Français</option><option value="de">Deutsch</option><option value="pt">Português (Brasil)</option><option value="zh">简体中文</option><option value="tr">Türkçe</option><option value="id">Bahasa Indonesia</option><option value="ja">日本語</option><option value="ko">한국어</option><option value="hi">हिन्दी</option><option value="it">Italiano</option><option value="nl">Nederlands</option><option value="ar">العربية</option><option value="he">עברית</option></select></label><button class="btn btn-primary">Save profile</button><div class="workspace-toast" id="wsProfileMsg"></div></form></div></section></div></div>';
  document.body.appendChild(workspace);
  window.VYDRALIS_WORKSPACE_I18N?.apply(language.value);

  // Particle brain visualizer: idle motion now, voice-reactive through the public voice event API.
  const brainStage = document.createElement("div");
  brainStage.className = "brain-stage";
  brainStage.innerHTML = '<canvas id="vydralisBrain" aria-label="Animated particle brain"></canvas><div class="brain-caption"><i></i><span>VYDRALIS CORE</span><small id="brainState">LISTENING SPACE · IDLE</small></div>';
  workspace.querySelector(".workspace-conversation").insertBefore(brainStage, $("wsMessages"));
  const brainStyle = document.createElement("style");
  brainStyle.textContent = `
    .brain-stage{width:min(100%,850px);height:220px;flex:0 0 220px;position:relative;display:flex;align-items:center;justify-content:center;overflow:hidden;background:radial-gradient(ellipse at 50% 55%,rgba(112,154,160,.10),transparent 58%);border-bottom:1px solid rgba(180,190,190,.07)}
    #vydralisBrain{width:min(100%,560px);height:100%;display:block}
    .brain-caption{position:absolute;bottom:13px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;color:#b5c7c3;font:600 8px var(--display);letter-spacing:.2em;white-space:nowrap}
    .brain-caption i{width:5px;height:5px;border-radius:50%;background:#8ed8c8;box-shadow:0 0 10px #8ed8c8}
    .brain-caption small{color:#777f7d;font:500 7px var(--display);letter-spacing:.12em;margin-left:5px}
    @media(max-width:760px){.brain-stage{height:175px;flex-basis:175px}.brain-caption{bottom:9px}.brain-caption small{font-size:6px}}
    @media(prefers-reduced-motion:reduce){.brain-stage canvas{opacity:.8}}
  `;

  brainStyle.textContent += `
    /* VYDRALIS workspace redesign: remove particle-brain hero and replace the black prototype shell. */
    .brain-stage{display:none!important}
    .workspace-layer{background:#080d19!important;color:#edf1ff!important;grid-template-columns:224px minmax(0,1fr)!important;font-family:var(--font)}
    .workspace-side{background:linear-gradient(180deg,#10182a,#0b1220)!important;border-right:1px solid rgba(151,169,225,.14)!important;padding:18px 13px!important;gap:7px}
    .workspace-side .brand{margin:0 0 20px!important;padding:0 8px!important;font-size:14px!important;letter-spacing:.13em!important}
    .workspace-side .brand-mark{width:34px!important;height:34px!important;border-radius:12px!important;background:linear-gradient(145deg,#2c3260,#18223e)!important;border:1px solid rgba(155,140,255,.55)!important;color:#e3ddff!important;box-shadow:0 0 24px rgba(123,112,255,.15)!important}
    .workspace-side button{width:100%;padding:12px 13px!important;text-align:left!important;border:1px solid transparent!important;border-radius:11px!important;background:transparent!important;color:#aab5d0!important;font:500 12px var(--font)!important;transition:background .18s,border-color .18s,color .18s}
    .workspace-side button:hover,.workspace-side button.active{background:linear-gradient(100deg,rgba(132,117,255,.18),rgba(83,126,222,.08))!important;border-color:rgba(155,140,255,.2)!important;color:#f2efff!important}
    .workspace-side .new-conversation{background:linear-gradient(110deg,#a99aff,#7b9bff)!important;color:#0b1020!important;margin:0 0 15px!important;font-weight:700!important;border:0!important;box-shadow:0 8px 25px rgba(111,116,238,.18)}
    .workspace-account{margin-top:auto!important;border-top:1px solid rgba(151,169,225,.14)!important;color:#8f9bb8!important}
    .workspace-content{background:#0a1020!important}
    .workspace-head{height:66px!important;flex-basis:66px!important;padding:0 26px!important;background:rgba(13,20,37,.92)!important;border-bottom:1px solid rgba(151,169,225,.13)!important}
    .workspace-head .eyebrow{color:#9e9abe!important;font-size:9px!important;letter-spacing:.16em}
    .workspace-head h2{color:#f1f3ff!important;font-size:17px!important}
    .workspace-close{border:1px solid rgba(151,169,225,.2)!important;border-radius:10px!important;background:#151e33!important;color:#cbd4ed!important;padding:9px 13px!important;font-size:11px!important}
    .workspace-body{background:radial-gradient(ellipse at 50% 0%,rgba(75,91,178,.12),transparent 55%),#0a1020!important}
    .workspace-chat{background:transparent!important;grid-template-columns:230px minmax(0,1fr)!important}
    .workspace-threads{background:rgba(12,19,34,.72)!important;border-right:1px solid rgba(151,169,225,.12)!important;padding:20px 12px!important}
    .workspace-threads .eyebrow{color:#8f9bb8!important;font-size:9px!important}
    .workspace-threads button{color:#aab5d0!important;border-radius:9px!important;padding:11px!important}
    .workspace-threads button.active,.workspace-threads button:hover{background:#1b2742!important;color:#f0f2ff!important}
    .workspace-conversation{background:transparent!important}
    .workspace-messages{width:min(100%,900px)!important;padding:28px clamp(14px,4vw,48px)!important;gap:18px!important}
    .workspace-message{max-width:min(82%,720px)!important;background:#151f35!important;border:1px solid rgba(151,169,225,.16)!important;border-radius:18px 18px 18px 6px!important;color:#edf1ff!important;padding:14px 17px!important;font-size:14px!important;box-shadow:0 8px 24px rgba(0,0,0,.12)!important}
    .workspace-message.mine{align-self:flex-end!important;background:linear-gradient(135deg,#34345f,#273b65)!important;border-color:rgba(155,140,255,.3)!important;border-radius:18px 18px 6px 18px!important}
    .workspace-message small{color:#98a6c5!important;font-size:9px!important}
    .workspace-empty{color:#b4bfd9!important}
    .workspace-notice{width:min(calc(100% - 36px),850px)!important;background:#141d32!important;border:1px solid rgba(155,140,255,.2)!important;border-radius:12px!important;color:#aebbd7!important;padding:11px 14px!important;font-size:10px!important}
    .workspace-composer{width:min(calc(100% - 36px),850px)!important;margin:0 auto 20px!important;background:#151e32!important;border:1px solid rgba(151,169,225,.22)!important;border-radius:20px!important;box-shadow:0 16px 42px rgba(0,0,0,.25)!important;padding:13px 15px 11px!important}
    .workspace-composer:focus-within{border-color:rgba(155,140,255,.65)!important;box-shadow:0 0 0 3px rgba(155,140,255,.08),0 16px 42px rgba(0,0,0,.25)!important}
    .workspace-composer textarea{color:#f2f4ff!important;font-size:14px!important}
    .workspace-composer textarea::placeholder{color:#8794b2!important}
    .workspace-composer button[type="submit"]{background:linear-gradient(135deg,#a99aff,#7b9bff)!important;color:#0b1020!important}
    .workspace-composer .ws-mic,.workspace-composer .ws-speak{background:#202b48!important;border-color:rgba(151,169,225,.2)!important;color:#d4d0ff!important}
    .workspace-composer small{color:#8290af!important}
    .workspace-profile{background:#121c30!important;border-color:rgba(151,169,225,.16)!important;border-radius:16px!important;color:#edf1ff!important}
    .workspace-profile input,.workspace-profile select,.ws-memory textarea,.ws-vision input[type=file],.ws-vision textarea{background:#0b1426!important;border-color:rgba(151,169,225,.2)!important;color:#edf1ff!important}
    .ws-memory-item{background:#111c30!important;border-color:rgba(151,169,225,.16)!important}
    .ws-memory-item p{color:#bdc7dd!important}
    .workspace-layer .module-card{background:linear-gradient(145deg,#17233a,#10192b)!important;border-color:rgba(151,169,225,.15)!important}
    .workspace-layer .module-card.featured{background:linear-gradient(145deg,#292b55,#121d34)!important;border-color:rgba(155,140,255,.28)!important}
    @media(max-width:760px){
      .workspace-layer{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr) 68px!important}
      .workspace-content{grid-row:1;min-height:0}
      .workspace-side{grid-row:2;display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:space-around!important;gap:2px!important;padding:6px 5px calc(6px + env(safe-area-inset-bottom))!important;background:#10192b!important;border-right:0!important;border-top:1px solid rgba(151,169,225,.18)!important;overflow-x:auto!important}
      .workspace-side .brand,.workspace-account{display:none!important}
      .workspace-side button{flex:1 1 0!important;min-width:0!important;width:auto!important;padding:9px 2px!important;text-align:center!important;font-size:9px!important;line-height:1.2!important;white-space:nowrap!important;border-radius:9px!important}
      .workspace-side .new-conversation{flex:1 1 0!important;margin:0!important;font-size:9px!important;padding:9px 2px!important}
      .workspace-chat{grid-template-columns:minmax(0,1fr)!important}
      .workspace-threads{display:none!important}
      .workspace-head{height:58px!important;flex-basis:58px!important;padding:0 13px!important}
      .workspace-head h2{font-size:15px!important}
      .workspace-close{padding:7px 9px!important;font-size:9px!important}
      .workspace-messages{padding:18px 12px 13px!important;gap:13px!important}
      .workspace-message{max-width:92%!important;font-size:13px!important;padding:12px 14px!important}
      .workspace-notice{width:calc(100% - 20px)!important;margin:0 auto 7px!important;font-size:9px!important}
      .workspace-composer{width:calc(100% - 18px)!important;margin:0 auto 9px!important;padding:9px 10px 8px!important;border-radius:17px!important}
      .workspace-composer textarea{font-size:13px!important;min-height:40px!important}
      .workspace-composer small{font-size:8px!important}
      .workspace-profile{margin:14px 10px!important;padding:18px!important}
    }
    @media(max-width:390px){.workspace-side button{font-size:8px!important}.workspace-side .new-conversation{font-size:8px!important}}
  `;
  document.head.appendChild(brainStyle);
  (() => {
    const canvas=$("vydralisBrain"),ctx=canvas.getContext("2d");
    if(!ctx)return;
    let w=0,h=0,particles=[],voiceLevel=0,voiceActive=false,last=0;
    const mask=document.createElement("canvas"),mctx=mask.getContext("2d");
    const resize=()=>{
      const rect=canvas.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2);
      w=Math.max(1,Math.round(rect.width*dpr));h=Math.max(1,Math.round(rect.height*dpr));
      canvas.width=w;canvas.height=h;mask.width=w;mask.height=h;
      mctx.clearRect(0,0,w,h);
      const sx=w/560,sy=h/260;
      mctx.save();mctx.scale(sx,sy);mctx.fillStyle="#fff";mctx.beginPath();
      // Two connected hemispheres with a distinct central cleft.
      mctx.moveTo(280,220);
      mctx.bezierCurveTo(248,239,211,227,190,211);
      mctx.bezierCurveTo(151,215,119,190,119,158);
      mctx.bezierCurveTo(91,135,104,97,131,83);
      mctx.bezierCurveTo(132,48,167,28,200,42);
      mctx.bezierCurveTo(222,15,264,27,278,58);
      mctx.bezierCurveTo(292,26,334,15,359,42);
      mctx.bezierCurveTo(395,27,429,49,429,83);
      mctx.bezierCurveTo(458,103,469,139,441,160);
      mctx.bezierCurveTo(442,193,408,215,371,210);
      mctx.bezierCurveTo(347,229,311,238,280,220);
      mctx.bezierCurveTo(272,193,289,176,278,151);
      mctx.bezierCurveTo(269,128,287,106,280,82);
      mctx.bezierCurveTo(271,109,290,127,280,151);
      mctx.bezierCurveTo(270,176,289,194,280,220);
      mctx.closePath();mctx.fill();mctx.restore();
      const data=mctx.getImageData(0,0,w,h).data;particles=[];
      const step=Math.max(4,Math.round(5*dpr));
      for(let y=0;y<h;y+=step)for(let x=0;x<w;x+=step){
        if(data[(y*w+x)*4+3]>100&&Math.random()>.12)particles.push({x,y,ox:x,oy:y,phase:Math.random()*6.28,size:.65+Math.random()*1.35,seed:Math.random()*100});
      }
    };
    let audioContext=null,analyser=null,audioSource=null,audioFrame=0,audioData=null;
    const voiceApi={
      setLevel(level){voiceLevel=Math.max(0,Math.min(1,Number(level)||0));},
      setSpeaking(active){voiceActive=!!active;if(!voiceActive)voiceLevel=0;const label=$("brainState");if(label)label.textContent=voiceActive?"VOICE SIGNAL · ACTIVE":"LISTENING SPACE · IDLE";},
      async connectAudioStream(stream){
        this.disconnectAudio();
        const AudioCtx=window.AudioContext||window.webkitAudioContext;
        if(!AudioCtx||!stream)throw new Error("Audio analysis is not supported in this browser.");
        audioContext=new AudioCtx();analyser=audioContext.createAnalyser();analyser.fftSize=256;
        audioData=new Uint8Array(analyser.frequencyBinCount);
        audioSource=audioContext.createMediaStreamSource(stream);audioSource.connect(analyser);
        this.setSpeaking(true);
        const sample=()=>{
          if(!analyser)return;
          analyser.getByteTimeDomainData(audioData);
          let sum=0;for(let i=0;i<audioData.length;i++){const v=(audioData[i]-128)/128;sum+=v*v;}
          this.setLevel(Math.min(1,Math.sqrt(sum/audioData.length)*4.5));
          audioFrame=requestAnimationFrame(sample);
        };sample();
      },
      async connectAudioElement(element){
        this.disconnectAudio();
        const AudioCtx=window.AudioContext||window.webkitAudioContext;
        if(!AudioCtx||!element)throw new Error("Audio analysis is not supported in this browser.");
        audioContext=new AudioCtx();analyser=audioContext.createAnalyser();analyser.fftSize=256;
        audioData=new Uint8Array(analyser.frequencyBinCount);
        audioSource=audioContext.createMediaElementSource(element);
        audioSource.connect(analyser);analyser.connect(audioContext.destination);
        await audioContext.resume();this.setSpeaking(true);
        const sample=()=>{
          if(!analyser)return;
          analyser.getByteTimeDomainData(audioData);
          let sum=0;for(let i=0;i<audioData.length;i++){const v=(audioData[i]-128)/128;sum+=v*v;}
          this.setLevel(Math.min(1,Math.sqrt(sum/audioData.length)*4.5));
          audioFrame=requestAnimationFrame(sample);
        };sample();
      },
      bindUtterance(utterance){
        utterance.addEventListener("start",()=>this.setSpeaking(true));
        utterance.addEventListener("end",()=>this.setSpeaking(false));
        utterance.addEventListener("error",()=>this.setSpeaking(false));
        return utterance;
      },
      disconnectAudio(){
        if(audioFrame)cancelAnimationFrame(audioFrame);
        audioFrame=0;analyser=null;audioData=null;audioSource=null;
        if(audioContext){audioContext.close().catch(()=>{});audioContext=null;}
        this.setSpeaking(false);
      }
    };
    window.VYDRALIS_BRAIN=voiceApi;
    window.addEventListener("vydralis:voice",e=>{const d=e.detail||{};if(typeof d.active==="boolean")voiceApi.setSpeaking(d.active);if(typeof d.level==="number")voiceApi.setLevel(d.level);});
    window.addEventListener("resize",resize);resize();
    const draw=(time)=>{
      if(!canvas.isConnected)return;
      const dt=Math.min(40,time-last||16);last=time;
      voiceLevel+=( (voiceActive?Math.max(voiceLevel,.12):0)-voiceLevel)*.045;
      ctx.clearRect(0,0,w,h);
      const dpr=Math.min(devicePixelRatio||1,2),cx=w/2,cy=h/2;
      const glow=ctx.createRadialGradient(cx,cy,5,cx,cy,w*.35);
      glow.addColorStop(0,"rgba(120,190,180,"+(.035+voiceLevel*.12)+")");glow.addColorStop(1,"rgba(0,0,0,0)");
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
      for(const p of particles){
        const pulse=Math.sin(time*.0012+p.phase)*2.2;
        const wave=(Math.sin(time*.004+p.seed)+1)*.5;
        const amp=(voiceActive?voiceLevel:0);
        const drift=Math.sin(time*.00055+p.phase)*2.2+wave*amp*12;
        const x=p.ox+Math.sin(time*.0007+p.seed)*1.8+drift;
        const y=p.oy+Math.cos(time*.0008+p.phase)*2.1+pulse*amp;
        const alpha=.36+wave*.48+amp*.25;
        ctx.beginPath();ctx.arc(x,y,p.size+(amp*1.8),0,Math.PI*2);
        ctx.fillStyle="rgba("+(voiceActive?"169,225,207":"188,199,198")+","+Math.min(.95,alpha)+")";ctx.fill();
      }
      requestAnimationFrame(draw);
    };
    if(!matchMedia("(prefers-reduced-motion: reduce)").matches)requestAnimationFrame(draw);
    else{ctx.fillStyle="#a9c8c1";for(const p of particles){ctx.beginPath();ctx.arc(p.x,p.y,p.size,0,Math.PI*2);ctx.fill();}}
  })();
  let currentConversation = null;
  const wsApi = async (path, options={}) => {
    if(!session?.access_token) throw new Error("Your session has expired. Please sign in again.");
    const result = await fetch(cfg.SUPABASE_URL+path,{...options,headers:{"content-type":"application/json","apikey":cfg.SUPABASE_ANON_KEY,"authorization":"Bearer "+session.access_token,...(options.headers||{})}});
    const data = await result.json().catch(()=>[]);
    if(!result.ok) throw new Error(data.message||data.error_description||data.error||"Database request failed.");
    return data;
  };
  const wsToast = (text) => { $("wsProfileMsg").textContent=translateError(text); };
  const wsPane = (name) => { ["chat","modules","profile","memory","vision"].forEach(n=>$("ws"+n[0].toUpperCase()+n.slice(1)+"Pane").classList.toggle("hidden",n!==name)); $("wsTitle").textContent=window.VYDRALIS_WORKSPACE_I18N?.get(name,language.value)||name; workspace.querySelectorAll("[data-wpane]").forEach(b=>b.classList.toggle("active",b.dataset.wpane===name)); };
  async function loadWsProfile(){
    const uid=session?.user?.id;if(!uid)return;
    const rows=await wsApi("/rest/v1/user_profiles?select=display_name,preferred_language&id=eq."+encodeURIComponent(uid));
    if(rows[0]){$("wsName").value=rows[0].display_name||"";$("wsLanguage").value=rows[0].preferred_language||"en";if(language.value!==$("wsLanguage").value){language.value=$("wsLanguage").value;applyLanguage(language.value);}}
  }
  async function loadWsThreads(){
    const rows=await wsApi("/rest/v1/conversations?select=id,title,updated_at&order=updated_at.desc&limit=50");
    $("wsThreads").innerHTML=rows.length?rows.map(c=>'<button data-id="'+c.id+'" class="'+(c.id===currentConversation?"active":"")+'">'+escapeHtml(c.title||"New conversation")+'</button>').join(""):'<p class="workspace-status">No conversations yet.</p>';
    $("wsThreads").querySelectorAll("button").forEach(b=>b.addEventListener("click",()=>openWsConversation(b.dataset.id)));
  }
  async function openWsConversation(id){
    currentConversation=id;
    const rows=await wsApi("/rest/v1/messages?select=id,role,content,created_at&conversation_id=eq."+encodeURIComponent(id)+"&order=created_at.asc&limit=200");
    $("wsMessages").innerHTML=rows.length?rows.map(m=>{const stamp=window.VYDRALIS_LANGUAGE?.formatDate(m.created_at,{dateStyle:"short",timeStyle:"short"},language.value)||"";return '<div class="workspace-message '+(m.role==="user"?"mine":"")+'">'+escapeHtml(m.content)+'<small>'+(m.role==="user"?"YOU":"VYDRALIS")+(stamp?" · "+escapeHtml(stamp):"")+'</small></div>';}).join(""):'<div class="workspace-empty">Your conversation is ready.<br>Send your first message below.</div>';
    if(!$("wsBrainNotice")){const notice=document.createElement("div");notice.id="wsBrainNotice";notice.className="workspace-notice";notice.textContent="Checking VYDRALIS BRAIN status…"; $("wsMessages").parentElement.insertBefore(notice,$("wsComposer"));}
    refreshBrainNotice();
    $("wsMessages").scrollTop=$("wsMessages").scrollHeight;
    await loadWsThreads();
  }
  async function createWsConversation(){
    const uid=session?.user?.id;
    const rows=await wsApi("/rest/v1/conversations",{method:"POST",headers:{"prefer":"return=representation"},body:JSON.stringify({user_id:uid,title:"New conversation"})});
    if(!rows[0])throw new Error("Could not create conversation.");
    currentConversation=rows[0].id;await loadWsThreads();await openWsConversation(currentConversation);
  }
  async function showDashboard(){
    if(!session?.access_token)return;
    workspace.classList.remove("hidden");$("wsAccount").textContent=session.user?.email||"Signed in";$("wsEmail").textContent=session.user?.email||"Account";
    wsPane("chat");
    try{await loadWsProfile();await loadWsThreads();const recent=$("wsThreads").querySelector("button[data-id]");if(recent)await openWsConversation(currentConversation||recent.dataset.id);else{currentConversation=null;$("wsMessages").innerHTML='<div class="workspace-empty">Your private workspace is ready.<br>Create a conversation to begin.</div>';}}catch(err){showToast(err.message,true);}
  }
  function closeDashboard(){workspace.classList.add("hidden");currentConversation=null;}
  $("userAvatar").addEventListener("click",()=>showDashboard());
  $("wsClose").addEventListener("click",closeDashboard);
  $("wsNew").addEventListener("click",()=>createWsConversation().catch(e=>showToast(e.message,true)));
  workspace.querySelectorAll("[data-wpane]").forEach(b=>b.addEventListener("click",()=>{wsPane(b.dataset.wpane);if(b.dataset.wpane==="memory"){loadWsMemorySettings();loadWsMemories();}if(b.dataset.wpane==="vision"){loadVisualMemory();}}));
  const memoryMessage = (text, bad=false) => { const el=$("wsMemoryMsg"); if(el){el.textContent=translateError(text);el.style.color=bad?"#e59b9b":"#83c9a0";} };
  async function loadWsMemorySettings(){
    const checkbox=$("wsMemorySuggestions");
    if(!checkbox)return;
    try{
      const rows=await wsApi("/rest/v1/user_memory_settings?select=auto_suggestions_enabled&limit=1");
      checkbox.checked=rows[0]?.auto_suggestions_enabled===true;
    }catch(err){memoryMessage(err.message,true);checkbox.checked=false;}
  }
  $("wsMemorySuggestions").addEventListener("change",async()=>{
    const checkbox=$("wsMemorySuggestions");
    checkbox.disabled=true;
    try{
      await wsApi("/rest/v1/user_memory_settings?on_conflict=user_id",{method:"POST",headers:{"prefer":"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({user_id:session.user.id,auto_suggestions_enabled:checkbox.checked,updated_at:new Date().toISOString()})});
      memoryMessage(window.VYDRALIS_WORKSPACE_I18N.get("memoryConsentSaved",language.value));
    }catch(err){checkbox.checked=!checkbox.checked;memoryMessage(err.message,true);}
    finally{checkbox.disabled=false;}
  });
  async function loadWsMemorySuggestions(){
    const list=$("wsMemorySuggestionList");
    if(!list)return;
    const tr=window.VYDRALIS_WORKSPACE_I18N.get;
    list.innerHTML='<p class="workspace-status">'+tr("loadingSuggestions",language.value)+'</p>';
    try{
      const rows=await wsApi("/rest/v1/user_memory_suggestions?select=id,memory_key,content,category,importance&status=eq.pending&order=created_at.desc&limit=20");
      if(!rows.length){list.innerHTML='<p class="workspace-status">'+tr("noPendingSuggestions",language.value)+'</p>';return;}
      list.innerHTML=rows.map(row=>'<article class="ws-memory-item" data-suggestion-id="'+escapeHtml(row.id)+'"><div class="ws-memory-item-top"><strong>'+escapeHtml(row.memory_key)+'</strong><span>'+escapeHtml(row.category)+' · '+Number(row.importance||3)+'/5</span></div><p>'+escapeHtml(row.content)+'</p><div class="ws-memory-actions"><button type="button" data-suggestion-approve="'+escapeHtml(row.id)+'">'+tr("approveSuggestion",language.value)+'</button><button type="button" data-suggestion-dismiss="'+escapeHtml(row.id)+'">'+tr("dismissSuggestion",language.value)+'</button></div></article>').join("");
      list.querySelectorAll("[data-suggestion-approve]").forEach(button=>button.addEventListener("click",async()=>{
        button.disabled=true;
        try{
          await wsApi("/rest/v1/rpc/approve_user_memory_suggestion",{method:"POST",body:JSON.stringify({suggestion_id:button.dataset.suggestionApprove})});
          memoryMessage(tr("suggestionApproved",language.value));await loadWsMemories();
        }catch(err){memoryMessage(err.message,true);button.disabled=false;}
      }));
      list.querySelectorAll("[data-suggestion-dismiss]").forEach(button=>button.addEventListener("click",async()=>{
        button.disabled=true;
        try{
          await wsApi("/rest/v1/user_memory_suggestions?id=eq."+encodeURIComponent(button.dataset.suggestionDismiss),{method:"PATCH",headers:{"prefer":"return=minimal"},body:JSON.stringify({status:"dismissed",reviewed_at:new Date().toISOString()})});
          memoryMessage(tr("suggestionDismissed",language.value));await loadWsMemories();
        }catch(err){memoryMessage(err.message,true);button.disabled=false;}
      }));
    }catch(err){list.innerHTML='<p class="workspace-status">'+escapeHtml(translateError(err.message))+'</p>';}
  }
  async function loadWsMemories(){
    $("wsMemoryList").innerHTML='<p class="workspace-status">'+window.VYDRALIS_WORKSPACE_I18N.get("loadingMemories",language.value)+'</p>';
    try{
      const showInactive=$("wsMemoryShowInactive")?.checked===true;
      const filter=showInactive?"":"&is_active=eq.true";
      const rows=await wsApi("/rest/v1/user_memories?select=id,memory_key,content,category,importance,is_active,updated_at&order=importance.desc,updated_at.desc&limit=100"+filter);
      await loadWsMemorySuggestions();
      if(!rows.length){$("wsMemoryList").innerHTML='<p class="workspace-status">'+(showInactive?window.VYDRALIS_WORKSPACE_I18N.get("noMemories",language.value):window.VYDRALIS_WORKSPACE_I18N.get("noActiveMemories",language.value))+'</p>';return;}
      $("wsMemoryList").innerHTML=rows.map(row=>'<article class="ws-memory-item" data-memory-id="'+escapeHtml(row.id)+'"><div class="ws-memory-item-top"><strong>'+escapeHtml(row.memory_key)+'</strong><span>'+escapeHtml(row.category)+' · '+Number(row.importance||3)+'/5 · '+(row.is_active?window.VYDRALIS_WORKSPACE_I18N.get("active",language.value):window.VYDRALIS_WORKSPACE_I18N.get("archived",language.value))+'</span></div><p>'+escapeHtml(row.content)+'</p><div class="ws-memory-actions">'+(row.is_active?'<button type="button" data-memory-edit="'+escapeHtml(row.id)+'">'+window.VYDRALIS_WORKSPACE_I18N.get("edit",language.value)+'</button>':'')+'<button type="button" data-memory-toggle="'+escapeHtml(row.id)+'" data-active="'+String(row.is_active)+'">'+(row.is_active?window.VYDRALIS_WORKSPACE_I18N.get("archive",language.value):window.VYDRALIS_WORKSPACE_I18N.get("restore",language.value))+'</button><button type="button" data-memory-delete="'+escapeHtml(row.id)+'">'+window.VYDRALIS_WORKSPACE_I18N.get("delete",language.value)+'</button></div></article>').join("");
      $("wsMemoryList").querySelectorAll("[data-memory-edit]").forEach(button=>button.addEventListener("click",()=>{
        const row=rows.find(item=>item.id===button.dataset.memoryEdit);if(!row)return;
        $("wsMemoryKey").value=row.memory_key;$("wsMemoryCategory").value=row.category;$("wsMemoryContent").value=row.content;$("wsMemoryImportance").value=String(row.importance||3);
        $("wsMemoryForm").dataset.editId=row.id;$("wsMemorySave").textContent=window.VYDRALIS_WORKSPACE_I18N.get("updateMemory",language.value);$("wsMemoryKey").focus();
      }));
      $("wsMemoryList").querySelectorAll("[data-memory-toggle]").forEach(button=>button.addEventListener("click",async()=>{
        const active=button.dataset.active==="true";
        try{await wsApi("/rest/v1/user_memories?id=eq."+encodeURIComponent(button.dataset.memoryToggle),{method:"PATCH",headers:{"prefer":"return=minimal"},body:JSON.stringify({is_active:!active,updated_at:new Date().toISOString()})});memoryMessage(window.VYDRALIS_WORKSPACE_I18N.get(active?"memoryArchived":"memoryRestored",language.value));await loadWsMemories();}catch(err){memoryMessage(err.message,true);}
      }));
      $("wsMemoryList").querySelectorAll("[data-memory-delete]").forEach(button=>button.addEventListener("click",async()=>{
        if(!confirm(window.VYDRALIS_WORKSPACE_I18N.get("deleteConfirm",language.value)))return;
        try{await wsApi("/rest/v1/user_memories?id=eq."+encodeURIComponent(button.dataset.memoryDelete),{method:"DELETE",headers:{"prefer":"return=minimal"}});memoryMessage(window.VYDRALIS_WORKSPACE_I18N.get("memoryDeleted",language.value));await loadWsMemories();}catch(err){memoryMessage(err.message,true);}
      }));
    }catch(err){$("wsMemoryList").innerHTML='<p class="workspace-status">'+escapeHtml(translateError(err.message))+'</p>';}
  }
  $("wsMemoryForm").addEventListener("submit",async e=>{
    e.preventDefault();
    const key=$("wsMemoryKey").value.trim(),content=$("wsMemoryContent").value.trim();
    if(!key||!content)return;
    $("wsMemorySave").disabled=true;
    const editId=$("wsMemoryForm").dataset.editId;
    const record={memory_key:key,content,category:$("wsMemoryCategory").value,importance:Number($("wsMemoryImportance").value),source:"user",is_active:true,updated_at:new Date().toISOString()};
    try{
      if(editId){await wsApi("/rest/v1/user_memories?id=eq."+encodeURIComponent(editId),{method:"PATCH",headers:{"prefer":"return=minimal"},body:JSON.stringify(record)});memoryMessage(window.VYDRALIS_WORKSPACE_I18N.get("memoryUpdated",language.value));}
      else{record.user_id=session.user.id;await wsApi("/rest/v1/user_memories",{method:"POST",headers:{"prefer":"return=minimal"},body:JSON.stringify(record)});memoryMessage(window.VYDRALIS_WORKSPACE_I18N.get("memorySaved",language.value));}
      $("wsMemoryForm").reset();delete $("wsMemoryForm").dataset.editId;$("wsMemorySave").textContent=window.VYDRALIS_WORKSPACE_I18N.get("saveMemory",language.value);await loadWsMemories();
    }catch(err){memoryMessage(err.message,true);}
    finally{$("wsMemorySave").disabled=false;}
  });
  $("wsMemoryRefresh").addEventListener("click",loadWsMemories);

  const visualBucket="vydralis-visual-memory";
  const visionMessage=(message,bad=false)=>{const el=$("wsVisionMsg");if(el){el.textContent=message;el.style.color=bad?"#e39b9b":"#83c9a0";}};
  const bytesToHex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
  async function loadVisualMemory(){
    if(!session?.access_token)return;const list=$("wsVisionList");if(!list)return;
    list.innerHTML='<p class="workspace-status">Loading private images…</p>';
    try{
      const rows=await wsApi("/rest/v1/visual_memory_assets?select=id,storage_path,mime_type,byte_size,description,created_at&order=created_at.desc&limit=100");
      if(!Array.isArray(rows)||!rows.length){list.innerHTML='<p class="workspace-status">No images saved yet.</p>';return;}
      const cards=await Promise.all(rows.map(async row=>{
        const path=row.storage_path.split("/").map(encodeURIComponent).join("/");
        const response=await fetch(cfg.SUPABASE_URL+"/storage/v1/object/sign/"+visualBucket+"/"+path,{method:"POST",headers:{apikey:cfg.SUPABASE_ANON_KEY,authorization:"Bearer "+session.access_token,"content-type":"application/json"},body:JSON.stringify({expiresIn:900})});
        if(!response.ok)throw new Error("Could not create a private image preview.");
        const signed=await response.json();const imageUrl=cfg.SUPABASE_URL+"/storage/v1"+signed.signedURL;
        return '<article class="ws-vision-card"><img loading="lazy" src="'+escapeHtml(imageUrl)+'" alt="'+escapeHtml(row.description||"Private saved image")+'"><div><p>'+escapeHtml(row.description||"No description")+'</p><p>'+escapeHtml(row.mime_type)+" · "+Math.ceil(row.byte_size/1024)+' KB</p><button type="button" data-vision-delete="'+escapeHtml(row.id)+'" data-vision-path="'+escapeHtml(row.storage_path)+'">Delete image</button></div></article>';
      }));
      list.innerHTML=cards.join("");list.querySelectorAll("[data-vision-delete]").forEach(b=>b.addEventListener("click",()=>deleteVisualMemory(b.dataset.visionDelete,b.dataset.visionPath)));
    }catch(error){list.innerHTML='<p class="workspace-status">'+escapeHtml(error.message||"Could not load visual memory.")+'</p>';}
  }
  async function deleteVisualMemory(id,storagePath){
    if(!confirm("Delete this image from your private visual memory?"))return;visionMessage("Deleting…");
    try{
      const path=storagePath.split("/").map(encodeURIComponent).join("/");
      const object=await fetch(cfg.SUPABASE_URL+"/storage/v1/object/"+visualBucket+"/"+path,{method:"DELETE",headers:{apikey:cfg.SUPABASE_ANON_KEY,authorization:"Bearer "+session.access_token}});
      if(!object.ok&&object.status!==404)throw new Error("Storage deletion failed.");
      await wsApi("/rest/v1/visual_memory_assets?id=eq."+encodeURIComponent(id),{method:"DELETE",headers:{prefer:"return=minimal"}});
      visionMessage("Image deleted.");await loadVisualMemory();
    }catch(error){visionMessage(error.message||"Could not delete image.",true);}
  }
  const visionForm=$("wsVisionForm");
  if(visionForm)visionForm.addEventListener("submit",async event=>{
    event.preventDefault();const file=$("wsVisionFile").files?.[0],description=$("wsVisionDescription").value.trim();
    if(!file){visionMessage("Choose an image first.",true);return;}
    const types={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"};
    if(!types[file.type]){visionMessage("Only JPEG, PNG and WebP images are supported.",true);return;}
    if(file.size<1||file.size>10*1024*1024){visionMessage("Image must be smaller than 10 MB.",true);return;}
    if(!session?.user?.id||!session?.access_token){visionMessage("Sign in again to upload.",true);return;}
    const button=$("wsVisionUpload");button.disabled=true;visionMessage("Checking and uploading image…");
    const storagePath=session.user.id+"/"+crypto.randomUUID()+"."+types[file.type];
    const objectUrl=cfg.SUPABASE_URL+"/storage/v1/object/"+visualBucket+"/"+storagePath.split("/").map(encodeURIComponent).join("/");
    try{
      const digest=await crypto.subtle.digest("SHA-256",await file.arrayBuffer());const sha256=bytesToHex(digest);
      const upload=await fetch(objectUrl,{method:"POST",headers:{apikey:cfg.SUPABASE_ANON_KEY,authorization:"Bearer "+session.access_token,"content-type":file.type,"cache-control":"3600","x-upsert":"false"},body:file});
      if(!upload.ok){const detail=await upload.json().catch(()=>({}));throw new Error(detail.message||"Private image upload failed.");}
      try{await wsApi("/rest/v1/visual_memory_assets",{method:"POST",headers:{prefer:"return=minimal"},body:JSON.stringify({user_id:session.user.id,storage_path:storagePath,mime_type:file.type,byte_size:file.size,sha256,description})});}
      catch(error){await fetch(objectUrl,{method:"DELETE",headers:{apikey:cfg.SUPABASE_ANON_KEY,authorization:"Bearer "+session.access_token}});throw error;}
      visionForm.reset();visionMessage("Image saved in your private visual memory.");await loadVisualMemory();
    }catch(error){visionMessage(error.message||"Image upload failed.",true);}
    finally{button.disabled=false;}
  });
  $("wsVisionRefresh")?.addEventListener("click",loadVisualMemory);

  window.addEventListener("vydralis:language-change",()=>{if(session&&!$("wsMemoryPane").classList.contains("hidden"))loadWsMemories();});
  $("wsMemoryShowInactive").addEventListener("change",loadWsMemories);
  async function refreshBrainNotice(){
    const notice=$("wsBrainNotice");
    if(!notice||!cfg.API_URL)return;
    try{
      const response=await fetch(cfg.API_URL.replace(/\/$/,"")+"/api/brain/status",{cache:"no-store"});
      const status=await response.json().catch(()=>({}));
      const tr=window.VYDRALIS_WORKSPACE_I18N.get;notice.textContent=status.runtimeConfigured?(status.runtimeHealthy?(status.historyPersistenceConfigured?tr("brainConfigured",language.value):tr("brainNoPersistence",language.value)):tr("brainUnhealthy",language.value)):tr("brainUnavailable",language.value);
    }catch{
      notice.textContent=window.VYDRALIS_WORKSPACE_I18N.get("brainStatusError",language.value);
    }
  }
  async function requestBrainReply(message){
    if(!cfg.API_URL)throw new Error("VYDRALIS API is not configured.");
    const response=await fetch(cfg.API_URL.replace(/\/$/,"")+"/api/brain/chat",{
      method:"POST",
      headers:{"content-type":"application/json","authorization":"Bearer "+session.access_token},
      body:JSON.stringify({message,conversationId:currentConversation})
    });
    const result=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(result.error||"VYDRALIS BRAIN could not respond.");
    const bubble=document.createElement("div");
    bubble.className="workspace-message";
    bubble.textContent=String(result.reply||"");
    const label=document.createElement("small");
    label.textContent=result.historySaved===true?"VYDRALIS · saved":"VYDRALIS · not saved to history";if(Number(result.memorySuggestionsPending)>0)label.textContent+=" · "+Number(result.memorySuggestionsPending)+" "+window.VYDRALIS_WORKSPACE_I18N.get("memorySuggestionPending",language.value);
    bubble.appendChild(label);
    $("wsMessages").appendChild(bubble);
    if(window.VYDRALIS_VOICE?.speakReplies) window.VYDRALIS_VOICE.speak(bubble.textContent.replace(/VYDRALIS.*$/,""));
    $("wsMessages").scrollTop=$("wsMessages").scrollHeight;
  }
  // Native browser voice input/output integrated into the same conversation thread.
  (() => {
    const mic=$("wsMic"),speaker=$("wsSpeakToggle"),status=$("wsVoiceStatus"),input=$("wsInput");
    const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    let recognition=null,listening=false;
    const voice={speakReplies:false,speak(text){
      if(!("speechSynthesis" in window)||!text)return;
      window.speechSynthesis.cancel();
      const utterance=new SpeechSynthesisUtterance(String(text).slice(0,5000));
      utterance.lang=language.value==="ru"?"ru-RU":language.value==="tg"?"tg-TJ":language.value==="nl"?"nl-NL":"en-US";
      window.VYDRALIS_BRAIN?.bindUtterance(utterance);
      window.speechSynthesis.speak(utterance);
    }};
    window.VYDRALIS_VOICE=voice;
    if(!mic)return;
    speaker?.addEventListener("click",()=>{voice.speakReplies=!voice.speakReplies;speaker.classList.toggle("active",voice.speakReplies);speaker.setAttribute("aria-pressed",String(voice.speakReplies));status.textContent=voice.speakReplies?"Spoken replies enabled.":"Spoken replies disabled.";});
    if(!SpeechRecognition){mic.disabled=true;mic.title="Voice input is not supported in this browser";status.textContent="Voice input is unavailable in this browser. Text chat remains available.";return;}
    recognition=new SpeechRecognition();recognition.interimResults=true;recognition.continuous=false;recognition.lang=language.value==="ru"?"ru-RU":language.value==="tg"?"tg-TJ":language.value==="nl"?"nl-NL":"en-US";
    recognition.onstart=()=>{listening=true;mic.classList.add("recording");mic.textContent="■";status.textContent="Listening… tap stop when finished.";window.VYDRALIS_BRAIN?.setSpeaking(true);};
    recognition.onresult=(event)=>{let finalText="",interim="";for(let i=event.resultIndex;i<event.results.length;i++){const part=event.results[i][0].transcript;if(event.results[i].isFinal)finalText+=part;else interim+=part;}if(finalText)input.value=(input.value+" "+finalText).trim();status.textContent=interim?"Hearing: "+interim:"Voice captured. Send it or continue editing.";};
    recognition.onerror=(event)=>{status.textContent=event.error==="not-allowed"?"Microphone permission was denied.":("Voice input error: "+event.error);};
    recognition.onend=()=>{listening=false;mic.classList.remove("recording");mic.textContent="🎙";window.VYDRALIS_BRAIN?.setSpeaking(false);};
    mic.addEventListener("click",()=>{try{if(listening)recognition.stop();else{recognition.lang=language.value==="ru"?"ru-RU":language.value==="tg"?"tg-TJ":language.value==="nl"?"nl-NL":"en-US";recognition.start();}}catch(error){status.textContent=error.message;}});
    mic.title="Tap to dictate a message.";
  })();
  $("wsComposer").addEventListener("submit",async e=>{
    e.preventDefault();const content=$("wsInput").value.trim();if(!content)return;
    const sendButton=$("wsComposer").querySelector("button");sendButton.disabled=true;sendButton.textContent="…";
    try{if(!currentConversation)await createWsConversation();
      await wsApi("/rest/v1/messages",{method:"POST",headers:{"prefer":"return=minimal"},body:JSON.stringify({conversation_id:currentConversation,user_id:session.user.id,role:"user",content})});
      await wsApi("/rest/v1/conversations?id=eq."+encodeURIComponent(currentConversation),{method:"PATCH",headers:{"prefer":"return=minimal"},body:JSON.stringify({title:content.slice(0,48),updated_at:new Date().toISOString()})});
      $("wsInput").value="";await openWsConversation(currentConversation);try{await requestBrainReply(content);}catch(brainError){showToast(window.VYDRALIS_WORKSPACE_I18N.get("messageSaved",language.value)+brainError.message,true);}
    }catch(err){showToast(err.message,true);}finally{sendButton.disabled=false;sendButton.textContent="↑";$("wsInput").focus();}
  });
  $("wsProfileForm").addEventListener("submit",async e=>{
    e.preventDefault();try{await wsApi("/rest/v1/user_profiles?on_conflict=id",{method:"POST",headers:{"prefer":"resolution=merge-duplicates,return=minimal"},body:JSON.stringify({id:session.user.id,display_name:$("wsName").value.trim(),preferred_language:$("wsLanguage").value,updated_at:new Date().toISOString()})});language.value=$("wsLanguage").value;applyLanguage(language.value);wsToast(window.VYDRALIS_WORKSPACE_I18N.get("profileSaved",language.value));}catch(err){wsToast(err.message);}
  });
  $("wsSignOut").addEventListener("click",async()=>{
    try{await api("/auth/v1/logout",{method:"POST",headers:{authorization:"Bearer "+session.access_token},body:"{}"});}catch{}
    localStorage.removeItem("vydralis_session");setUser(null);showToast(window.VYDRALIS_WORKSPACE_I18N.get("signedOut",language.value));
  });

})();
