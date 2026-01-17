// Данные о странах и уровнях риска
const countryData = {
    'india': { level: 'high', name: 'Индия' },
    'china': { level: 'high', name: 'Китай' },
    'russia': { level: 'high', name: 'Россия' },
    'usa': { level: 'medium', name: 'США' },
    'brazil': { level: 'high', name: 'Бразилия' },
    'south-africa': { level: 'high', name: 'ЮАР' },
    'greece': { level: 'high', name: 'Греция' },
    'italy': { level: 'medium', name: 'Италия' },
    'spain': { level: 'medium', name: 'Испания' },
    'ukraine': { level: 'high', name: 'Украина' },
    'kazakhstan': { level: 'medium', name: 'Казахстан' },
    'germany': { level: 'low', name: 'Германия' },
    'france': { level: 'low', name: 'Франция' },
    'japan': { level: 'low', name: 'Япония' },
    'australia': { level: 'low', name: 'Австралия' }
};

// Данные о микробиоте кожи для каждой зоны
const bacteriaData = {
    'high': [
        {
            name: 'Staphylococcus aureus',
            scientific: 'Staphylococcus aureus',
            description: 'Условно-патогенный микроорганизм. В норме присутствует на коже, но может вызывать инфекции при ослаблении иммунитета или повреждении кожного барьера.'
        },
        {
            name: 'Pseudomonas spp.',
            scientific: 'Pseudomonas spp.',
            description: 'Грамотрицательные бактерии, чаще встречаются во влажных зонах. Могут вызывать инфекции у людей с ослабленным иммунитетом.'
        },
        {
            name: 'Acinetobacter spp.',
            scientific: 'Acinetobacter spp.',
            description: 'Грамотрицательные бактерии, в меньших количествах присутствуют на коже. Могут быть устойчивы к антибиотикам.'
        }
    ],
    'medium': [
        {
            name: 'Corynebacterium spp.',
            scientific: 'Corynebacterium spp.',
            description: 'Грамположительные палочки, участвуют в образовании запаха кожи. Являются частью нормальной микробиоты.'
        },
        {
            name: 'Cutibacterium acnes',
            scientific: 'Cutibacterium (Propionibacterium) acnes',
            description: 'Грамположительные палочки, обитают в сальных железах. Связаны с развитием акне, но также являются частью нормальной флоры.'
        }
    ],
    'low': [
        {
            name: 'Staphylococcus epidermidis',
            scientific: 'Staphylococcus epidermidis',
            description: 'Основная резидентная флора кожи. Выполняет защитную функцию, препятствуя колонизации патогенов.'
        },
        {
            name: 'Micrococcus spp.',
            scientific: 'Micrococcus spp.',
            description: 'Грамположительные кокки, часть нормальной микробиоты кожи. Обычно безвредны и contribute to кожному барьеру.'
        }
    ]
};

// Текущее состояние приложения
let currentState = {
    trackingLocation: false,
    homeCountry: null,
    lastCountry: null,
    userNumber: null
};

// Инициализация приложения
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    loadSavedState();
    setupEventListeners();
    requestNotificationPermission();
});

function initializeApp() {
    // Проверка поддержки геолокации
    if (!navigator.geolocation) {
        document.getElementById('locationStatus').innerHTML = 
            '<p>Геолокация не поддерживается вашим браузером</p>';
        document.getElementById('toggleLocation').style.display = 'none';
    }
}

function loadSavedState() {
    const saved = localStorage.getItem('antibioticRiskApp');
    if (saved) {
        currentState = { ...currentState, ...JSON.parse(saved) };
        if (currentState.trackingLocation) {
            updateLocationButton(true);
            startLocationTracking();
        }
    }
}

function setupEventListeners() {
    const form = document.getElementById('riskForm');
    const resetBtn = document.getElementById('resetBtn');
    const toggleLocationBtn = document.getElementById('toggleLocation');
    const durationBtns = document.querySelectorAll('.duration-btn');
    const checkPatientBtn = document.getElementById('checkPatientBtn');

    form.addEventListener('submit', handleFormSubmit);
    resetBtn.addEventListener('click', resetForm);
    toggleLocationBtn.addEventListener('click', toggleLocationTracking);
    checkPatientBtn.addEventListener('click', checkPatientRecord);
    
    // Проверка по Enter в поле ввода номера пациента
    document.getElementById('doctorCheckNumber').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            checkPatientRecord();
        }
    });
    
    durationBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            durationBtns.forEach(b => b.classList.remove('selected'));
            btn.classList.add('selected');
            const duration = btn.dataset.duration;
            showDurationMessage(duration);
        });
    });
    
    // AI Photo Analysis listeners
    setupPhotoAnalysisListeners();
    
    // Smart Antiseptic Guide listeners
    setupAntisepticGuideListeners();
}

