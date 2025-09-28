// Función para cargar imágenes desde URLs en los placeholders
function cargarImagenesDesdePlaceholders() {
    const placeholders = document.querySelectorAll('.image-placeholder');
    placeholders.forEach(placeholder => {
        const smallTag = placeholder.querySelector('small');
        if (smallTag) {
            const urlMatch = smallTag.innerHTML.match(/https?:\/\/[^\s<]+/);
            if (urlMatch && urlMatch[0]) {
                const imgUrl = urlMatch[0];
                const img = document.createElement('img');
                img.src = imgUrl;
                img.style.width = '100%';
                img.style.height = '100%';
                img.style.objectFit = 'contain';
                img.style.borderRadius = '2px';
                img.onerror = () => {
                    console.error(`Error al cargar la imagen: ${imgUrl}`);
                    placeholder.style.backgroundColor = '#ffdddd';
                    placeholder.textContent = 'Error al cargar la imagen';
                };
                placeholder.innerHTML = '';
                placeholder.appendChild(img);
            }
        }
    });
}

// Funciones del menú y buscador
function toggleSidebar() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('open');
    
    // Cerrar menú al hacer clic en un enlace (solo en móviles)
    if (sidebar.classList.contains('open')) {
        const menuItems = sidebar.querySelectorAll('.toc-item');
        menuItems.forEach(item => {
            item.addEventListener('click', () => {
                if (window.innerWidth <= 768) {
                    sidebar.classList.remove('open');
                }
            });
        });
    }
}

function goToPage(pageId) {
    if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('open');
    }
    
    const page = document.getElementById(pageId);
    if (page) {
        page.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
}

// ===== FUNCIONES DE BÚSQUEDA MEJORADAS ===== //

// Función para autocompletado
function setupSearchAutocomplete() {
    const searchInput = document.querySelector('.search-input');
    const searchResults = document.getElementById('searchResults');
    
    // Crear contenedor para sugerencias
    const suggestionsContainer = document.createElement('div');
    suggestionsContainer.className = 'autocomplete-suggestions';
    searchInput.parentNode.appendChild(suggestionsContainer);
    
    // Event listener para input
    searchInput.addEventListener('input', function() {
        const searchTerm = this.value.trim();
        
        if (searchTerm.length < 2) {
            suggestionsContainer.style.display = 'none';
            searchResults.style.display = 'none';
            return;
        }
        
        // Obtener sugerencias
        const suggestions = getSearchSuggestions(searchTerm);
        
        if (suggestions.length > 0) {
            // Mostrar sugerencias
            suggestionsContainer.innerHTML = '';
            suggestions.forEach(suggestion => {
                const suggestionElement = document.createElement('div');
                suggestionElement.className = 'suggestion-item';
                suggestionElement.innerHTML = `<i class="fas fa-search"></i> ${suggestion}`;
                suggestionElement.addEventListener('click', () => {
                    searchInput.value = suggestion;
                    suggestionsContainer.style.display = 'none';
                    searchContent();
                });
                suggestionsContainer.appendChild(suggestionElement);
            });
            suggestionsContainer.style.display = 'block';
        } else {
            suggestionsContainer.style.display = 'none';
        }
    });
    
    // Ocultar sugerencias al hacer clic fuera
    document.addEventListener('click', function(e) {
        if (!searchInput.contains(e.target) && !suggestionsContainer.contains(e.target)) {
            suggestionsContainer.style.display = 'none';
        }
    });
}

// Función para obtener sugerencias de búsqueda
function getSearchSuggestions(term) {
    const suggestions = [];
    const pages = document.querySelectorAll('.page-container');
    const termLower = term.toLowerCase();
    
    pages.forEach(page => {
        const pageText = page.textContent.toLowerCase();
        const words = pageText.split(/\s+/);
        
        words.forEach(word => {
            if (word.startsWith(termLower) && word.length > 3 && !suggestions.includes(word)) {
                suggestions.push(word);
            }
        });
    });
    
    return suggestions.slice(0, 5); // Limitar a 5 sugerencias
}

