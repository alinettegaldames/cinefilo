// ========== GESTIÓN DE PELÍCULAS ==========
let peliculas = [];
let currentIndex = 0;
let selectedMovie = null;

// URL del backend - Dinámico según el entorno
const API_URL = window.location.hostname === 'localhost' 
    ? 'http://localhost:5000/api' 
    : `${window.location.origin}/api`;

// --- LocalStorage fallback para marcas "popular" cuando el backend no responde ---
function _getPopularOverrides() {
    try {
        return JSON.parse(localStorage.getItem('popularOverrides') || '{}');
    } catch (e) {
        return {};
    }
}

function _setPopularOverride(id, value) {
    const map = _getPopularOverrides();
    map[id] = !!value;
    localStorage.setItem('popularOverrides', JSON.stringify(map));
}

function _removePopularOverride(id) {
    const map = _getPopularOverrides();
    if (map.hasOwnProperty(id)) {
        delete map[id];
        localStorage.setItem('popularOverrides', JSON.stringify(map));
    }
}

function applyLocalPopularOverrides() {
    const overrides = _getPopularOverrides();
    if (!peliculas || peliculas.length === 0) return;
    peliculas.forEach(p => {
        if (overrides.hasOwnProperty(p.id)) {
            p.popular = overrides[p.id];
        }
    });
}

// (Contenido overrides removed — rely on backend/form submission for 'contenido')

// Cargar películas desde el backend
async function cargarPeliculas() {
    try {
        const response = await fetch(`${API_URL}/peliculas`);
        if (response.ok) {
            peliculas = await response.json();
            // Normalizar: asegurar que cada película tenga el campo 'contenido'
            peliculas = peliculas.map(p => ({ ...p, contenido: p.contenido || 'pelicula' }));
        }
    } catch (error) {
        console.error('Error al cargar películas:', error);
        peliculas = [];
    }
}