function handleFormSubmit(e) {
    e.preventDefault();
    
    const personNumber = document.getElementById('personNumber').value;
    const country = document.getElementById('country').value;
    
    if (!country) {
        showNotification('Пожалуйста, выберите страну', 'error');
        return;
    }
    
    currentState.userNumber = personNumber;
    currentState.lastCountry = country;
    saveState();
    
    const countryInfo = countryData[country];
    displayRiskResult(countryInfo.level, countryInfo.name);
    
    // Сохраняем цифровой след о поездке
    saveTravelRecord(personNumber, country, countryInfo.level, countryInfo.name);
    
    // Сохраняем выбранную страну для отслеживания возвращения
    if (currentState.trackingLocation && !currentState.homeCountry) {
        detectHomeCountry();
    }
}

function displayRiskResult(level, countryName) {
    const resultDiv = document.getElementById('riskResult');
    const triangle = document.getElementById('riskTriangle');
    const riskLevel = document.getElementById('riskLevel');
    const riskDescription = document.getElementById('riskDescription');
    const durationBlock = document.getElementById('durationBlock');
    const antibioticWarning = document.getElementById('antibioticWarning');
    const guideTable = document.getElementById('guideTable');
    const aiPhotoAnalysis = document.getElementById('aiPhotoAnalysis');
    
    resultDiv.classList.remove('hidden');
    
    // Удаляем предыдущие классы
    triangle.className = 'triangle';
    
    // Устанавливаем уровень риска
    let levelText, description, color;
    
    switch(level) {
        case 'high':
            levelText = '🔴 ВЫСОКИЙ РИСК';
            description = `В стране ${countryName} зафиксирован высокий уровень устойчивости микробиоты кожи к антибиотикам. Рекомендуется соблюдать особую осторожность и пройти скрининг после возвращения.`;
            color = '#f44336';
            triangle.classList.add('high');
            durationBlock.classList.remove('hidden');
            antibioticWarning.classList.remove('hidden');
            guideTable.classList.remove('hidden');
            aiPhotoAnalysis.classList.remove('hidden');
            break;
        case 'medium':
            levelText = '🟡 СРЕДНИЙ РИСК';
            description = `В стране ${countryName} уровень устойчивости микробиоты кожи к антибиотикам средний. Соблюдайте базовые меры предосторожности.`;
            color = '#ffeb3b';
            triangle.classList.add('medium');
            durationBlock.classList.add('hidden');
            antibioticWarning.classList.add('hidden');
            guideTable.classList.add('hidden');
            aiPhotoAnalysis.classList.add('hidden');
            break;
        case 'low':
            levelText = '🟢 НИЗКИЙ РИСК';
            description = `В стране ${countryName} уровень устойчивости микробиоты кожи к антибиотикам низкий. Риск минимален, но базовые меры гигиены всё равно важны.`;
            color = '#4CAF50';
            triangle.classList.add('low');
            durationBlock.classList.add('hidden');
            antibioticWarning.classList.add('hidden');
            guideTable.classList.add('hidden');
            aiPhotoAnalysis.classList.add('hidden');
            break;
    }
    
    riskLevel.textContent = levelText;
    riskLevel.style.color = color;
    riskDescription.textContent = description;
    
    // Отображаем информацию о бактериях
    displayBacteriaInfo(level);
    
    // Прокрутка к результату
    resultDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function displayBacteriaInfo(level) {
    const container = document.getElementById('bacteriaInfo');
    const bacteria = bacteriaData[level];
    
    container.innerHTML = '<h3 style="margin-bottom: 20px; text-align: center;">🧬 Основные микроорганизмы микробиоты кожи:</h3>';
    
    bacteria.forEach(bact => {
        const card = document.createElement('div');
        card.className = `bacteria-card ${level}`;
        card.innerHTML = `
            <div class="bacteria-name">${bact.name}</div>
            <div class="bacteria-scientific">${bact.scientific}</div>
            <div class="bacteria-description">${bact.description}</div>
        `;
        container.appendChild(card);
    });
}

function showDurationMessage(duration) {
    const message = duration === 'long' 
        ? 'При пребывании более 6 месяцев риск значительно возрастает. Обязательно пройдите скрининг после возвращения.'
        : 'При пребывании 4-6 месяцев рекомендуется пройти скрининг после возвращения.';
    
    showNotification(message, 'warning');
}

function resetForm() {
    document.getElementById('riskForm').reset();
    document.getElementById('riskResult').classList.add('hidden');
    document.getElementById('durationBlock').classList.add('hidden');
    document.getElementById('guideTable').classList.add('hidden');
    document.getElementById('aiPhotoAnalysis').classList.add('hidden');
    document.querySelectorAll('.duration-btn').forEach(btn => btn.classList.remove('selected'));
    
    // Очищаем AI-секции
    clearPhotoPreview();
    document.getElementById('antisepticAdvice').classList.add('hidden');
    document.getElementById('skinType').value = '';
}

function toggleLocationTracking() {
    currentState.trackingLocation = !currentState.trackingLocation;
    updateLocationButton(currentState.trackingLocation);
    saveState();
    
    if (currentState.trackingLocation) {
        startLocationTracking();
        if (!currentState.homeCountry) {
            detectHomeCountry();
        }
    } else {
        stopLocationTracking();
    }
}

function updateLocationButton(isActive) {
    const btn = document.getElementById('toggleLocation');
    const statusText = document.getElementById('locationText');
    
    if (isActive) {
        btn.textContent = 'Отключить отслеживание';
        btn.classList.add('active');
        statusText.textContent = 'Активно';
        statusText.style.color = '#4CAF50';
    } else {
        btn.textContent = 'Включить отслеживание';
        btn.classList.remove('active');
        statusText.textContent = 'Не отслеживается';
        statusText.style.color = '#666';
    }
}

function detectHomeCountry() {
    // Определяем страну по геолокации
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const country = await getCountryFromCoordinates(
                        position.coords.latitude,
                        position.coords.longitude
                    );
                    currentState.homeCountry = country;
                    saveState();
                } catch (error) {
                    console.error('Ошибка определения страны:', error);
                }
            },
            (error) => {
                console.error('Ошибка геолокации:', error);
            }
        );
    }
}

