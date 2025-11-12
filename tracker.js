// tracker.js - Футуристичный трекер CTR
class CTRTracker {
    constructor(testId, options = {}) {
        this.testId = testId;
        this.backendUrl = 'https://script.google.com/macros/s/AKfycbzCM6irmJOxAn0HhmOYB2ozCSfnxoZ_DenFYsiaPZwi8kjt0cY1rFOzM1Z6r082z5CHoA/exec';
        this.variant = Math.random() > 0.5 ? 'A' : 'B';
        this.options = options;
        this.tracked = false;
        
        // Настройки по умолчанию
        this.config = {
            autoTrack: true,
            trackAllClicks: true,
            clickSelectors: ['button', 'a', '[data-ctr-track]'],
            sessionDuration: 30 * 60 * 1000, // 30 минут
            ...options
        };
    }

    // Инициализация трекера
    init() {
        if (this.tracked) return;
        
        this.tracked = true;
        this.sessionId = this.generateSessionId();
        
        // Отслеживание показов
        this.trackImpression();
        
        // Отслеживание кликов
        if (this.config.trackAllClicks) {
            this.setupClickTracking();
        }
        
        // Отслеживание ухода со страницы
        this.setupPageUnload();
        
        console.log(`🚀 CTR Tracker initialized - Variant ${this.variant}`);
    }

    // Генерация ID сессии
    generateSessionId() {
        return 'session_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
    }

    // Отслеживание показа
    async trackImpression() {
        const data = {
            action: 'track_impression',
            testId: this.testId,
            variant: this.variant,
            sessionId: this.sessionId,
            timestamp: Date.now(),
            url: window.location.href,
            userAgent: navigator.userAgent
        };

        await this.sendData(data);
    }

    // Отслеживание клика
    async trackClick(element = null) {
        const data = {
            action: 'track_click',
            testId: this.testId,
            variant: this.variant,
            sessionId: this.sessionId,
            timestamp: Date.now(),
            url: window.location.href,
            elementText: element?.textContent?.trim().substring(0, 100) || '',
            elementType: element?.tagName?.toLowerCase() || 'unknown'
        };

        await this.sendData(data);
        
        // Визуальная обратная связь
        this.showClickFeedback(element);
    }

    // Настройка отслеживания кликов
    setupClickTracking() {
        document.addEventListener('click', (e) => {
            const element = e.target;
            
            // Проверяем, нужно ли отслеживать этот элемент
            if (this.shouldTrackElement(element)) {
                // Неблокирующая отправка
                setTimeout(() => this.trackClick(element), 0);
            }
        }, { capture: true });
    }

    // Проверка элемента для отслеживания
    shouldTrackElement(element) {
        // Проверяем селекторы
        const matchesSelector = this.config.clickSelectors.some(selector => {
            return element.matches?.(selector) || element.closest?.(selector);
        });
        
        if (!matchesSelector) return false;
        
        // Исключаем элементы навигации
        const href = element.getAttribute?.('href');
        if (href && (href.startsWith('#') || href.startsWith('javascript:'))) {
            return false;
        }
        
        return true;
    }

    // Визуальная обратная связь при клике
    showClickFeedback(element) {
        if (!element) return;
        
        const rect = element.getBoundingClientRect();
        const feedback = document.createElement('div');
        
        feedback.style.cssText = `
            position: fixed;
            left: ${rect.left + rect.width/2}px;
            top: ${rect.top + rect.height/2}px;
            width: 4px;
            height: 4px;
            background: var(--neon-blue);
            border-radius: 50%;
            pointer-events: none;
            z-index: 10000;
            box-shadow: 0 0 20px var(--neon-blue);
            animation: clickPulse 0.6s ease-out forwards;
        `;
        
        // Добавляем CSS анимацию
        if (!document.querySelector('#ctr-tracker-styles')) {
            const style = document.createElement('style');
            style.id = 'ctr-tracker-styles';
            style.textContent = `
                @keyframes clickPulse {
                    0% {
                        transform: scale(1);
                        opacity: 1;
                    }
                    100% {
                        transform: scale(20);
                        opacity: 0;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        document.body.appendChild(feedback);
        
        // Удаляем элемент после анимации
        setTimeout(() => {
            if (feedback.parentNode) {
                feedback.parentNode.removeChild(feedback);
            }
        }, 600);
    }

    // Отслеживание ухода со страницы
    setupPageUnload() {
        let beforeUnloadTriggered = false;
        
        const handleUnload = () => {
            if (!beforeUnloadTriggered) {
                beforeUnloadTriggered = true;
                this.trackPageExit();
            }
        };
        
        // Разные события для разных браузеров
        window.addEventListener('beforeunload', handleUnload);
        window.addEventListener('pagehide', handleUnload);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'hidden') {
                handleUnload();
            }
        });
    }

    // Отслеживание выхода со страницы
    async trackPageExit() {
        const data = {
            action: 'track_exit',
            testId: this.testId,
            variant: this.variant,
            sessionId: this.sessionId,
            timestamp: Date.now(),
            url: window.location.href,
            timeOnPage: Date.now() - this.sessionStartTime
        };

        // Используем navigator.sendBeacon для надежной отправки при выходе
        if (navigator.sendBeacon) {
            const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
            navigator.sendBeacon(this.backendUrl, blob);
        } else {
            // Fallback для старых браузеров
            await this.sendData(data, true); // sync = true
        }
    }

    // Отправка данных на сервер
    async sendData(data, sync = false) {
        const send = async () => {
            try {
                const response = await fetch(this.backendUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(data)
                });
                
                if (!response.ok) {
                    console.warn('CTR Tracker: Failed to send data');
                }
            } catch (error) {
                console.warn('CTR Tracker: Network error', error);
            }
        };
        
        if (sync) {
            // Синхронная отправка (для событий выхода)
            send().catch(() => {});
        } else {
            // Асинхронная отправка
            send();
        }
    }

    // Ручное отслеживание клика
    trackManualClick(element = null) {
        this.trackClick(element);
    }

    // Установка пользовательского варианта
    setVariant(variant) {
        if (['A', 'B'].includes(variant)) {
            this.variant = variant;
        }
    }

    // Получение текущего варианта
    getVariant() {
        return this.variant;
    }

    // Деструктор
    destroy() {
        this.tracked = false;
        // Очищаем обработчики событий
        document.removeEventListener('click', this.clickHandler);
        window.removeEventListener('beforeunload', this.unloadHandler);
    }
}

// Автоматическая инициализация при загрузке DOM
document.addEventListener('DOMContentLoaded', function() {
    // Ищем скрипты с data-ctr-test-id
    const trackerScripts = document.querySelectorAll('script[data-ctr-test-id]');
    
    trackerScripts.forEach(script => {
        const testId = script.getAttribute('data-ctr-test-id');
        const variantA = script.getAttribute('data-variant-a');
        const variantB = script.getAttribute('data-variant-b');
        
        if (testId) {
            new CTRTracker(testId, {
                variantA: variantA,
                variantB: variantB
            }).init();
        }
    });
});

// Глобальный доступ для ручного управления
window.CTRTracker = CTRTracker;