// Guardar película en el backend
async function guardarPelicula(formData) {
    try {
        const response = await fetch(`${API_URL}/peliculas`, {
            method: 'POST',
            body: formData
        });
        
        if (response.ok) {
            const data = await response.json();
            return data;
        } else {
            const error = await response.json();
            throw new Error(error.error || 'Error al guardar película');
        }
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

// Eliminar película del backend
async function eliminarPelicula(id) {
    try {
        const response = await fetch(`${API_URL}/peliculas/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            return await response.json();
        } else {
            throw new Error('Error al eliminar película');
        }
    } catch (error) {
        console.error('Error:', error);
        throw error;
    }
}

// Elementos del DOM
const modal = document.getElementById('modalAgregar');
const btnAgregar = document.getElementById('btnAgregar');
const closeModal = document.getElementById('closeModal');
const formPelicula = document.getElementById('formPelicula');
const carousel = document.getElementById('carousel');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const uploadArea = document.getElementById('uploadArea');
const imagenInput = document.getElementById('imagen');
const previewContainer = document.getElementById('previewContainer');
const filterButtons = document.querySelectorAll('.filter-btn');
const detailSection = document.getElementById('detailSection');
const topMovies = document.getElementById('topMovies');
const barChart = document.getElementById('barChart');
const btnEliminar = document.getElementById('btnEliminar');
const body = document.body;
// Initialize currentFilter from the active filter button if present
let currentFilter = (document.querySelector('.filter-btn.active') || {}).getAttribute && (document.querySelector('.filter-btn.active').getAttribute('data-filter')) || 'all';
let displayedPeliculas = [];

// ========== MODAL ==========
btnAgregar.addEventListener('click', () => {
    modal.classList.add('active');
    body.classList.add('no-scroll');
    formPelicula.reset();
    previewContainer.innerHTML = '';
});

closeModal.addEventListener('click', () => {
    modal.classList.remove('active');
    body.classList.remove('no-scroll');
});

modal.addEventListener('click', (e) => {
    if (e.target === modal) {
        modal.classList.remove('active');
        body.classList.remove('no-scroll');
    }
});

// ========== UPLOAD DE IMAGEN ==========
uploadArea.addEventListener('click', () => imagenInput.click());

uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.style.background = 'rgba(255, 68, 68, 0.2)';
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.style.background = 'rgba(255, 68, 68, 0.05)';
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.style.background = 'rgba(255, 68, 68, 0.05)';
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        imagenInput.files = files;
        handleImagePreview();
    }
});

imagenInput.addEventListener('change', handleImagePreview);

function handleImagePreview() {
    const file = imagenInput.files[0];
    if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            previewContainer.innerHTML = `<img src="${e.target.result}" alt="Preview">`;
        };
        reader.readAsDataURL(file);
    }
}

// ========== ENVÍO DE FORMULARIO ==========
formPelicula.addEventListener('submit', async (e) => {
    e.preventDefault();

    const categorias = Array.from(document.querySelectorAll('input[name="categoria"]:checked'))
        .map(cb => cb.value);

    if (categorias.length === 0) {
        alert('Selecciona al menos una categoría');
        return;
    }

    const nombre = document.getElementById('nombre').value;
    const tipo = document.getElementById('tipo').value;
    const contenido = document.getElementById('contenido').value;
    const duracion = document.getElementById('duracion').value;
    const satisfaccion = document.getElementById('satisfaccion').value;
    const resena = document.getElementById('resena').value;
    const file = imagenInput.files[0];

    if (!file) {
        alert('Por favor, sube una imagen');
        return;
    }

    // Crear FormData para enviar al backend
    const formData = new FormData();
    formData.append('nombre', nombre);
    formData.append('categorias', JSON.stringify(categorias));
    formData.append('tipo', tipo);
    formData.append('contenido', contenido);
    formData.append('duracion', duracion);
    formData.append('satisfaccion', satisfaccion);
    formData.append('resena', resena);
    formData.append('imagen', file);

    try {
        // Mostrar mensaje de carga
        btnAgregar.disabled = true;
        const btnText = document.querySelector('.btn-submit');
        const originalText = btnText.textContent;
        btnText.textContent = 'Guardando...';

        // Enviar al backend
        await guardarPelicula(formData);

        // Recargar películas
        await cargarPeliculas();

        modal.classList.remove('active');
        body.classList.remove('no-scroll');
        formPelicula.reset();
        previewContainer.innerHTML = '';

        renderCarousel();
        updateStats();

        // Restaurar botón
        btnAgregar.disabled = false;
        btnText.textContent = originalText;

        mostrarResultado('✓ Película agregada', '¡Película guardada correctamente!');
    } catch (error) {
        mostrarResultado('✗ Error', 'Error: ' + error.message);
        btnAgregar.disabled = false;
        const btnText = document.querySelector('.btn-submit');
        // Restaurar texto genérico 'Agregar' si ocurre un error
        btnText.textContent = 'Agregar';
    }
});

// ========== CARRUSEL ==========
function renderCarousel() {
    carousel.innerHTML = '';

    // Compute displayed list according to current filter
    if (currentFilter === 'all') {
        displayedPeliculas = [...peliculas];
    } else if (currentFilter === 'popular') {
        displayedPeliculas = peliculas.filter(p => p.popular);
    } else {
        displayedPeliculas = peliculas.filter(p => Array.isArray(p.categorias) && p.categorias.includes(currentFilter));
    }

    if (displayedPeliculas.length === 0) {
        carousel.innerHTML = `
            <div class="carousel-item">
                <div class="carousel-item-placeholder">
                    <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
                        <rect x="20" y="20" width="60" height="60" fill="none" stroke="currentColor" stroke-width="2"/>
                        <circle cx="50" cy="40" r="8" fill="currentColor"/>
                        <path d="M20 70 L35 50 L50 65 L80 30 L80 80 Z" fill="currentColor" opacity="0.3"/>
                    </svg>
                </div>
            </div>
        `;
        actualizarSelectPeliculas();
        return;
    }

    displayedPeliculas.forEach((pelicula, index) => {
        const item = document.createElement('div');
        item.className = 'carousel-item';
        item.innerHTML = `
            <img src="${pelicula.imagen}" alt="${pelicula.nombre}">
        `;
        item.addEventListener('click', () => {
            selectedMovie = pelicula;
            updateDetailSection();
            updateStats();
            detailSection.scrollIntoView({ behavior: 'smooth' });
        });
        carousel.appendChild(item);
    });

    actualizarSelectPeliculas();
    updateCarouselPosition();
}

function updateCarouselPosition() {
    const itemWidth = 220;
    const gap = 32;
    const translateX = -(currentIndex * (itemWidth + gap));
    carousel.style.transform = `translateX(${translateX}px)`;

    prevBtn.disabled = currentIndex === 0;
    nextBtn.disabled = currentIndex >= Math.max(0, displayedPeliculas.length - 1);
}

prevBtn.addEventListener('click', () => {
    if (currentIndex > 0) {
        currentIndex--;
        updateCarouselPosition();
    }
});

nextBtn.addEventListener('click', () => {
    if (currentIndex < Math.max(0, displayedPeliculas.length - 1)) {
        currentIndex++;
        updateCarouselPosition();
    }
});

// ========== FILTROS ==========
filterButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        filterButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.getAttribute('data-filter');
        // Set current filter and re-render carousel accordingly
        currentFilter = filter || 'all';
        currentIndex = 0;
        renderCarousel();
    });
});

// NOTE: El handler antiguo que usaba `confirm()` y `alert()` ha sido removido
// para asegurar que todas las interacciones de eliminación se muestren
// exclusivamente mediante los modales `modalConfirmEliminar` y `modalResultado`.

// ========== SECCIÓN DE DETALLE ==========
function updateDetailSection() {
    if (!selectedMovie) {
        document.getElementById('detailTitle').textContent = 'Selecciona una película';
        document.getElementById('detailResena').textContent = 'Las reseñas aparecerán aquí...';
        document.getElementById('posterImage').innerHTML = `
            <svg viewBox="0 0 300 400" width="100%" height="100%">
                <rect width="300" height="400" fill="#333"/>
                <text x="150" y="200" text-anchor="middle" fill="#666" font-size="20">Sin Imagen</text>
            </svg>
        `;
        btnEliminar.style.display = 'none';
        return;
    }

    document.getElementById('detailTitle').textContent = selectedMovie.nombre;
    document.getElementById('detailResena').textContent = selectedMovie.resena;

    const posterDiv = document.getElementById('posterImage');
    // Include a clickable star overlay to toggle 'popular' status
    posterDiv.innerHTML = `
        <div style="position:relative; width:100%; height:100%;">
            <img src="${selectedMovie.imagen}" alt="${selectedMovie.nombre}" style="width: 100%; height: 100%; object-fit: cover; display:block;">
            <div class="popular-star ${selectedMovie.popular ? 'active' : ''}" id="popularStar">${selectedMovie.popular ? '★' : '☆'}</div>
        </div>
    `;

    // Attach click handler to toggle popular flag (small star)
    const popularStar = document.getElementById('popularStar');
    if (popularStar) {
        popularStar.addEventListener('click', async () => {
            // Toggle local state first for responsive UI
            const newValue = !selectedMovie.popular;
            selectedMovie.popular = newValue;
            const idx = peliculas.findIndex(p => p.id === selectedMovie.id);
            if (idx !== -1) peliculas[idx].popular = newValue;
            popularStar.classList.toggle('active', newValue);
            popularStar.textContent = newValue ? '★' : '☆';
            renderCarousel();
            updateStats();

            // Persist change to backend
            try {
                const res = await fetch(`${API_URL}/peliculas/${selectedMovie.id}`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ popular: newValue })
                });

                if (!res.ok) {
                    throw new Error('Error al guardar popular en servidor');
                }
                // sincronizar con respuesta actualizada
                const data = await res.json();
                if (data && data.pelicula) {
                    peliculas[idx] = data.pelicula;
                    selectedMovie = data.pelicula;
                    // Si se guardó correctamente en el servidor, eliminar override local si existía
                    _removePopularOverride(selectedMovie.id);
                    renderCarousel();
                    updateStats();
                    updateDetailSection();
                }
            } catch (error) {
                // Si falla la petición al servidor, guardar la preferencia localmente
                console.warn('No se pudo persistir popular en servidor, guardando localmente:', error);
                try {
                    _setPopularOverride(selectedMovie.id, newValue);
                    // Guardado local silencioso: no mostrar modal para mantener acción rápida
                    console.info('Preferencia popular guardada localmente para id=', selectedMovie.id);
                } catch (e) {
                    // Si tampoco se puede guardar localmente, revertir y avisar
                    console.error('No se pudo guardar localmente:', e);
                    selectedMovie.popular = !newValue;
                    if (idx !== -1) peliculas[idx].popular = selectedMovie.popular;
                    popularStar.classList.toggle('active', selectedMovie.popular);
                    popularStar.textContent = selectedMovie.popular ? '★' : '☆';
                    renderCarousel();
                    updateStats();
                    mostrarResultado('✗ Error', 'No se pudo guardar la preferencia popular en el servidor ni en localStorage');
                }
            }
        });
    }

    const contenidoVal = (selectedMovie.contenido || 'pelicula').toString().toLowerCase();
    document.getElementById('datoContenido').textContent = contenidoVal === 'pelicula' ? 'Película' : 'Serie';
    document.getElementById('datoCategoría').textContent = selectedMovie.categorias.join(', ');
    document.getElementById('datoTipo').textContent = selectedMovie.tipo;
    document.getElementById('datoDuracion').textContent = `${selectedMovie.duracion} min`;
    document.getElementById('datoSatisfaccion').textContent = selectedMovie.satisfaccion;
    
    // Mostrar botón eliminar cuando hay película seleccionada
    btnEliminar.style.display = 'block';
}

// ========== ESTADÍSTICAS ==========
function updateStats() {
    updateTopMovies();
    updateBarChart();
}

function updateTopMovies() {
    topMovies.innerHTML = '';

    if (peliculas.length === 0) {
        topMovies.innerHTML = '<p style="color: #999;">No hay películas aún</p>';
        return;
    }

    // Ordenar por satisfacción DESC, luego por antigüedad (id ASC = más antiguo primero)
    const satisfaccionOrder = { 'alto': 3, 'medio': 2, 'bajo': 1 };
    const sorted = [...peliculas].sort((a, b) => {
        const diffSatisfaccion = satisfaccionOrder[b.satisfaccion] - satisfaccionOrder[a.satisfaccion];
        if (diffSatisfaccion === 0) {
            // Si tienen la misma satisfacción, mostrar el más antiguo primero (menor id)
            return a.id - b.id;
        }
        return diffSatisfaccion;
    }).slice(0, 5);

    sorted.forEach((pelicula) => {
        const stars = getSatisfaccionStars(pelicula.satisfaccion);
        const starsHTML = Array(5)
            .fill()
            .map((_, i) => `<span class="star ${i < stars ? '' : 'empty'}">★</span>`)
            .join('');

        const rankDiv = document.createElement('div');
        rankDiv.className = 'movie-rank';
        rankDiv.innerHTML = `
            <span class="movie-rank-name">${pelicula.nombre}</span>
            <div class="movie-rank-stars">${starsHTML}</div>
        `;
        topMovies.appendChild(rankDiv);
    });
}

function getSatisfaccionStars(satisfaccion) {
    const stars = { 'alto': 5, 'medio': 3, 'bajo': 2 };
    return stars[satisfaccion] || 0;
}

function updateBarChart() {
    barChart.innerHTML = '';

    if (peliculas.length === 0) {
        barChart.innerHTML = '<p style="color: #999; text-align: center; padding: 2rem;">No hay películas aún</p>';
        return;
    }

    // Ordenar por satisfacción DESC, luego por antigüedad (id ASC = más antiguo primero)
    const satisfaccionOrder = { 'alto': 3, 'medio': 2, 'bajo': 1 };
    const top5 = [...peliculas].sort((a, b) => {
        const diffSatisfaccion = satisfaccionOrder[b.satisfaccion] - satisfaccionOrder[a.satisfaccion];
        if (diffSatisfaccion === 0) {
            // Si tienen la misma satisfacción, mostrar el más antiguo primero (menor id)
            return a.id - b.id;
        }
        return diffSatisfaccion;
    }).slice(0, 5);

    top5.forEach((pelicula) => {
        const barGroup = document.createElement('div');
        barGroup.className = 'bar-group';

        // Título con nombre de película
        const title = document.createElement('div');
        title.className = 'bar-group-title';
        title.textContent = pelicula.nombre;

        // Celda de Tipo de Contenido
        const cellContenido = document.createElement('div');
        cellContenido.className = 'data-cell';

        const labelContenido = document.createElement('div');
        labelContenido.className = 'data-label';
        labelContenido.textContent = 'Contenido';

        const valueContenido = document.createElement('div');
        valueContenido.className = 'data-value';
        valueContenido.textContent = pelicula.contenido === 'pelicula' ? '🎬 Película' : '📺 Serie';
        valueContenido.style.color = pelicula.contenido === 'pelicula' ? '#44ff88' : '#ff9944';

        cellContenido.appendChild(labelContenido);
        cellContenido.appendChild(valueContenido);

        // Celda de Tipo
        const cellTipo = document.createElement('div');
        cellTipo.className = 'data-cell';

        const labelTipo = document.createElement('div');
        labelTipo.className = 'data-label';
        labelTipo.textContent = 'Tipo';

        const valueTipo = document.createElement('div');
        valueTipo.className = `data-value tipo-${pelicula.tipo}`;
        valueTipo.textContent = pelicula.tipo === 'nueva' ? '✓ Nueva' : '↻ Repetida';

        cellTipo.appendChild(labelTipo);
        cellTipo.appendChild(valueTipo);

        // Celda de Satisfacción
        const cellSatisfaccion = document.createElement('div');
        cellSatisfaccion.className = 'data-cell';

        const labelSatisfaccion = document.createElement('div');
        labelSatisfaccion.className = 'data-label';
        labelSatisfaccion.textContent = 'Satisfacción';

        const valueSatisfaccion = document.createElement('div');
        valueSatisfaccion.className = `data-value satisfaccion-${pelicula.satisfaccion}`;
        
        if (pelicula.satisfaccion === 'alto') {
            valueSatisfaccion.textContent = '★★★ Alto';
        } else if (pelicula.satisfaccion === 'medio') {
            valueSatisfaccion.textContent = '★★ Medio';
        } else {
            valueSatisfaccion.textContent = '★ Bajo';
        }

        cellSatisfaccion.appendChild(labelSatisfaccion);
        cellSatisfaccion.appendChild(valueSatisfaccion);

        // Celda de Duración
        const cellDuracion = document.createElement('div');
        cellDuracion.className = 'data-cell';

        const labelDuracion = document.createElement('div');
        labelDuracion.className = 'data-label';
        labelDuracion.textContent = 'Duración';

        const valueDuracion = document.createElement('div');
        valueDuracion.className = 'data-value';
        valueDuracion.textContent = `${pelicula.duracion} min`;
        valueDuracion.style.color = '#ffaa44';

        cellDuracion.appendChild(labelDuracion);
        cellDuracion.appendChild(valueDuracion);

        barGroup.appendChild(title);
        barGroup.appendChild(cellContenido);
        barGroup.appendChild(cellTipo);
        barGroup.appendChild(cellSatisfaccion);
        barGroup.appendChild(cellDuracion);

        barChart.appendChild(barGroup);
    });

    // Agregar leyenda
    const legend = document.createElement('div');
    legend.className = 'bar-legend';
    legend.innerHTML = `
        <div class="legend-item">
            <div class="legend-color" style="background: #ff4444;"></div>
            <span><strong>Película #1:</strong> Top 1</span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #44aaff;"></div>
            <span><strong>Película #2:</strong> Top 2</span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #44ff88;"></div>
            <span><strong>Película #3:</strong> Top 3</span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #ffaa44;"></div>
            <span><strong>Película #4:</strong> Top 4</span>
        </div>
        <div class="legend-item">
            <div class="legend-color" style="background: #cc44ff;"></div>
            <span><strong>Película #5:</strong> Top 5</span>
        </div>
    `;
    barChart.appendChild(legend);
}

// ========== GESTIÓN DE AUTENTICACIÓN ==========
let usuarioActual = null;

// Elementos de autenticación
const perfilBtn = document.getElementById('perfilBtn');
const perfilMenu = document.getElementById('perfilMenu');
const perfilUserInfo = document.getElementById('perfilUserInfo');
const perfilLogout = document.getElementById('perfilLogout');
const modalAutenticacion = document.getElementById('modalAutenticacion');
const closeModalAuth = document.getElementById('closeModalAuth');
const authTabs = document.querySelectorAll('.auth-tab');
const formLogin = document.getElementById('formLogin');
const formRegister = document.getElementById('formRegister');
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');

// Elementos para confirmación de eliminación
const modalConfirmEliminar = document.getElementById('modalConfirmEliminar');
const closeConfirmEliminar = document.getElementById('closeConfirmEliminar');
const btnCancelarEliminar = document.getElementById('btnCancelarEliminar');
const btnConfirmarEliminar = document.getElementById('btnConfirmarEliminar');
const confirmEliminarTitle = document.getElementById('confirmEliminarTitle');
const confirmEliminarMsg = document.getElementById('confirmEliminarMsg');

// Elementos para resultado de operación
const modalResultado = document.getElementById('modalResultado');
const closeModalResultado = document.getElementById('closeModalResultado');
const resultadoTitle = document.getElementById('resultadoTitle');
const resultadoMsg = document.getElementById('resultadoMsg');

let idPeliculaAEliminar = null;

// Elementos del foro
const formForo = document.getElementById('formForo');
const foroPelicula = document.getElementById('foroPelicula');
const foroCalificacion = document.getElementById('foroCalificacion');
const foroResena = document.getElementById('foroResena');
const btnEnviarForo = document.getElementById('btnEnviarForo');
const starsInput = document.getElementById('starsInput');
const forumComments = document.getElementById('forumComments');
const forumLoginMsg = document.getElementById('forumLoginMsg');
let calificacionSeleccionada = 0;
function cargarUsuarioLocal() {
    const user = localStorage.getItem('usuarioActual');
    if (user) {
        usuarioActual = JSON.parse(user);
        actualizarUIUsuario();
    }
}

// Guardar usuario en localStorage
function guardarUsuarioLocal(user) {
    localStorage.setItem('usuarioActual', JSON.stringify(user));
}

// Actualizar UI cuando hay usuario
function actualizarUIUsuario() {
    if (usuarioActual) {
        // Mostrar bienvenida
        perfilUserInfo.innerHTML = `
            <div class="perfil-user-welcome">¡Bienvenido!</div>
            <div class="perfil-user-name">${usuarioActual.username}</div>
        `;
        perfilLogout.classList.add('show');
    } else {
        // Volver a mostrar perfil vacío
        perfilUserInfo.innerHTML = '';
        perfilLogout.classList.remove('show');
        loginTab.classList.add('active');
        registerTab.classList.remove('active');
        authTabs[0].classList.add('active');
        authTabs[1].classList.remove('active');
        loginTab.style.display = 'block';
        registerTab.style.display = 'none';
    }
    // Actualizar UI del foro
    actualizarUIForo();
}

// Toggle del menú de perfil
perfilBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!usuarioActual) {
        // Si no hay usuario, abrir modal de autenticación
        modalAutenticacion.classList.add('active');
        body.classList.add('no-scroll');
        perfilMenu.classList.remove('show');
    } else {
        // Si hay usuario, toggle el menú
        perfilMenu.classList.toggle('show');
    }
});

// Cerrar menú al hacer click afuera
document.addEventListener('click', (e) => {
    if (e.target !== perfilBtn && !perfilBtn.contains(e.target)) {
        perfilMenu.classList.remove('show');
    }
});

// Cerrar sesión
perfilLogout.addEventListener('click', () => {
    usuarioActual = null;
    localStorage.removeItem('usuarioActual');
    actualizarUIUsuario();
    perfilMenu.classList.remove('show');
});

// ========== MODAL DE AUTENTICACIÓN ==========
closeModalAuth.addEventListener('click', () => {
    modalAutenticacion.classList.remove('active');
    body.classList.remove('no-scroll');
});

modalAutenticacion.addEventListener('click', (e) => {
    if (e.target === modalAutenticacion) {
        modalAutenticacion.classList.remove('active');
        body.classList.remove('no-scroll');
    }
});

// Tabs en modal de autenticación
authTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const tabName = tab.getAttribute('data-tab');
        
        // Remove active class from all tabs
        authTabs.forEach(t => t.classList.remove('active'));
        loginTab.classList.remove('active');
        registerTab.classList.remove('active');
        
        // Add active class to clicked tab
        tab.classList.add('active');
        
        if (tabName === 'login') {
            loginTab.classList.add('active');
            loginTab.style.display = 'block';
            registerTab.style.display = 'none';
        } else {
            registerTab.classList.add('active');
            loginTab.style.display = 'none';
            registerTab.style.display = 'block';
        }
    });
});

// Inicializar tabs
loginTab.classList.add('active');
loginTab.style.display = 'block';
registerTab.style.display = 'none';

// Login
formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const username = document.getElementById('loginUsername').value;
    const password = document.getElementById('loginPassword').value;
    
    // Verificar si el usuario existe en localStorage
    const usuariosGuardados = JSON.parse(localStorage.getItem('usuarios') || '[]');
    const usuarioEncontrado = usuariosGuardados.find(u => u.username === username && u.password === password);
    
    if (usuarioEncontrado) {
        usuarioActual = usuarioEncontrado;
        guardarUsuarioLocal(usuarioActual);
        actualizarUIUsuario();
        modalAutenticacion.classList.remove('active');
        formLogin.reset();
        mostrarResultado('✓ Bienvenido', `¡Sesión iniciada correctamente!\n${usuarioActual.username}`);
    } else {
        mostrarResultado('✗ Error', 'Usuario o contraseña incorrectos');
    }
});

// Registro
formRegister.addEventListener('submit', (e) => {
    e.preventDefault();
    
    const nombre = document.getElementById('registerNombre').value;
    const apellido = document.getElementById('registerApellido').value;
    const username = document.getElementById('registerUsername').value;
    const password = document.getElementById('registerPassword').value;
    const passwordConfirm = document.getElementById('registerPasswordConfirm').value;
    
    if (password !== passwordConfirm) {
        mostrarResultado('✗ Error', 'Las contraseñas no coinciden');
        return;
    }
    
    // Verificar si el usuario ya existe
    const usuariosGuardados = JSON.parse(localStorage.getItem('usuarios') || '[]');
    if (usuariosGuardados.find(u => u.username === username)) {
        mostrarResultado('✗ Error', 'El nombre de usuario ya existe');
        return;
    }
    
    // Crear nuevo usuario
    const nuevoUsuario = {
        nombre,
        apellido,
        username,
        password
    };
    
    usuariosGuardados.push(nuevoUsuario);
    localStorage.setItem('usuarios', JSON.stringify(usuariosGuardados));
    
    // Login automático
    usuarioActual = nuevoUsuario;
    guardarUsuarioLocal(usuarioActual);
    actualizarUIUsuario();
    modalAutenticacion.classList.remove('active');
    formRegister.reset();
    mostrarResultado('✓ Registro Exitoso', `¡Bienvenido ${username}!\nYa puedes comentar en el foro`);
});

// ========== MODAL CONFIRMACIÓN ELIMINACIÓN ==========
closeConfirmEliminar.addEventListener('click', () => {
    modalConfirmEliminar.classList.remove('active');
    body.classList.remove('no-scroll');
});

btnCancelarEliminar.addEventListener('click', () => {
    modalConfirmEliminar.classList.remove('active');
    body.classList.remove('no-scroll');
    idPeliculaAEliminar = null;
});

modalConfirmEliminar.addEventListener('click', (e) => {
    if (e.target === modalConfirmEliminar) {
        modalConfirmEliminar.classList.remove('active');
        body.classList.remove('no-scroll');
    }
});

// Event listener para cerrar modal de resultado
closeModalResultado.addEventListener('click', () => {
    modalResultado.classList.remove('active');
    body.classList.remove('no-scroll');
});

modalResultado.addEventListener('click', (e) => {
    if (e.target === modalResultado) {
        modalResultado.classList.remove('active');
        body.classList.remove('no-scroll');
    }
});

// Función para mostrar resultado
function mostrarResultado(titulo, mensaje) {
    resultadoTitle.textContent = titulo;
    resultadoMsg.textContent = mensaje;
    modalResultado.classList.add('active');
    body.classList.add('no-scroll');
}

btnConfirmarEliminar.addEventListener('click', async () => {
    if (!idPeliculaAEliminar) return;
    
    try {
        btnConfirmarEliminar.disabled = true;
        btnConfirmarEliminar.textContent = '⏳ Eliminando...';
        
        await eliminarPelicula(idPeliculaAEliminar);
        await cargarPeliculas();
        
        selectedMovie = null;
        renderCarousel();
        updateStats();
        updateDetailSection();
        
        modalConfirmEliminar.classList.remove('active');
        body.classList.remove('no-scroll');
        btnConfirmarEliminar.disabled = false;
        btnConfirmarEliminar.textContent = 'Eliminar';
        idPeliculaAEliminar = null;
        
        // Mostrar resultado en modal
        mostrarResultado('✓ Éxito', '¡Película eliminada correctamente!');
    } catch (error) {
        btnConfirmarEliminar.disabled = false;
        btnConfirmarEliminar.textContent = 'Eliminar';
        // Mostrar error en modal
        mostrarResultado('✗ Error', 'Error al eliminar: ' + error.message);
    }
});

// Reemplazar el event listener del botón eliminar
btnEliminar.removeEventListener('click', () => {});
btnEliminar.addEventListener('click', () => {
    if (!selectedMovie) {
        mostrarResultado('⚠ Atención', 'Por favor, selecciona una película primero');
        return;
    }

    idPeliculaAEliminar = selectedMovie.id;
    const tipoContenido = selectedMovie.contenido === 'pelicula' ? 'película' : 'serie';
    confirmEliminarMsg.textContent = `¿Estás seguro de que deseas eliminar toda la información de esta ${tipoContenido}?`;
    
    modalConfirmEliminar.classList.add('active');
    body.classList.add('no-scroll');
});

// ========== GESTIÓN DEL FORO ==========
// Cargar comentarios desde localStorage
function cargarComentarios() {
    const comentarios = JSON.parse(localStorage.getItem('comentariosForo') || '[]');
    mostrarComentarios(comentarios);
    renderCommentRanking();
}

// Guardar comentarios en localStorage
function guardarComentario(comentario) {
    const comentarios = JSON.parse(localStorage.getItem('comentariosForo') || '[]');
    comentarios.unshift(comentario);
    localStorage.setItem('comentariosForo', JSON.stringify(comentarios));
}

// Mostrar comentarios en la UI
function mostrarComentarios(comentarios) {
    forumComments.innerHTML = '';
    
    if (comentarios.length === 0) {
        forumComments.innerHTML = '<div class="forum-empty">No hay comentarios aún. ¡Sé el primero en comentar!</div>';
        return;
    }
    
    comentarios.forEach(comentario => {
        const comentarioEl = document.createElement('div');
        comentarioEl.className = 'comment-item';
        
        // Generar initial del usuario
        const initial = comentario.username.charAt(0).toUpperCase();
        
        comentarioEl.innerHTML = `
            <div class="comment-header">
                <div class="comment-profile">${initial}</div>
                <div class="comment-info">
                    <div class="comment-username">${comentario.username}</div>
                    <div class="comment-movie">${comentario.pelicula}</div>
                    <div class="comment-stars">${'★'.repeat(comentario.calificacion)}${'☆'.repeat(5 - comentario.calificacion)}</div>
                </div>
            </div>
            <p class="comment-text">${comentario.resena}</p>
            <div class="comment-date">${new Date(comentario.fecha).toLocaleDateString('es-ES')}</div>
        `;
        
        forumComments.appendChild(comentarioEl);
    });
}

// Obtener comentarios (helper)
function getComentarios() {
    return JSON.parse(localStorage.getItem('comentariosForo') || '[]');
}

// Renderizar ranking basado en los comentarios del foro
function renderCommentRanking() {
    const comentarios = getComentarios();

    // Top comentaristas (por número de comentarios) — guardamos posible avatar si existe
    const commentersMap = {};
    comentarios.forEach(c => {
        const name = c.username || 'Anon';
        const avatar = c.avatarUrl || c.avatar || null;
        if (!commentersMap[name]) commentersMap[name] = { count: 0, avatar: avatar };
        commentersMap[name].count++;
        // si aún no tenemos avatar y este comentario aporta uno, usarlo
        if (!commentersMap[name].avatar && avatar) commentersMap[name].avatar = avatar;
    });

    const commentersArr = Object.keys(commentersMap).map(name => ({ name, count: commentersMap[name].count, avatar: commentersMap[name].avatar }));
    commentersArr.sort((a, b) => b.count - a.count);

    const topCommenters = commentersArr.slice(0, 5);
    const commentersContainer = document.getElementById('rankingCommenters');
    if (commentersContainer) {
        commentersContainer.innerHTML = '';
        if (topCommenters.length === 0) {
            commentersContainer.innerHTML = '<p style="color:#999;">Aún no hay comentarios</p>';
        } else {
            topCommenters.forEach((c, i) => {
                const el = document.createElement('div');
                el.className = 'ranking-item';
                el.style.animationDelay = `${i * 70}ms`;

                const pos = document.createElement('div');
                pos.className = 'ranking-pos';
                // si es top-3, renderizamos una medalla SVG, si no mostramos número
                if (i === 0 || i === 1 || i === 2) {
                    const medal = document.createElement('div');
                    medal.className = 'medal';
                    medal.innerHTML = (function(rank){
                        if (rank === 0) return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle class="gold" cx="32" cy="24" r="14"/><path class="gold-ribbon" d="M16 44c0 0 6 6 16 6s16-6 16-6v6H16z"/></svg>';
                        if (rank === 1) return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle class="silver" cx="32" cy="24" r="14"/><path class="silver-ribbon" d="M16 44c0 0 6 6 16 6s16-6 16-6v6H16z"/></svg>';
                        return '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><circle class="bronze" cx="32" cy="24" r="14"/><path class="bronze-ribbon" d="M16 44c0 0 6 6 16 6s16-6 16-6v6H16z"/></svg>';
                    })(i);
                    pos.appendChild(medal);
                } else if (i === 3) {
                    // 4th place: laurel
                    const laurel = document.createElement('div');
                    laurel.className = 'medal laurel';
                    laurel.innerHTML = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><g class="laurel-leaves"><path d="M8 32c8-12 20-12 20-12"/><path d="M56 32c-8-12-20-12-20-12"/></g><circle cx="32" cy="24" r="8" class="laurel-center"/></svg>';
                    pos.appendChild(laurel);
                } else if (i === 4) {
                    // 5th place: ribbon/honorable
                    const ribbon = document.createElement('div');
                    ribbon.className = 'medal ribbon';
                    ribbon.innerHTML = '<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect x="14" y="8" width="36" height="24" rx="4" class="ribbon-rect"/><path d="M20 34 l-6 12 l12 -6 l6 6 l6 -6 l12 6 l-6 -12" class="ribbon-tails"/></svg>';
                    pos.appendChild(ribbon);
                } else {
                    // numbered badge for ranks > 5
                    pos.classList.add('ranking-pos-number');
                    pos.textContent = `${i+1}`;
                }

                // Only show the name (no avatar)
                const info = document.createElement('div');
                info.className = 'commenter-info';
                const nameEl = document.createElement('div');
                nameEl.className = 'ranking-name';
                nameEl.textContent = c.name;
                info.appendChild(nameEl);

                const countBadge = document.createElement('div');
                countBadge.className = 'count-badge';
                countBadge.textContent = c.count;

                el.appendChild(pos);
                el.appendChild(info);
                el.appendChild(countBadge);

                commentersContainer.appendChild(el);
            });
        }
    }

    // Top películas por calificación promedio (y número de comentarios)
    const moviesMap = {}; // pelicula -> {sum, count}
    comentarios.forEach(c => {
        const movie = c.pelicula || 'Sin título';
        const score = parseInt(c.calificacion) || 0;
        if (!moviesMap[movie]) moviesMap[movie] = { sum: 0, count: 0 };
        moviesMap[movie].sum += score;
        moviesMap[movie].count += 1;
    });

    const moviesArr = Object.keys(moviesMap).map(name => ({
        name,
        avg: moviesMap[name].count > 0 ? moviesMap[name].sum / moviesMap[name].count : 0,
        count: moviesMap[name].count
    }));

    // Ordenar por promedio desc, luego por cantidad desc
    moviesArr.sort((a, b) => {
        if (b.avg === a.avg) return b.count - a.count;
        return b.avg - a.avg;
    });

    const topMovies = moviesArr.slice(0, 5);
    const moviesContainer = document.getElementById('rankingTopMoviesByComments');
    if (moviesContainer) {
        moviesContainer.innerHTML = '';
        if (topMovies.length === 0) {
            moviesContainer.innerHTML = '<p style="color:#999;">Aún no hay calificaciones en el foro</p>';
        } else {
            topMovies.forEach((m, i) => {
                const el = document.createElement('div');
                el.className = 'ranking-item';
                el.style.animationDelay = `${i * 70}ms`;

                const pos = document.createElement('div');
                pos.className = 'ranking-pos';
                if (i === 0 || i === 1 || i === 2) {
                    const medal = document.createElement('div');
                    medal.className = 'medal';
                    medal.innerHTML = (function(rank){
                        if (rank === 0) return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="10" r="6" fill="#ffd54a"/><path d="M7 22c0-2.5 5-4 5-4s5 1.5 5 4v0H7z" fill="#ffb300"/></svg>';
                        if (rank === 1) return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="10" r="6" fill="#cfd8dc"/><path d="M7 22c0-2.5 5-4 5-4s5 1.5 5 4v0H7z" fill="#b0bec5"/></svg>';
                        return '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="10" r="6" fill="#d7a07a"/><path d="M7 22c0-2.5 5-4 5-4s5 1.5 5 4v0H7z" fill="#b36a2b"/></svg>';
                    })(i);
                    pos.appendChild(medal);
                } else if (i === 3) {
                    const laurel = document.createElement('div');
                    laurel.className = 'medal laurel';
                    laurel.innerHTML = '<svg width="28" height="28" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><g class="laurel-leaves"><path d="M8 32c8-12 20-12 20-12"/><path d="M56 32c-8-12-20-12-20-12"/></g><circle cx="32" cy="24" r="8" class="laurel-center"/></svg>';
                    pos.appendChild(laurel);
                } else if (i === 4) {
                    const ribbon = document.createElement('div');
                    ribbon.className = 'medal ribbon';
                    ribbon.innerHTML = '<svg width="28" height="28" viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><rect x="14" y="8" width="36" height="24" rx="4" class="ribbon-rect"/><path d="M20 34 l-6 12 l12 -6 l6 6 l6 -6 l12 6 l-6 -12" class="ribbon-tails"/></svg>';
                    pos.appendChild(ribbon);
                } else {
                    pos.classList.add('ranking-pos-number');
                    pos.textContent = `${i+1}`;
                }

                const nameEl = document.createElement('div');
                nameEl.className = 'ranking-name';
                nameEl.textContent = m.name;

                const meta = document.createElement('div');
                meta.className = 'meta-badges';

                const avgBadge = document.createElement('div');
                avgBadge.className = 'avg-badge';
                avgBadge.innerHTML = `<span class="star">★</span> ${m.avg.toFixed(1)}`;

                meta.appendChild(avgBadge);

                el.appendChild(pos);
                el.appendChild(nameEl);
                el.appendChild(meta);

                moviesContainer.appendChild(el);
            });
        }
    }
}

// Actualizar lista de películas en selector del foro
function actualizarSelectPeliculas() {
    foroPelicula.innerHTML = '<option value="">-- Elige una película --</option>';
    
    peliculas.forEach(pelicula => {
        const option = document.createElement('option');
        option.value = pelicula.nombre;
        option.textContent = pelicula.nombre;
        foroPelicula.appendChild(option);
    });
}



// Manejo de estrellas en el foro
const stars = starsInput.querySelectorAll('.star');
stars.forEach(star => {
    star.addEventListener('click', () => {
        calificacionSeleccionada = parseInt(star.getAttribute('data-value'));
        foroCalificacion.value = calificacionSeleccionada;
        
        // Actualizar UI de estrellas
        stars.forEach((s, index) => {
            if (index < calificacionSeleccionada) {
                s.classList.add('active');
            } else {
                s.classList.remove('active');
            }
        });
    });
    
    // Hover effect
    star.addEventListener('mouseenter', () => {
        const value = parseInt(star.getAttribute('data-value'));
        stars.forEach((s, index) => {
            if (index < value) {
                s.style.color = '#ff4444';
            } else {
                s.style.color = '#555';
            }
        });
    });
});

starsInput.addEventListener('mouseleave', () => {
    stars.forEach((s, index) => {
        if (index < calificacionSeleccionada) {
            s.classList.add('active');
            s.style.color = '#ff4444';
        } else {
            s.classList.remove('active');
            s.style.color = '#555';
        }
    });
});

// Actualizar UI del foro según autenticación
function actualizarUIForo() {
    if (usuarioActual) {
        formForo.style.display = 'block';
        btnEnviarForo.disabled = false;
        forumLoginMsg.classList.remove('show');
    } else {
        formForo.style.display = 'none';
        btnEnviarForo.disabled = true;
        forumLoginMsg.classList.add('show');
    }
}

// Envío del formulario del foro
formForo.addEventListener('submit', (e) => {
    e.preventDefault();
    
    if (!usuarioActual) {
        mostrarResultado('✗ No autorizado', 'Debes iniciar sesión para comentar');
        return;
    }
    
    if (!foroPelicula.value) {
        mostrarResultado('⚠ Campo requerido', 'Selecciona una película');
        return;
    }
    
    if (calificacionSeleccionada === 0) {
        mostrarResultado('⚠ Campo requerido', 'Selecciona una calificación');
        return;
    }
    
    if (!foroResena.value.trim()) {
        mostrarResultado('⚠ Campo requerido', 'Escribe un comentario');
        return;
    }
    
    // Crear objeto comentario
    const comentario = {
        username: usuarioActual.username,
        pelicula: foroPelicula.value,
        calificacion: calificacionSeleccionada,
        resena: foroResena.value,
        fecha: new Date().toISOString()
    };
    
    // Guardar comentario
    guardarComentario(comentario);
    
    // Recargar comentarios
    cargarComentarios();
    
    // Limpiar formulario
    formForo.reset();
    calificacionSeleccionada = 0;
    foroCalificacion.value = 0;
    stars.forEach(s => s.classList.remove('active'));
    
    mostrarResultado('✓ Comentario enviado', '¡Tu comentario ha sido agregado correctamente!');
});

// ========== INICIALIZACIÓN ==========
async function init() {
    cargarUsuarioLocal();
    await cargarPeliculas();
    // Aplicar overrides locales (popular) si se marcaron mientras el servidor estaba offline
    applyLocalPopularOverrides();
    actualizarSelectPeliculas();
    cargarComentarios();
    actualizarUIForo();
    renderCarousel();
    updateStats();
    if (peliculas.length > 0) {
        selectedMovie = peliculas[0];
        updateDetailSection();
    }
}

init();