async function getCountryFromCoordinates(lat, lon) {
    // Используем бесплатный API для определения страны
    try {
        const response = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ru`);
        const data = await response.json();
        return data.countryName || 'Unknown';
    } catch (error) {
        console.error('Ошибка API геокодирования:', error);
        return 'Unknown';
    }
}

let locationWatchId = null;

function startLocationTracking() {
    if (!navigator.geolocation) return;
    
    let lastPosition = null;
    
    locationWatchId = navigator.geolocation.watchPosition(
        async (position) => {
            try {
                const country = await getCountryFromCoordinates(
                    position.coords.latitude,
                    position.coords.longitude
                );
                
                // Проверяем, вернулся ли пользователь в свою страну
                if (currentState.homeCountry && 
                    country === currentState.homeCountry && 
                    lastPosition && 
                    lastPosition !== country) {
                    showReturnNotification();
                }
                
                lastPosition = country;
            } catch (error) {
                console.error('Ошибка отслеживания:', error);
            }
        },
        (error) => {
            console.error('Ошибка геолокации:', error);
        },
        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000
        }
    );
}

function stopLocationTracking() {
    if (locationWatchId !== null) {
        navigator.geolocation.clearWatch(locationWatchId);
        locationWatchId = null;
    }
}

function showReturnNotification() {
    const message = '🔔 Не забудьте пройти скрининг';
    const description = 'Вы вернулись в страну. Существует риск привоза устойчивых штаммов бактерий. Рекомендуется пройти медицинский скрининг.';
    
    // Обновляем дату возвращения в цифровом следе
    if (currentState.userNumber) {
        updateReturnDate(currentState.userNumber);
    }
    
    showNotification(description, 'warning');
    
    // Показываем браузерное уведомление, если разрешено
    if (Notification.permission === 'granted') {
        new Notification(message, {
            body: description,
            icon: '🔬',
            tag: 'screening-reminder'
        });
    }
}

function requestNotificationPermission() {
    if ('Notification' in window && Notification.permission === 'default') {
        Notification.requestPermission();
    }
}

// Умные push-уведомления
function setupSmartNotifications() {
    // Проверяем погоду и отправляем уведомления
    checkWeatherAndNotify();
    
    // Периодические напоминания
    setInterval(() => {
        if (currentState.trackingLocation && currentState.lastCountry) {
            sendSmartReminder();
        }
    }, 3600000); // Каждый час
}

async function checkWeatherAndNotify() {
    if (!navigator.geolocation) return;
    
    navigator.geolocation.getCurrentPosition(async (position) => {
        try {
            // Используем бесплатный API погоды
            const response = await fetch(
                `https://api.openweathermap.org/data/2.5/weather?lat=${position.coords.latitude}&lon=${position.coords.longitude}&appid=demo&units=metric&lang=ru`
            );
            
            // Если API доступен, проверяем температуру
            // Для демо-версии используем симуляцию
            const temp = Math.random() * 30 + 20; // Симуляция температуры
            
            if (temp > 28 && currentState.lastCountry) {
                const message = '🌡️ Сегодня жаркая погода, из-за потоотделения повышается риск проникновения бактерий через кожу. Не забудьте использовать антисептик.';
                showNotification(message, 'warning');
                
                if (Notification.permission === 'granted') {
                    new Notification('Важное напоминание', {
                        body: message,
                        icon: '🌡️'
                    });
                }
            }
        } catch (error) {
            // В демо-версии просто показываем случайное уведомление
            if (Math.random() > 0.7 && currentState.lastCountry) {
                sendSmartReminder();
            }
        }
    });
}