// Búsqueda en tiempo real con debounce
let searchTimeout;
function setupRealTimeSearch() {
    const searchInput = document.querySelector('.search-input');
    
    searchInput.addEventListener('input', function() {
        clearTimeout(searchTimeout);
        searchTimeout = setTimeout(() => {
            if (this.value.length > 1) {
                searchContent();
            } else {
                document.getElementById('searchResults').style.display = 'none';
            }
        }, 300); // 300ms de delay
    });
}

// Función para calcular similitud entre cadenas (búsqueda difusa)
function calculateSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    return (longer.length - editDistance(longer, shorter)) / parseFloat(longer.length);
}

// Algoritmo de distancia de edición para búsqueda difusa
function editDistance(s1, s2) {
    s1 = s1.toLowerCase();
    s2 = s2.toLowerCase();
    
    const costs = [];
    for (let i = 0; i <= s1.length; i++) {
        let lastValue = i;
        for (let j = 0; j <= s2.length; j++) {
            if (i === 0) {
                costs[j] = j;
            } else {
                if (j > 0) {
                    let newValue = costs[j - 1];
                    if (s1.charAt(i - 1) !== s2.charAt(j - 1)) {
                        newValue = Math.min(Math.min(newValue, lastValue), costs[j]) + 1;
                    }
                    costs[j - 1] = lastValue;
                    lastValue = newValue;
                }
            }
        }
        if (i > 0) costs[s2.length] = lastValue;
    }
    return costs[s2.length];
}

// Función para agregar resultado de búsqueda
function addSearchResult(results, pageId, pageTitle, pageNumber, pageText, searchTerm) {
    // Encontrar el fragmento de texto donde aparece el término
    const startIndex = pageText.toLowerCase().indexOf(searchTerm.toLowerCase());
    let textSnippet = '';
    
    if (startIndex !== -1) {
        // Obtener un fragmento de texto alrededor del término buscado
        const start = Math.max(0, startIndex - 40);
        const end = Math.min(pageText.length, startIndex + searchTerm.length + 80);
        textSnippet = pageText.substring(start, end);
        
        // Si el fragmento no empieza al inicio del texto, añadir puntos suspensivos
        if (start > 0) {
            textSnippet = '...' + textSnippet;
        }
        
        // Si el fragmento no llega al final del texto, añadir puntos suspensivos
        if (end < pageText.length) {
            textSnippet = textSnippet + '...';
        }
        
        // Resaltar el término buscado en el fragmento
        textSnippet = textSnippet.replace(
            new RegExp(searchTerm, 'gi'), 
            match => `<span class="highlight">${match}</span>`
        );
    }
    
    // Calcular relevancia
    const titleRelevance = pageTitle.toLowerCase().includes(searchTerm.toLowerCase()) ? 5 : 0;
    const contentRelevance = (pageText.toLowerCase().match(new RegExp(searchTerm, 'gi')) || []).length;
    const totalRelevance = titleRelevance + contentRelevance;
    
    results.push({ 
        id: pageId, 
        title: pageTitle, 
        number: pageNumber,
        snippet: textSnippet || 'Resultado encontrado en esta página',
        relevance: totalRelevance
    });
}

