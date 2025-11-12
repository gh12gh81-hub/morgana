// script.js - Футуристичный CTR тестер
class CTRPlatform {
    constructor() {
        this.backendUrl = 'https://script.google.com/macros/s/AKfycbzCM6irmJOxAn0HhmOYB2ozCSfnxoZ_DenFYsiaPZwi8kjt0cY1rFOzM1Z6r082z5CHoA/exec';
        this.currentTestId = null;
        this.resultsInterval = null;
    }

    // Создание нового теста
    async createTest() {
        const testName = document.getElementById('testName').value;
        const variantA = document.getElementById('variantA').value;
        const variantB = document.getElementById('variantB').value;

        if (!testName || !variantA || !variantB) {
            this.showNotification('Please fill all fields', 'error');
            return;
        }

        const loader = document.getElementById('createLoader');
        const btnText = document.querySelector('.btn-text');
        
        btnText.textContent = 'INITIALIZING...';
        loader.style.display = 'inline-block';

        try {
            const response = await fetch(this.backendUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'create_test',
                    testName: testName,
                    variantA: variantA,
                    variantB: variantB
                })
            });

            const result = await response.json();
            
            if (result.testId) {
                this.currentTestId = result.testId;
                this.showTestCode(result.testId, variantA, variantB);
                this.showNotification('Test launched successfully!', 'success');
            } else {
                throw new Error('Failed to create test');
            }
        } catch (error) {
            console.error('Error creating test:', error);
            this.showNotification('Failed to create test', 'error');
        } finally {
            btnText.textContent = 'LAUNCH TEST';
            loader.style.display = 'none';
        }
    }

    // Показать код для внедрения
    showTestCode(testId, variantA, variantB) {
        const embedCode = `<!-- CTR Test Platform -->
<script src="tracker.js"></script>
<script>
    new CTRTracker('${testId}', {
        variantA: '${variantA}',
        variantB: '${variantB}'
    }).init();
</script>`;

        document.getElementById('embedCode').value = embedCode;
        document.getElementById('testCodeCard').style.display = 'block';
        
        // Плавная прокрутка к результатам
        document.getElementById('testCodeCard').scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });
    }

    // Просмотр результатов в реальном времени
    async viewResults() {
        if (!this.currentTestId) return;

        document.getElementById('resultsCard').style.display = 'block';
        document.getElementById('resultsCard').scrollIntoView({ 
            behavior: 'smooth',
            block: 'start'
        });

        // Запускаем периодическое обновление результатов
        this.updateResults();
        this.resultsInterval = setInterval(() => this.updateResults(), 5000);
    }

    // Обновление статистики
    async updateResults() {
        if (!this.currentTestId) return;

        try {
            const response = await fetch(`${this.backendUrl}?action=get_results&testId=${this.currentTestId}`);
            const data = await response.json();

            if (data.success) {
                this.displayResults(data.results);
            }
        } catch (error) {
            console.error('Error fetching results:', error);
        }
    }

    // Отображение результатов с анимациями
    displayResults(results) {
        // Основные метрики
        this.animateCounter('totalImpressions', results.totalImpressions);
        this.animateCounter('totalClicks', results.totalClicks);
        
        // CTR
        const overallCTR = results.totalImpressions > 0 ? 
            (results.totalClicks / results.totalImpressions * 100).toFixed(2) : 0;
        this.animateCounter('overallCTR', overallCTR, '%');

        // CTR по вариантам
        const ctrA = results.impressionsA > 0 ? 
            (results.clicksA / results.impressionsA * 100).toFixed(2) : 0;
        const ctrB = results.impressionsB > 0 ? 
            (results.clicksB / results.impressionsB * 100).toFixed(2) : 0;

        document.getElementById('ctrA').textContent = ctrA + '%';
        document.getElementById('ctrB').textContent = ctrB + '%';
        
        document.getElementById('detailsA').textContent = 
            `${results.clicksA} clicks / ${results.impressionsA} impressions`;
        document.getElementById('detailsB').textContent = 
            `${results.clicksB} clicks / ${results.impressionsB} impressions`;

        // Анимированные графики
        this.animateChart('variantA', ctrA);
        this.animateChart('variantB', ctrB);

        // Дополнительная статистика
        this.calculateAdvancedMetrics(results, ctrA, ctrB);
    }

    // Анимация счетчиков
    animateCounter(elementId, targetValue, suffix = '') {
        const element = document.getElementById(elementId);
        const currentValue = parseFloat(element.textContent) || 0;
        const duration = 1000;
        const steps = 60;
        const stepValue = (targetValue - currentValue) / steps;
        let currentStep = 0;

        const timer = setInterval(() => {
            currentStep++;
            const newValue = currentValue + (stepValue * currentStep);
            
            if (currentStep >= steps) {
                element.textContent = targetValue + suffix;
                clearInterval(timer);
            } else {
                element.textContent = newValue.toFixed(0) + suffix;
            }
        }, duration / steps);
    }

    // Анимация графиков
    animateChart(variant, ctr) {
        const bars = document.querySelectorAll(`.chart-bar.${variant}`);
        bars.forEach(bar => {
            const height = Math.min(ctr * 2, 100); // Масштабируем для визуализации
            bar.style.height = height + '%';
            bar.setAttribute('data-value', ctr + '%');
            
            // Добавляем свечение для лучшего варианта
            if (ctr > 5) { // Порог для "хорошего" CTR
                bar.style.boxShadow = '0 0 20px var(--neon-blue)';
            }
        });
    }

    // Расчет продвинутых метрик
    calculateAdvancedMetrics(results, ctrA, ctrB) {
        // Уверенность в результатах
        const confidence = this.calculateConfidence(results);
        document.getElementById('confidence').textContent = confidence + '%';

        // Улучшение
        const improvement = ctrA > 0 ? ((ctrB - ctrA) / ctrA * 100).toFixed(1) : 0;
        document.getElementById('improvement').textContent = improvement + '%';

        // Рекомендация
        const recommendation = this.getRecommendation(ctrA, ctrB, confidence);
        document.getElementById('recommendation').textContent = recommendation;

        // Распределение трафика
        const totalImp = results.impressionsA + results.impressionsB;
        const splitA = totalImp > 0 ? Math.round((results.impressionsA / totalImp) * 100) : 50;
        const splitB = 100 - splitA;
        document.getElementById('trafficSplit').textContent = `${splitA}/${splitB}`;
    }

    // Расчет статистической значимости
    calculateConfidence(results) {
        if (results.impressionsA < 100 || results.impressionsB < 100) {
            return 0;
        }
        
        // Упрощенный расчет уверенности
        const baseConfidence = Math.min(
            (results.impressionsA + results.impressionsB) / 1000 * 100,
            95
        );
        
        return Math.round(baseConfidence);
    }

    // Генерация рекомендаций
    getRecommendation(ctrA, ctrB, confidence) {
        if (confidence < 80) {
            return 'Collect more data...';
        }
        
        if (ctrB > ctrA * 1.1) {
            return 'Switch to Variant B 🎉';
        } else if (ctrA > ctrB * 1.1) {
            return 'Stick with Variant A ✅';
        } else {
            return 'No significant difference';
        }
    }

    // Копирование кода
    async copyCode() {
        const codeTextarea = document.getElementById('embedCode');
        codeTextarea.select();
        
        try {
            await navigator.clipboard.writeText(codeTextarea.value);
            this.showNotification('Code copied to clipboard!', 'success');
        } catch (err) {
            console.error('Failed to copy code:', err);
            this.showNotification('Failed to copy code', 'error');
        }
    }

    // Сброс теста
    async resetTest() {
        if (!this.currentTestId) return;
        
        if (confirm('Are you sure you want to reset this test? All data will be lost.')) {
            try {
                await fetch(this.backendUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        action: 'reset_test',
                        testId: this.currentTestId
                    })
                });
                
                this.showNotification('Test reset successfully', 'success');
                this.currentTestId = null;
                document.getElementById('resultsCard').style.display = 'none';
                
                if (this.resultsInterval) {
                    clearInterval(this.resultsInterval);
                }
            } catch (error) {
                console.error('Error resetting test:', error);
                this.showNotification('Failed to reset test', 'error');
            }
        }
    }

    // Экспорт данных
    async exportData() {
        if (!this.currentTestId) return;
        
        try {
            const response = await fetch(`${this.backendUrl}?action=export_data&testId=${this.currentTestId}`);
            const data = await response.json();
            
            if (data.success) {
                const csvContent = this.convertToCSV(data.results);
                this.downloadCSV(csvContent, `ctr-test-${this.currentTestId}.csv`);
                this.showNotification('Data exported successfully!', 'success');
            }
        } catch (error) {
            console.error('Error exporting data:', error);
            this.showNotification('Failed to export data', 'error');
        }
    }

    // Конвертация в CSV
    convertToCSV(data) {
        const headers = ['Metric', 'Variant A', 'Variant B', 'Total'];
        const rows = [
            ['Impressions', data.impressionsA, data.impressionsB, data.totalImpressions],
            ['Clicks', data.clicksA, data.clicksB, data.totalClicks],
            ['CTR', data.ctrA + '%', data.ctrB + '%', data.overallCTR + '%']
        ];
        
        return [headers, ...rows].map(row => row.join(',')).join('\n');
    }

    // Скачивание CSV
    downloadCSV(content, filename) {
        const blob = new Blob([content], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        window.URL.revokeObjectURL(url);
    }

    // Система уведомлений
    showNotification(message, type = 'info') {
        // Создаем элемент уведомления
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div class="notification-content">
                <span class="notification-icon">${this.getNotificationIcon(type)}</span>
                <span class="notification-message">${message}</span>
            </div>
        `;

        // Добавляем стили
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--glass-bg);
            backdrop-filter: blur(20px);
            border: 1px solid ${this.getNotificationColor(type)};
            border-radius: 12px;
            padding: 1rem 1.5rem;
            color: white;
            z-index: 1000;
            transform: translateX(400px);
            transition: transform 0.3s ease;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
        `;

        document.body.appendChild(notification);

        // Анимация появления
        setTimeout(() => {
            notification.style.transform = 'translateX(0)';
        }, 100);

        // Автоматическое скрытие
        setTimeout(() => {
            notification.style.transform = 'translateX(400px)';
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 300);
        }, 4000);
    }

    getNotificationIcon(type) {
        const icons = {
            success: '✅',
            error: '❌',
            info: 'ℹ️',
            warning: '⚠️'
        };
        return icons[type] || icons.info;
    }

    getNotificationColor(type) {
        const colors = {
            success: 'var(--neon-blue)',
            error: 'var(--neon-pink)',
            info: 'var(--neon-purple)',
            warning: '#ffa500'
        };
        return colors[type] || colors.info;
    }
}

// Инициализация платформы
const ctrPlatform = new CTRPlatform();

// Глобальные функции для HTML
function createTest() {
    ctrPlatform.createTest();
}

function viewResults() {
    ctrPlatform.viewResults();
}

function copyCode() {
    ctrPlatform.copyCode();
}

function resetTest() {
    ctrPlatform.resetTest();
}

function exportData() {
    ctrPlatform.exportData();
}

// Обработчики клавиш
document.addEventListener('DOMContentLoaded', function() {
    // Enter для создания теста
    document.addEventListener('keypress', function(e) {
        if (e.key === 'Enter' && document.getElementById('testName').matches(':focus')) {
            createTest();
        }
    });

    // Плавное появление элементов при загрузке
    const elements = document.querySelectorAll('.glass-card');
    elements.forEach((element, index) => {
        element.style.opacity = '0';
        element.style.transform = 'translateY(20px)';
        
        setTimeout(() => {
            element.style.transition = 'all 0.6s ease';
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }, index * 200);
    });
});