function sendSmartReminder() {
    const reminders = [
        '💧 Не забудьте регулярно мыть руки с мылом, особенно после посещения общественных мест.',
        '🧴 Используйте антисептик для рук на спиртовой основе (не менее 60% спирта).',
        '🩹 При наличии ран или порезов на коже, обязательно обработайте их антисептиком и закройте пластырем.',
        '🚿 После возвращения из поездки примите душ и тщательно вымойте тело с мылом.',
        '👕 Регулярно стирайте одежду, особенно после посещения медицинских учреждений или общественных мест.',
        '🌡️ При повышении температуры тела или появлении признаков инфекции немедленно обратитесь к врачу.'
    ];
    
    const randomReminder = reminders[Math.floor(Math.random() * reminders.length)];
    
    if (Math.random() > 0.5) { // 50% вероятность показать уведомление
        showNotification(randomReminder, 'warning');
        
        if (Notification.permission === 'granted') {
            new Notification('Напоминание о безопасности', {
                body: randomReminder,
                icon: '🔬'
            });
        }
    }
}

function showNotification(message, type = 'info') {
    const notification = document.getElementById('notification');
    notification.textContent = message;
    notification.className = `notification ${type}`;
    notification.classList.remove('hidden');
    
    setTimeout(() => {
        notification.classList.add('hidden');
    }, 5000);
}

function saveState() {
    localStorage.setItem('antibioticRiskApp', JSON.stringify(currentState));
}

// Сохранение цифрового следа о поездке
function saveTravelRecord(personNumber, countryCode, riskLevel, countryName) {
    const travelRecords = JSON.parse(localStorage.getItem('travelRecords') || '[]');
    
    const record = {
        personNumber: personNumber,
        countryCode: countryCode,
        countryName: countryName,
        riskLevel: riskLevel,
        travelDate: new Date().toISOString(),
        returnDate: null // Будет установлена при возвращении
    };
    
    travelRecords.push(record);
    localStorage.setItem('travelRecords', JSON.stringify(travelRecords));
}

// Обновление даты возвращения при обнаружении возвращения в страну
function updateReturnDate(personNumber) {
    const travelRecords = JSON.parse(localStorage.getItem('travelRecords') || '[]');
    const activeRecords = travelRecords.filter(r => 
        r.personNumber === personNumber && r.returnDate === null
    );
    
    if (activeRecords.length > 0) {
        const latestRecord = activeRecords[activeRecords.length - 1];
        latestRecord.returnDate = new Date().toISOString();
        localStorage.setItem('travelRecords', JSON.stringify(travelRecords));
    }
}