// Función para mostrar resultados de búsqueda
function displaySearchResults(results, searchTerm, searchResults) {
    searchResults.innerHTML = '';
    
    if (results.length > 0) {
        // Ordenar por relevancia
        results.sort((a, b) => b.relevance - a.relevance);
        
        // Mostrar resultados
        results.forEach(result => {
            const resultElement = document.createElement('div');
            resultElement.className = 'search-result-item';
            
            // Resaltar término en el título
            const highlightedTitle = result.title.replace(
                new RegExp(searchTerm, 'gi'), 
                match => `<span class="highlight">${match}</span>`
            );
            
            // Calcular porcentaje de relevancia
            const relevancePercent = Math.min(100, Math.round(result.relevance * 10));
            
            resultElement.innerHTML = `
                <div class="search-result-header">
                    <div class="result-title-wrapper">
                        <strong>${highlightedTitle}</strong>
                        <span class="page-number">Página ${result.number}</span>
                    </div>
                    <div class="relevance-indicator">
                        <div class="relevance-bar">
                            <div class="relevance-fill" style="width: ${relevancePercent}%"></div>
                        </div>
                        <span class="relevance-percent">${relevancePercent}%</span>
                    </div>
                </div>
                <div class="search-result-snippet">${result.snippet}</div>
                <div class="search-result-actions">
                    <button onclick="goToPage('${result.id}')" class="result-action-btn">
                        <i class="fas fa-arrow-right"></i> Ir a página
                    </button>
                </div>
            `;
            
            resultElement.addEventListener('click', (e) => {
                if (!e.target.classList.contains('result-action-btn') && 
                    !e.target.parentElement.classList.contains('result-action-btn')) {
                    goToPage(result.id);
                }
            });
            
            searchResults.appendChild(resultElement);
        });
        
        searchResults.style.display = 'block';
    } else {
        // Si no hay resultados, ofrecer búsqueda en Google
        searchResults.innerHTML = `
            <div class="search-no-results">
                <div class="no-results-icon">
                    <i class="fas fa-search-minus"></i>
                </div>
                <h3>No se encontraron resultados</h3>
                <p>No hay resultados para "<strong>${searchTerm}</strong>" en este libro.</p>
                <div class="google-search-suggestion">
                    <p>¿Te gustaría buscar en Google?</p>
                    <a href="https://www.google.com/search?q=${encodeURIComponent('Strigmin ' + searchTerm)}" target="_blank" class="google-search-btn">
                        <i class="fab fa-google"></i> Buscar "${searchTerm}" en Google
                    </a>
                </div>
            </div>
        `;
        searchResults.style.display = 'block';
    }
}

// Función principal de búsqueda (MEJORADA)
function searchContent() {
    const searchTerm = document.querySelector('.search-input').value.trim();
    const searchResults = document.getElementById('searchResults');
    
    if (searchTerm.length < 2) {
        searchResults.style.display = 'none';
        return;
    }
    
    const searchTermLower = searchTerm.toLowerCase();
    const results = [];
    const pages = document.querySelectorAll('.page-container');
    
    // Coeficiente de similitud mínimo (ajustable)
    const MIN_SIMILARITY = 0.6;
    
    pages.forEach(page => {
        const pageId = page.id;
        const pageNumberElement = page.querySelector('.page-number');
        const pageNumber = pageNumberElement ? parseInt(pageNumberElement.textContent) : 0;
        const pageTitleElement = page.querySelector('h1, h2, h3');
        const pageTitle = pageTitleElement ? pageTitleElement.textContent : 'Sin título';
        
        // Obtener todo el texto de la página
        const pageText = page.textContent || page.innerText;
        const pageTextLower = pageText.toLowerCase();
        
        // Buscar coincidencias exactas primero
        if (pageTitle.toLowerCase().includes(searchTermLower) || pageTextLower.includes(searchTermLower)) {
            addSearchResult(results, pageId, pageTitle, pageNumber, pageText, searchTerm);
        } 
        // Si no hay coincidencias exactas, buscar coincidencias difusas
        else {
            const titleSimilarity = calculateSimilarity(pageTitle.toLowerCase(), searchTermLower);
            const contentSimilarity = calculateSimilarity(pageTextLower, searchTermLower);
            
            if (titleSimilarity >= MIN_SIMILARITY || contentSimilarity >= MIN_SIMILARITY) {
                addSearchResult(results, pageId, pageTitle, pageNumber, pageText, searchTerm);
            }
        }
    });
    
    displaySearchResults(results, searchTerm, searchResults);
}

// MEJORA: Búsqueda al presionar Enter
function setupSearchInput() {
    const searchInput = document.querySelector('.search-input');
    if (searchInput) {
        searchInput.addEventListener('keypress', function(e) {
            if (e.key === 'Enter') {
                searchContent();
            }
        });
    }
}

