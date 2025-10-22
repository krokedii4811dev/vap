// Инициализация Telegram Web App
if (window.Telegram?.WebApp) {
    const tg = window.Telegram.WebApp;
    tg.ready();
    tg.expand();
    tg.disableVerticalSwipes();
}

// Основные элементы
const vapeDevice = document.getElementById('vapeDevice');
const indicatorFill = document.getElementById('indicatorFill');
const canvas = document.getElementById('smokeCanvas');
const ctx = canvas.getContext('2d', { alpha: true });
const mainScreen = document.getElementById('mainScreen');
const shopScreen = document.getElementById('shopScreen');
const shopBtn = document.getElementById('shopBtn');
const backBtn = document.getElementById('backBtn');
const selectBtn = document.getElementById('selectBtn');
const carousel = document.getElementById('carousel');
const carouselDots = document.getElementById('carouselDots');

// Настройка Canvas
function setupCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = window.innerWidth * dpr;
    canvas.height = window.innerHeight * dpr;
    canvas.style.width = window.innerWidth + 'px';
    canvas.style.height = window.innerHeight + 'px';
    ctx.scale(dpr, dpr);
}

// Данные вейпов
const vapes = [
    {
        name: 'Мятный Фриз',
        desc: 'Освежающая мята',
        color1: '#4facfe',
        color2: '#00f2fe'
    },
    {
        name: 'Тропик Микс', 
        desc: 'Фруктовый взрыв',
        color1: '#fa709a',
        color2: '#fee140'
    },
    {
        name: 'Ягодный Смузи',
        desc: 'Сладкие ягоды', 
        color1: '#a8edea',
        color2: '#fed6e3'
    },
    {
        name: 'Дыня Айс',
        desc: 'Холодная дыня',
        color1: '#c2e9fb', 
        color2: '#a1c4fd'
    },
    {
        name: 'Виноград',
        desc: 'Сочный виноград',
        color1: '#f093fb',
        color2: '#f5576c'
    }
];