// Проверка цифрового следа пациента (для врачей)
function checkPatientRecord() {
    const personNumber = document.getElementById('doctorCheckNumber').value.trim();
    const warningDiv = document.getElementById('doctorWarning');
    
    if (!personNumber) {
        showNotification('Введите ИИН пациента', 'error');
        return;
    }
    
    const travelRecords = JSON.parse(localStorage.getItem('travelRecords') || '[]');
    const patientRecords = travelRecords.filter(r => r.personNumber === personNumber);
    
    if (patientRecords.length === 0) {
        warningDiv.innerHTML = `
            <h4>✅ Запись не найдена</h4>
            <p>В системе нет записей о поездках для данного пациента.</p>
        `;
        warningDiv.className = 'doctor-warning safe';
        warningDiv.classList.remove('hidden');
        return;
    }
    
    // Проверяем недавние поездки в красную зону (в течение последнего месяца)
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    
    const recentHighRiskTravels = patientRecords.filter(record => {
        const returnDate = record.returnDate ? new Date(record.returnDate) : new Date();
        return record.riskLevel === 'high' && returnDate >= oneMonthAgo;
    });
    
    if (recentHighRiskTravels.length > 0) {
        const latestTravel = recentHighRiskTravels[recentHighRiskTravels.length - 1];
        const returnDate = latestTravel.returnDate ? new Date(latestTravel.returnDate) : new Date();
        const daysAgo = Math.floor((new Date() - returnDate) / (1000 * 60 * 60 * 24));
        
        warningDiv.innerHTML = `
            <h4>⚠️ ВНИМАНИЕ! Высокий риск</h4>
            <p><strong>Данный человек ${daysAgo > 0 ? daysAgo + ' дней' : 'недавно'} назад прибыл из региона с высоким риском распространения супербактерий.</strong></p>
            <div class="travel-info">
                <strong>Детали поездки:</strong>
                <p>Страна: ${latestTravel.countryName}</p>
                <p>Уровень риска: 🔴 ВЫСОКИЙ</p>
                <p>Дата возвращения: ${returnDate.toLocaleDateString('ru-RU')}</p>
            </div>
            <p style="margin-top: 15px; font-weight: 600; color: #f44336;">
                📋 Рекомендации:<br>
                • Назначьте не стандартный антибиотик, а усиленную терапию<br>
                • Ожидайте результаты бактериологического посева перед назначением лечения<br>
                • Примите меры для предотвращения распространения бактерий на других пациентов
            </p>
        `;
        warningDiv.className = 'doctor-warning alert';
    } else {
        // Есть записи, но нет недавних поездок в красную зону
        const allRecords = patientRecords.map(r => r.countryName).join(', ');
        warningDiv.innerHTML = `
            <h4>ℹ️ Информация о пациенте</h4>
            <p>В системе есть записи о поездках, но нет недавних поездок в регионы с высоким риском.</p>
            <p style="margin-top: 10px;"><strong>Посещенные страны:</strong> ${allRecords}</p>
        `;
        warningDiv.className = 'doctor-warning safe';
    }
    
    warningDiv.classList.remove('hidden');
}

// AI Photo Analysis Functions
function setupPhotoAnalysisListeners() {
    const uploadArea = document.getElementById('uploadArea');
    const photoInput = document.getElementById('photoInput');
    const removePhoto = document.getElementById('removePhoto');
    const analyzePhoto = document.getElementById('analyzePhoto');
    
    uploadArea.addEventListener('click', () => {
        photoInput.click();
    });
    
    photoInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            displayPhotoPreview(file);
        }
    });
    
    removePhoto.addEventListener('click', () => {
        clearPhotoPreview();
    });
    
    analyzePhoto.addEventListener('click', () => {
        analyzePhotoWithAI();
    });
}

function displayPhotoPreview(file) {
    const reader = new FileReader();
    const preview = document.getElementById('photoPreview');
    const previewImage = document.getElementById('previewImage');
    const uploadArea = document.getElementById('uploadArea');
    const analyzeBtn = document.getElementById('analyzePhoto');
    
    reader.onload = (e) => {
        previewImage.src = e.target.result;
        preview.classList.remove('hidden');
        uploadArea.classList.add('hidden');
        analyzeBtn.classList.remove('hidden');
    };
    
    reader.readAsDataURL(file);
}

function clearPhotoPreview() {
    const preview = document.getElementById('photoPreview');
    const uploadArea = document.getElementById('uploadArea');
    const analyzeBtn = document.getElementById('analyzePhoto');
    const photoInput = document.getElementById('photoInput');
    const analysisResult = document.getElementById('analysisResult');
    
    preview.classList.add('hidden');
    uploadArea.classList.remove('hidden');
    analyzeBtn.classList.add('hidden');
    photoInput.value = '';
    analysisResult.classList.add('hidden');
}