// Gestión del historial de búsquedas
function setupSearchHistory() {
    let searchHistory = JSON.parse(localStorage.getItem('searchHistory')) || [];
    const searchInput = document.querySelector('.search-input');
    const searchResults = document.getElementById('searchResults');
    
    // Guardar búsqueda en historial
    function saveToHistory(term) {
        if (term.length > 1 && !searchHistory.includes(term)) {
            searchHistory.unshift(term);
            searchHistory = searchHistory.slice(0, 10); // Mantener solo las 10 últimas
            localStorage.setItem('searchHistory', JSON.stringify(searchHistory));
        }
    }
    
    // Eliminar término del historial
    function removeFromHistory(term, event) {
        event.stopPropagation(); // Evitar que se active el click en el item
        searchHistory = searchHistory.filter(item => item !== term);
        localStorage.setItem('searchHistory', JSON.stringify(searchHistory));
        showHistory(); // Actualizar la visualización
    }
    
    // Limpiar todo el historial
    function clearHistory() {
        searchHistory = [];
        localStorage.setItem('searchHistory', JSON.stringify(searchHistory));
        searchResults.style.display = 'none';
    }
    
    // Mostrar historial
    function showHistory() {
        if (searchHistory.length > 0) {
            searchResults.innerHTML = `
                <div class="search-history">
                    <div class="history-header">
                        <h3><i class="fas fa-history"></i> Búsquedas recientes</h3>
                        <button class="clear-history-btn" onclick="clearHistory()">
                            <i class="fas fa-trash"></i> Limpiar
                        </button>
                    </div>
                    <div class="history-items">
            `;
            
            searchHistory.forEach(term => {
                const historyItem = document.createElement('div');
                historyItem.className = 'history-item';
                historyItem.innerHTML = `
                    <span class="history-term">${term}</span>
                    <button class="remove-history-btn" onclick="removeFromHistory('${term}', event)">
                        <i class="fas fa-times"></i>
                    </button>
                `;
                historyItem.addEventListener('click', (e) => {
                    if (!e.target.classList.contains('remove-history-btn') && 
                        !e.target.parentElement.classList.contains('remove-history-btn')) {
                        searchInput.value = term;
                        searchContent();
                    }
                });
                searchResults.appendChild(historyItem);
            });
            
            searchResults.innerHTML += `</div></div>`;
            searchResults.style.display = 'block';
        }
    }
    
    // Event listener para mostrar historial cuando el input está vacío
    searchInput.addEventListener('focus', () => {
        if (searchInput.value === '') {
            showHistory();
        }
    });
    
    // Guardar búsqueda al realizar una
    const originalSearchContent = window.searchContent;
    window.searchContent = function() {
        const term = document.querySelector('.search-input').value.trim();
        if (term.length > 1) {
            saveToHistory(term);
        }
        return originalSearchContent.apply(this, arguments);
    };
    
    // Hacer funciones globales para los botones
    window.removeFromHistory = removeFromHistory;
    window.clearHistory = clearHistory;
}

// Cerrar resultados de búsqueda al hacer clic fuera
document.addEventListener('click', function(e) {
    const searchContainer = document.querySelector('.search-container');
    const searchResults = document.getElementById('searchResults');
    
    if (searchContainer && searchResults && !searchContainer.contains(e.target)) {
        searchResults.style.display = 'none';
    }
});

// Cerrar menú al hacer clic fuera de él (para móviles)
document.addEventListener('click', function(e) {
    const sidebar = document.getElementById('sidebar');
    const menuBtn = document.querySelector('.menu-btn');
    
    if (window.innerWidth <= 768 && 
        sidebar && menuBtn &&
        !sidebar.contains(e.target) && 
        !menuBtn.contains(e.target) &&
        sidebar.classList.contains('open')) {
        sidebar.classList.remove('open');
    }
});

// Función para mostrar el modal de confirmación
function confirmPDF() {
    document.getElementById('pdfConfirmModal').style.display = 'flex';
}

// Función para cerrar el modal de confirmación
function closePDFConfirm() {
    document.getElementById('pdfConfirmModal').style.display = 'none';
}

// Cerrar modal al hacer clic fuera de él
document.addEventListener('click', function(e) {
    const modal = document.getElementById('pdfConfirmModal');
    if (e.target === modal) {
        closePDFConfirm();
    }
});