// Система частиц для пара
class SmokeParticle {
    constructor(x, y, intensity) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 2 * intensity;
        this.vy = Math.random() * 3 + 1;
        this.size = Math.random() * 15 + 5;
        this.maxSize = this.size * (2 + intensity);
        this.life = Math.random() * 60 + 80;
        this.maxLife = this.life;
        this.opacity = Math.random() * 0.8 + 0.2;
        this.expansion = 0.02 + intensity * 0.03;
    }

    update() {
        this.x += this.vx;
        this.y -= this.vy;
        this.vx *= 0.98;
        this.vy *= 0.995;
        this.size = Math.min(this.size + this.expansion, this.maxSize);
        this.life--;
        this.opacity = (this.life / this.maxLife) * 0.8;
    }

    draw(ctx) {
        const lifeRatio = this.life / this.maxLife;
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.size);
        gradient.addColorStop(0, \`rgba(200, 200, 200, \${this.opacity * lifeRatio})\`);
        gradient.addColorStop(0.5, \`rgba(160, 160, 160, \${this.opacity * lifeRatio * 0.6})\`);
        gradient.addColorStop(1, \`rgba(120, 120, 120, 0)\`);

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }

    isDead() {
        return this.life <= 0;
    }
}

// Управление частицами
class SmokeSystem {
    constructor() {
        this.particles = [];
        this.isActive = false;
        this.intensity = 0;
    }

    start(intensity) {
        this.isActive = true;
        this.intensity = intensity;
    }

    stop() {
        this.isActive = false;
    }

    update() {
        // ИСПРАВЛЕНИЕ: Генерируем частицы только СВЕРХУ экрана
        if (this.isActive && this.intensity > 0) {
            const particleCount = Math.floor(this.intensity * 8); // Больше частиц
            for (let i = 0; i < particleCount; i++) {
                // Частицы появляются в верхней части экрана конусом
                const baseX = window.innerWidth / 2;
                const spread = 30 + this.intensity * 50; // Расширение конуса
                const x = baseX + (Math.random() - 0.5) * spread;
                const y = -10; // Начинаем сверху экрана

                this.particles.push(new SmokeParticle(x, y, this.intensity));
            }
        }

        // Обновляем все частицы
        this.particles.forEach(particle => particle.update());

        // Удаляем мертвые частицы
        this.particles = this.particles.filter(particle => !particle.isDead());
    }

    draw(ctx) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        this.particles.forEach(particle => particle.draw(ctx));
    }
}

// Создание системы пара
const smokeSystem = new SmokeSystem();

// Переменные для затяжки
let isDragging = false;
let dragProgress = 0;
let animationId = null;

// ИСПРАВЛЕННАЯ логика затяжки
function startDrag(e) {
    e.preventDefault();
    if (isDragging) return; // Предотвращаем двойную активацию

    isDragging = true;
    dragProgress = 0;
    vapeDevice.classList.add('shaking');

    // Запускаем анимацию один раз
    if (!animationId) {
        animate();
    }
}

function updateDrag(e) {
    if (!isDragging) return;

    e.preventDefault();

    // Увеличиваем прогресс затяжки
    dragProgress = Math.min(dragProgress + 0.015, 1); // Медленнее заполнение

    // Обновляем индикатор
    indicatorFill.style.height = \`\${dragProgress * 100}%\`;

    // Затемняем фон в зависимости от прогресса
    const bgOpacity = 0.3 * dragProgress;
    document.body.style.background = \`linear-gradient(135deg, 
        rgba(245, 247, 250, \${1 - bgOpacity}) 0%, 
        rgba(227, 232, 239, \${1 - bgOpacity}) 100%)\`;

    // Запускаем пар только если достаточный прогресс
    if (dragProgress > 0.1) {
        smokeSystem.start(dragProgress);
    }
}

function endDrag(e) {
    if (!isDragging) return;

    isDragging = false;
    vapeDevice.classList.remove('shaking');

    // Создаем финальный выброс пара
    if (dragProgress > 0.2) {
        smokeSystem.start(dragProgress * 1.5);

        // Останавливаем генерацию новых частиц через время
        setTimeout(() => {
            smokeSystem.stop();
        }, 200);
    }

    // Сброс интерфейса
    setTimeout(() => {
        dragProgress = 0;
        indicatorFill.style.height = '0%';
        document.body.style.background = '';
    }, 300);
}

// События для мыши
vapeDevice.addEventListener('mousedown', startDrag);
document.addEventListener('mousemove', updateDrag);
document.addEventListener('mouseup', endDrag);

// События для тач-устройств  
vapeDevice.addEventListener('touchstart', startDrag, { passive: false });
document.addEventListener('touchmove', updateDrag, { passive: false });
document.addEventListener('touchend', endDrag, { passive: false });

// Основная анимация
function animate() {
    smokeSystem.update();
    smokeSystem.draw(ctx);
    animationId = requestAnimationFrame(animate);
}

// Переменные магазина
let currentVapeIndex = 0;
let currentCarouselIndex = 0;

// Создание карточек вейпов
function createVapeCards() {
    carousel.innerHTML = '';
    carouselDots.innerHTML = '';

    vapes.forEach((vape, index) => {
        // Создаем карточку
        const card = document.createElement('div');
        card.className = \`vape-card \${index === 0 ? 'active' : ''}\`;
        card.style.background = \`linear-gradient(135deg, \${vape.color1} 0%, \${vape.color2} 100%)\`;
        card.innerHTML = \`
            <h3>\${vape.name}</h3>
            <p>\${vape.desc}</p>
        \`;

        card.addEventListener('click', () => {
            currentCarouselIndex = index;
            updateCarousel();
        });

        carousel.appendChild(card);

        // Создаем индикатор
        const dot = document.createElement('div');
        dot.className = \`dot \${index === 0 ? 'active' : ''}\`;
        dot.addEventListener('click', () => {
            currentCarouselIndex = index;
            updateCarousel();
            scrollToCard(index);
        });

        carouselDots.appendChild(dot);
    });
}

// Обновление карусели
function updateCarousel() {
    const cards = document.querySelectorAll('.vape-card');
    const dots = document.querySelectorAll('.dot');

    cards.forEach((card, index) => {
        card.classList.toggle('active', index === currentCarouselIndex);
    });

    dots.forEach((dot, index) => {
        dot.classList.toggle('active', index === currentCarouselIndex);
    });
}

// Скролл к карточке
function scrollToCard(index) {
    const cards = document.querySelectorAll('.vape-card');
    if (cards[index]) {
        cards[index].scrollIntoView({ 
            behavior: 'smooth', 
            block: 'nearest',
            inline: 'center' 
        });
    }
}

// Обработка скролла карусели
carousel.addEventListener('scroll', () => {
    const cards = document.querySelectorAll('.vape-card');
    const carouselRect = carousel.getBoundingClientRect();
    const centerX = carouselRect.left + carouselRect.width / 2;

    let closestIndex = 0;
    let closestDistance = Infinity;

    cards.forEach((card, index) => {
        const cardRect = card.getBoundingClientRect();
        const cardCenterX = cardRect.left + cardRect.width / 2;
        const distance = Math.abs(centerX - cardCenterX);

        if (distance < closestDistance) {
            closestDistance = distance;
            closestIndex = index;
        }
    });

    if (closestIndex !== currentCarouselIndex) {
        currentCarouselIndex = closestIndex;
        updateCarousel();
    }
});

// Смена экранов
function showShop() {
    mainScreen.classList.remove('active');
    shopScreen.classList.add('active');
}

function showMain() {
    shopScreen.classList.remove('active');
    mainScreen.classList.add('active');
}

// Выбор вейпа
function selectVape() {
    currentVapeIndex = currentCarouselIndex;
    const selectedVape = vapes[currentVapeIndex];

    // Обновляем цвет устройства
    const vapeBody = document.querySelector('.vape-body');
    vapeBody.style.background = \`linear-gradient(135deg, \${selectedVape.color1} 0%, \${selectedVape.color2} 100%)\`;

    // Показываем главный экран
    showMain();
}

// События кнопок
shopBtn.addEventListener('click', showShop);
backBtn.addEventListener('click', showMain);
selectBtn.addEventListener('click', selectVape);

// Инициализация
function init() {
    setupCanvas();
    createVapeCards();

    // Настройка начального вейпа
    const initialVape = vapes[currentVapeIndex];
    const vapeBody = document.querySelector('.vape-body');
    vapeBody.style.background = \`linear-gradient(135deg, \${initialVape.color1} 0%, \${initialVape.color2} 100%)\`;

    // Запускаем анимацию
    animate();
}

// Обработка изменения размера окна
window.addEventListener('resize', () => {
    setupCanvas();
});

// Предотвращение скролла
document.addEventListener('touchmove', (e) => {
    if (e.target.closest('.carousel')) return;
    e.preventDefault();
}, { passive: false });

// Запуск приложения
document.addEventListener('DOMContentLoaded', init);