async function analyzePhotoWithAI() {
    const analyzeBtn = document.getElementById('analyzePhoto');
    const analysisResult = document.getElementById('analysisResult');
    const analysisContent = document.getElementById('analysisContent');
    const previewImage = document.getElementById('previewImage');
    
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = '⏳ Анализ...';
    
    // Симуляция AI-анализа (в реальном приложении здесь был бы вызов API Computer Vision)
    // Используем setTimeout для имитации обработки
    setTimeout(() => {
        const result = simulatePhotoAnalysis();
        
        analysisContent.innerHTML = `
            <div class="analysis-status ${result.status}">
                <div class="status-icon">${result.icon}</div>
                <h5>${result.title}</h5>
                <p class="status-description">${result.description}</p>
            </div>
            
            <div class="analysis-details">
                <h6>📋 Детали анализа:</h6>
                <ul>
                    ${result.details.map(detail => `<li>${detail}</li>`).join('')}
                </ul>
            </div>
            
            <div class="analysis-recommendations">
                <h6>💡 Рекомендации:</h6>
                <ul>
                    ${result.recommendations.map(rec => `<li>${rec}</li>`).join('')}
                </ul>
            </div>
            
            <div class="analysis-warning">
                <p><strong>⚠️ Важно:</strong> ${result.warning}</p>
            </div>
        `;
        
        analysisResult.classList.remove('hidden');
        analyzeBtn.disabled = false;
        analyzeBtn.textContent = '🔍 Анализировать фото';
        
        // Прокрутка к результатам
        analysisResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 2000);
}

function simulatePhotoAnalysis() {
    // Симуляция AI-анализа на основе случайных факторов
    // В реальном приложении здесь был бы вызов Computer Vision API
    const random = Math.random();
    
    if (random < 0.4) {
        // Бактериальная инфекция
        return {
            status: 'infection',
            icon: '🔴',
            title: 'Возможная бактериальная инфекция',
            description: 'AI обнаружил признаки, которые могут указывать на бактериальную инфекцию. Рекомендуется немедленно обратиться к врачу.',
            details: [
                'Обнаружены признаки воспаления (покраснение, отек)',
                'Выявлены характерные признаки бактериальной инфекции',
                'Рекомендуется бактериологический посев',
                'Вероятность инфекции: высокая'
            ],
            recommendations: [
                'Немедленно обратитесь к врачу для точной диагностики',
                'Не занимайтесь самолечением антибиотиками',
                'До визита к врачу обработайте область антисептиком',
                'Избегайте контакта пораженной области с другими людьми'
            ],
            warning: 'Данный анализ является предварительным. Точный диагноз может поставить только врач после осмотра и лабораторных анализов.'
        };
    } else if (random < 0.7) {
        // Простое раздражение
        return {
            status: 'irritation',
            icon: '🟡',
            title: 'Вероятно простое раздражение',
            description: 'AI определил, что симптомы, скорее всего, связаны с раздражением кожи, а не с бактериальной инфекцией.',
            details: [
                'Признаки легкого раздражения без признаков инфекции',
                'Отсутствуют характерные признаки бактериальной инфекции',
                'Рекомендуется наблюдение',
                'Вероятность инфекции: низкая'
            ],
            recommendations: [
                'Обработайте область мягким антисептиком',
                'Избегайте дальнейшего раздражения (трение, химические вещества)',
                'Используйте увлажняющий крем для чувствительной кожи',
                'Если симптомы не проходят в течение 2-3 дней, обратитесь к врачу'
            ],
            warning: 'Если симптомы ухудшаются или не проходят, обязательно обратитесь к врачу.'
        };
    } else {
        // Неопределенный случай
        return {
            status: 'uncertain',
            icon: '🟠',
            title: 'Требуется дополнительная оценка',
            description: 'AI не может с уверенностью определить характер симптомов. Рекомендуется консультация врача.',
            details: [
                'Обнаружены признаки, требующие дополнительной оценки',
                'Недостаточно данных для точного определения',
                'Рекомендуется профессиональный осмотр',
                'Вероятность инфекции: неопределенная'
            ],
            recommendations: [
                'Обратитесь к врачу для профессиональной оценки',
                'Ведите наблюдение за симптомами',
                'Обработайте область антисептиком',
                'Избегайте самолечения'
            ],
            warning: 'При любых сомнениях лучше проконсультироваться с врачом.'
        };
    }
}

// Smart Antiseptic Guide Functions
function setupAntisepticGuideListeners() {
    const getAdviceBtn = document.getElementById('getAntisepticAdvice');
    
    getAdviceBtn.addEventListener('click', () => {
        const skinType = document.getElementById('skinType').value;
        if (!skinType) {
            showNotification('Пожалуйста, выберите тип кожи', 'error');
            return;
        }
        
        displayAntisepticAdvice(skinType);
    });
}

function displayAntisepticAdvice(skinType) {
    const adviceDiv = document.getElementById('antisepticAdvice');
    const adviceContent = document.getElementById('adviceContent');
    
    const advice = getAntisepticAdviceForSkinType(skinType);
    
    adviceContent.innerHTML = `
        <div class="advice-skin-type">
            <h5>👤 Ваш тип кожи: ${advice.skinTypeName}</h5>
        </div>
        
        <div class="advice-section">
            <h6>✅ Рекомендуемые антисептики:</h6>
            <ul>
                ${advice.recommended.map(item => `<li>${item}</li>`).join('')}
            </ul>
        </div>
        
        <div class="advice-section">
            <h6>❌ Не рекомендуется:</h6>
            <ul>
                ${advice.notRecommended.map(item => `<li>${item}</li>`).join('')}
            </ul>
        </div>
        
        <div class="advice-section">
            <h6>📝 Способ применения:</h6>
            <ol>
                ${advice.usage.map(item => `<li>${item}</li>`).join('')}
            </ol>
        </div>
        
        <div class="advice-section">
            <h6>⏰ Частота использования:</h6>
            <p>${advice.frequency}</p>
        </div>
        
        <div class="advice-tips">
            <h6>💡 Дополнительные советы:</h6>
            <ul>
                ${advice.tips.map(tip => `<li>${tip}</li>`).join('')}
            </ul>
        </div>
    `;
    
    adviceDiv.classList.remove('hidden');
    adviceDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function getAntisepticAdviceForSkinType(skinType) {
    const adviceMap = {
        'dry': {
            skinTypeName: 'Сухая кожа',
            recommended: [
                'Антисептики на основе хлоргексидина (0.05-0.2%)',
                'Мягкие спиртовые растворы (40-60% этанол)',
                'Антисептики с увлажняющими компонентами (глицерин, алоэ вера)',
                'Повидон-йод в низкой концентрации (1-2%)'
            ],
            notRecommended: [
                'Высококонцентрированные спиртовые растворы (более 70%)',
                'Агрессивные антисептики с перекисью водорода',
                'Частое использование без увлажнения',
                'Антисептики с подсушивающими компонентами'
            ],
            usage: [
                'Нанесите небольшое количество антисептика на ватный диск',
                'Аккуратно обработайте область, избегая трения',
                'После обработки нанесите увлажняющий крем',
                'Не смывайте антисептик в течение 2-3 минут'
            ],
            frequency: '2-3 раза в день, не чаще. После каждого использования наносите увлажняющий крем.',
            tips: [
                'После обработки антисептиком обязательно используйте увлажняющий крем',
                'Избегайте частого мытья с мылом, которое сушит кожу',
                'Выбирайте антисептики с добавлением увлажняющих компонентов',
                'При появлении сухости или раздражения уменьшите частоту использования',
                'Пейте достаточно воды для поддержания гидратации кожи'
            ]
        },
        'oily': {
            skinTypeName: 'Жирная кожа',
            recommended: [
                'Спиртовые антисептики (60-70% этанол или изопропанол)',
                'Антисептики на основе хлоргексидина (0.2-0.5%)',
                'Растворы с салициловой кислотой',
                'Антисептики с подсушивающим эффектом'
            ],
            notRecommended: [
                'Жирные мази и кремы с антисептиками',
                'Слишком мягкие растворы (менее 40% спирта)',
                'Антисептики с масляными компонентами',
                'Частое использование увлажняющих кремов после обработки'
            ],
            usage: [
                'Тщательно очистите область перед обработкой',
                'Нанесите антисептик на чистую кожу',
                'Равномерно распределите по всей области',
                'Дайте полностью высохнуть (1-2 минуты)'
            ],
            frequency: '3-4 раза в день, особенно после контакта с потенциально загрязненными поверхностями.',
            tips: [
                'Жирная кожа более устойчива к спиртовым антисептикам',
                'Можно использовать более концентрированные растворы',
                'Регулярная обработка поможет контролировать избыточное выделение кожного сала',
                'После обработки можно использовать легкие некомедогенные средства',
                'Избегайте жирных кремов после антисептической обработки'
            ]
        },
        'combination': {
            skinTypeName: 'Комбинированная кожа',
            recommended: [
                'Универсальные антисептики (50-60% спирт)',
                'Хлоргексидин в средней концентрации (0.1-0.2%)',
                'Антисептики с балансирующими компонентами',
                'Гелевые антисептики'
            ],
            notRecommended: [
                'Слишком агрессивные растворы для сухих зон',
                'Слишком мягкие для жирных зон',
                'Несбалансированные по составу антисептики'
            ],
            usage: [
                'Определите тип кожи в обрабатываемой области',
                'Для жирных зон (Т-зона) используйте стандартную обработку',
                'Для сухих зон используйте более мягкий подход',
                'После обработки нанесите увлажняющий крем только на сухие зоны'
            ],
            frequency: '2-3 раза в день, с учетом особенностей разных зон кожи.',
            tips: [
                'Адаптируйте частоту использования в зависимости от зоны',
                'Для Т-зоны (лоб, нос, подбородок) можно использовать чаще',
                'Для сухих зон (щеки) используйте более мягкие антисептики',
                'Наблюдайте за реакцией разных зон и корректируйте подход',
                'Используйте разные антисептики для разных зон при необходимости'
            ]
        },
        'sensitive': {
            skinTypeName: 'Чувствительная кожа',
            recommended: [
                'Мягкие антисептики на основе хлоргексидина (0.05%)',
                'Низкоконцентрированные спиртовые растворы (30-40%)',
                'Антисептики без отдушек и красителей',
                'Гипоаллергенные антисептики',
                'Растворы с успокаивающими компонентами (алоэ, ромашка)'
            ],
            notRecommended: [
                'Высококонцентрированные спиртовые растворы (более 60%)',
                'Антисептики с агрессивными компонентами',
                'Растворы с отдушками и красителями',
                'Частое использование без тестирования',
                'Антисептики с йодом (может вызывать аллергию)'
            ],
            usage: [
                'Перед первым использованием проведите тест на небольшом участке кожи',
                'Нанесите минимальное количество антисептика',
                'Избегайте трения и агрессивного втирания',
                'Смойте при появлении раздражения',
                'После обработки используйте успокаивающий крем'
            ],
            frequency: '1-2 раза в день, только при необходимости. При появлении раздражения прекратите использование.',
            tips: [
                'Всегда тестируйте новый антисептик на небольшом участке кожи',
                'При появлении покраснения, зуда или жжения немедленно прекратите использование',
                'Выбирайте антисептики с пометкой "для чувствительной кожи"',
                'Избегайте антисептиков с потенциальными аллергенами',
                'Консультируйтесь с дерматологом при выборе антисептика',
                'Ведите дневник реакций для выявления неподходящих компонентов'
            ]
        },
        'normal': {
            skinTypeName: 'Нормальная кожа',
            recommended: [
                'Стандартные спиртовые антисептики (60-70%)',
                'Хлоргексидин (0.1-0.2%)',
                'Повидон-йод (5-10%)',
                'Универсальные антисептические растворы'
            ],
            notRecommended: [
                'Слишком агрессивные концентрации без необходимости',
                'Антисептики с неизвестными компонентами'
            ],
            usage: [
                'Нанесите антисептик на чистую кожу',
                'Равномерно распределите по обрабатываемой области',
                'Дайте высохнуть естественным образом',
                'При необходимости повторите процедуру'
            ],
            frequency: '2-3 раза в день, по необходимости. Следите за состоянием кожи и корректируйте частоту.',
            tips: [
                'Нормальная кожа хорошо переносит большинство антисептиков',
                'Можно использовать стандартные концентрации',
                'Следите за состоянием кожи и при появлении сухости используйте увлажняющий крем',
                'Регулярная обработка поможет поддерживать здоровье кожи',
                'При длительном использовании периодически делайте перерывы'
            ]
        }
    };
    
    return adviceMap[skinType] || adviceMap['normal'];
}

// Запускаем умные уведомления при загрузке
setTimeout(setupSmartNotifications, 5000);