// Función para descargar como PDF
async function downloadPDF() {
    closePDFConfirm();
    
    // Mostrar mensaje de carga
    const loadingMsg = document.createElement('div');
    loadingMsg.className = 'pdf-loading-msg';
    loadingMsg.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Preparando tu libro...';
    document.body.appendChild(loadingMsg);
    
    try {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pages = document.querySelectorAll('.page-container');
        const totalPages = pages.length;
        
        for (let i = 0; i < totalPages; i++) {
            loadingMsg.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Generando PDF: página ${i+1} de ${totalPages}...`;
            
            const page = pages[i];
            const originalBoxShadow = page.style.boxShadow;
            page.style.boxShadow = 'none';
            
            const canvas = await html2canvas(page, {
                scale: 2,
                logging: false,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#ffffff'
            });
            
            page.style.boxShadow = originalBoxShadow;
            const imgData = canvas.toDataURL('image/jpeg', 0.9);
            const imgWidth = 190;
            const imgHeight = (canvas.height * imgWidth) / canvas.width;
            
            if (i > 0) {
                pdf.addPage();
            }
            
            const x = (210 - imgWidth) / 2;
            pdf.addImage(imgData, 'JPEG', x, 10, imgWidth, imgHeight);
        }
        
        document.body.removeChild(loadingMsg);
        pdf.save('Guia_Strigmin_Angel_David_Molina_Varela.pdf');
        
        // Mensaje de éxito estilizado
        const successMessage = document.createElement('div');
        successMessage.id = 'pdf-success-message';
        successMessage.style.position = 'fixed';
        successMessage.style.top = '50%';
        successMessage.style.left = '50%';
        successMessage.style.transform = 'translate(-50%, -50%)';
        successMessage.style.backgroundColor = '#8B0000';
        successMessage.style.color = 'white';
        successMessage.style.padding = '30px 40px';
        successMessage.style.borderRadius = '12px';
        successMessage.style.zIndex = '2002';
        successMessage.style.textAlign = 'center';
        successMessage.style.boxShadow = '0 4px 20px rgba(0, 0, 0, 0.5)';
        successMessage.style.fontFamily = "'Georgia', serif";
        successMessage.style.fontSize = '1.3em';
        successMessage.style.maxWidth = '400px';
        successMessage.style.border = '2px solid #FFD700';
        
        successMessage.innerHTML = `
            <i class="fas fa-check-circle" style="font-size: 2.5em; color: #FFD700; margin-bottom: 15px; display: block;"></i>
            <strong>¡Listo!</strong><br>
            Tu libro ha sido descargado con éxito.
            <div style="margin-top: 15px; font-size: 0.9em; opacity: 0.9;">
                Puedes encontrarlo en tu carpeta de descargas.
            </div>
        `;
        
        document.body.appendChild(successMessage);
        
        // Ocultar el mensaje después de 5 segundos
        setTimeout(() => {
            if (document.body.contains(successMessage)) {
                document.body.removeChild(successMessage);
            }
        }, 5000);
    } catch (error) {
        console.error('Error al generar el PDF:', error);
        if (document.body.contains(loadingMsg)) {
            document.body.removeChild(loadingMsg);
        }
        alert('Ocurrió un error al generar el PDF. Por favor, inténtalo de nuevo.');
    }
}

// Ajustar el comportamiento del menú en diferentes tamaños de pantalla
function handleResponsiveMenu() {
    const sidebar = document.getElementById('sidebar');
    
    if (window.innerWidth > 768 && sidebar) {
        sidebar.classList.remove('open');
    }
}

// Inicializar cuando el DOM esté completamente cargado
document.addEventListener('DOMContentLoaded', function() {
    cargarImagenesDesdePlaceholders();
    handleResponsiveMenu();
    setupSearchInput();
    setupSearchAutocomplete(); // Nueva función de autocompletado
    setupRealTimeSearch(); // Nueva función de búsqueda en tiempo real
    setupSearchHistory(); // Nueva función de historial
    
    // Ajustar menú al cambiar el tamaño de la ventana
    window.addEventListener('resize', handleResponsiveMenu);
    
    // Agregar evento para cerrar menú con la tecla Escape
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape') {
            const sidebar = document.getElementById('sidebar');
            if (sidebar) sidebar.classList.remove('open');
            closePDFConfirm();
            
            // También cerrar resultados de búsqueda
            const searchResults = document.getElementById('searchResults');
            if (searchResults) searchResults.style.display = 'none';
            
            // Ocultar autocompletado
            const autocompleteList = document.querySelector('.autocomplete-suggestions');
            if (autocompleteList) autocompleteList.style.display = 'none';
        }
    });
});