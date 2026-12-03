// ==========================================================================
// 1. MENÚS LATERALES Y OVERLAY (UNIFICADO)
// ==========================================================================

function abrirMenu() {
    const menu = document.getElementById("menu");
    const inicioEl = document.getElementById("inicio");
    const overlay = document.getElementById("overlay");

    if (inicioEl) inicioEl.classList.remove("mostrar", "activo");
    if (menu) {
        const abrir = !menu.classList.contains("mostrar") && !menu.classList.contains("activo");
        menu.classList.toggle("mostrar", abrir);
        menu.classList.toggle("activo", abrir);
        if (overlay) {
            overlay.classList.toggle("mostrar", abrir);
            overlay.classList.toggle("activo", abrir);
        }
    }
}

function inicio() {
    const menu = document.getElementById("menu");
    const inicioEl = document.getElementById("inicio");
    const overlay = document.getElementById("overlay");

    if (menu) menu.classList.remove("mostrar", "activo");
    if (inicioEl) {
        const abrir = !inicioEl.classList.contains("mostrar") && !inicioEl.classList.contains("activo");
        inicioEl.classList.toggle("mostrar", abrir);
        inicioEl.classList.toggle("activo", abrir);
        if (overlay) {
            overlay.classList.toggle("mostrar", abrir);
            overlay.classList.toggle("activo", abrir);
        }
    }
}

function cerrarMenus() {
    const menu = document.getElementById("menu");
    const inicioEl = document.getElementById("inicio");
    const overlay = document.getElementById("overlay");

    if (menu) menu.classList.remove("mostrar", "activo");
    if (inicioEl) inicioEl.classList.remove("mostrar", "activo");
    if (overlay) overlay.classList.remove("mostrar", "activo");
}

window.abrirMenu = abrirMenu;
window.inicio = inicio;
window.cerrarMenus = cerrarMenus;


// ==========================================================================
// 2. UTILIDADES CSRF Y NOTIFICACIONES FLOTANTES (TOAST)
// ==========================================================================

function getCSRFToken(formElement = null) {
    if (formElement) {
        const inputToken = formElement.querySelector('[name="csrfmiddlewaretoken"]');
        if (inputToken && inputToken.value) return inputToken.value;
    }
    const anyToken = document.querySelector('[name="csrfmiddlewaretoken"]');
    if (anyToken && anyToken.value) return anyToken.value;

    const cookies = document.cookie ? document.cookie.split(';') : [];
    for (let i = 0; i < cookies.length; i++) {
        const c = cookies[i].trim();
        if (c.startsWith('csrftoken=')) {
            return decodeURIComponent(c.substring('csrftoken='.length));
        }
    }
    return '';
}

function mostrarToastVertice(titulo, mensaje, linkUrl = '/checkout/', linkTexto = 'VER BOLSA', esError = false) {
    let container = document.getElementById('verticeToastContainer');
    if (!container) {
        container = document.createElement('div');
        container.id = 'verticeToastContainer';
        container.className = 'vertice-toast-container';
        document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `vertice-toast ${esError ? 'error' : ''}`;
    toast.innerHTML = `
        <div class="vertice-toast-info">
            <span class="vertice-toast-title">${titulo}</span>
            <span class="vertice-toast-msg">${mensaje}</span>
        </div>
        ${linkUrl ? `<a href="${linkUrl}" class="vertice-toast-link">${linkTexto}</a>` : ''}
    `;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(8px)';
        toast.style.transition = 'all 0.25s ease';
        setTimeout(() => toast.remove(), 260);
    }, 3600);
}

window.mostrarToastVertice = mostrarToastVertice;


// ==========================================================================
// 3. CONTADOR EN VIVO DEL CARRITO (INYECCIÓN AUTOMÁTICA EN ENCABEZADO)
// ==========================================================================

function renderizarBadgeCarrito(cantidad) {
    const count = parseInt(cantidad, 10) || 0;
    document.querySelectorAll('.icono-carrito-wrapper').forEach(wrapper => {
        let badge = wrapper.querySelector('.cart-badge-count');
        if (!badge) {
            badge = document.createElement('span');
            badge.className = 'cart-badge-count empty';
            wrapper.appendChild(badge);
        }

        badge.textContent = count > 99 ? '99+' : count;
        if (count > 0) {
            badge.classList.remove('empty');
            badge.classList.add('bump');
            setTimeout(() => badge.classList.remove('bump'), 220);
        } else {
            badge.classList.add('empty');
        }
    });
}

async function actualizarContadorCarrito() {
    try {
        const resp = await fetch('/api/carrito/', {
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        });
        if (!resp.ok) return;
        const data = await resp.json();
        renderizarBadgeCarrito(data.count || 0);
    } catch (err) {
        // Silencioso si no hay conexión
    }
}

window.actualizarContadorCarrito = actualizarContadorCarrito;


// ==========================================================================
// 4. SELECTOR DE TALLAS RÁPIDO EN TARJETAS + COMPRA RÁPIDA SIN RECARGAR (AJAX)
// ==========================================================================

function seleccionarTallaCard(btn, talla) {
    if (!btn) return;
    const selector = btn.closest('.card-size-selector');
    if (selector) {
        selector.querySelectorAll('.size-pill-btn').forEach(b => b.classList.remove('selected'));
    }
    btn.classList.add('selected');

    const card = btn.closest('article, .card-producto');
    if (card) {
        const inputTalla = card.querySelector('input[name="talla"]');
        if (inputTalla) inputTalla.value = talla;
    }
}

window.seleccionarTallaCard = seleccionarTallaCard;

function inicializarCompraRapidaAjax() {
    const selectoresForms = [
        '.el-form-quick-add',
        '.ella-form-quick-add',
        '.ninos-form-quick-add',
        '.fde-form-quick-light',
        'form[data-ajax-cart="true"]'
    ].join(', ');

    document.querySelectorAll(selectoresForms).forEach(form => {
        if (form.dataset.ajaxBound === 'true') return;
        form.dataset.ajaxBound = 'true';

        form.addEventListener('submit', async function (e) {
            e.preventDefault();

            const submitBtn = form.querySelector('button[type="submit"]');
            if (submitBtn && submitBtn.disabled) return;

            const textoOriginal = submitBtn ? submitBtn.innerHTML : '';
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<ion-icon name="sync-outline"></ion-icon> AGREGANDO...';
            }

            try {
                const formData = new FormData(form);
                const resp = await fetch(form.action, {
                    method: 'POST',
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRFToken': getCSRFToken(form)
                    },
                    body: formData
                });

                const data = await resp.json();

                if (!resp.ok || !data.ok) {
                    if (data.login_url) {
                        mostrarToastVertice(
                            'Inicia sesión',
                            data.error || 'Debes iniciar sesión para agregar prendas.',
                            data.login_url,
                            'ENTRAR',
                            true
                        );
                    } else {
                        mostrarToastVertice(
                            'Aviso de inventario',
                            data.error || 'No se pudo agregar la prenda.',
                            null,
                            '',
                            true
                        );
                    }
                } else {
                    renderizarBadgeCarrito(data.count);
                    mostrarToastVertice(
                        'Prenda agregada',
                        `${data.producto} (Talla ${data.talla}) se añadió a tu bolsa.`,
                        '/checkout/',
                        'PAGAR'
                    );
                }
            } catch (err) {
                form.submit();
                return;
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = textoOriginal;
                }
            }
        });
    });
}


// ==========================================================================
// 5. FAVORITOS / LISTA DE DESEOS UNIFICADA (TODAS LAS PESTAÑAS)
// ==========================================================================

function pintarBotonFavorito(btn, activo) {
    if (!btn) return;
    btn.classList.toggle('activo', activo);
    btn.classList.toggle('active', activo);
    btn.style.setProperty('background-color', '#ffffff', 'important');
    btn.style.setProperty('color', activo ? '#e11d48' : '#111111', 'important');

    const icon = btn.querySelector('ion-icon');
    if (icon) {
        icon.setAttribute('name', activo ? 'heart' : 'heart-outline');
        if (activo) {
            icon.style.setProperty('color', '#e11d48', 'important');
            icon.style.setProperty('fill', '#e11d48', 'important');
        } else {
            icon.style.removeProperty('color');
            icon.style.removeProperty('fill');
        }
    }
}

async function toggleFavoritoGlobal(btn) {
    if (!btn) return;
    const card = btn.closest('article, .card-producto');
    const productoId = btn.dataset.productoId || card?.querySelector('input[name="producto_id"]')?.value;

    const nuevoEstado = !btn.classList.contains('activo');
    pintarBotonFavorito(btn, nuevoEstado);

    if (!productoId) return;

    try {
        const formData = new FormData();
        formData.append('producto_id', productoId);

        const resp = await fetch('/toggle-favorito/', {
            method: 'POST',
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'X-CSRFToken': getCSRFToken()
            },
            body: formData
        });

        const data = await resp.json();
        if (resp.status === 401 && data.login_url) {
            pintarBotonFavorito(btn, false);
            mostrarToastVertice('Favoritos', 'Inicia sesión para guardar prendas.', data.login_url, 'ENTRAR', true);
            return;
        }

        if (data.ok) {
            const agregado = Boolean(data.agregado);
            pintarBotonFavorito(btn, agregado);
            mostrarToastVertice(
                agregado ? 'Guardado en favoritos' : 'Eliminado de favoritos',
                agregado ? 'La prenda se guardó en tu perfil.' : 'La prenda se quitó de tu lista.',
                '/perfil/?tab=favoritos',
                'VER LISTA'
            );
        }
    } catch (e) {
        // Mantiene estado visual si falla la red
    }
}

async function sincronizarFavoritosUsuario() {
    try {
        const resp = await fetch('/api/favoritos/', {
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        });
        if (!resp.ok) return;
        const data = await resp.json();
        const ids = new Set((data.favoritos || []).map(String));

        document.querySelectorAll('[data-producto-id]').forEach(btn => {
            const prodId = String(btn.dataset.productoId || '');
            if (prodId && ids.has(prodId)) {
                pintarBotonFavorito(btn, true);
            }
        });
    } catch (e) {}
}

// Interceptar cualquier clic en botones de favoritos en fase de captura
document.addEventListener('click', function (e) {
    const btnWishlist = e.target.closest(
        '.btn-wishlist-index, .btn-wishlist-el, .btn-wishlist-ella, .btn-wishlist-ninos, .btn-wishlist-fde-light, .btn-favorito-detalle, [class*="btn-wishlist"]'
    );
    if (!btnWishlist) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    toggleFavoritoGlobal(btnWishlist);
}, true);

window.toggleFavorito = toggleFavoritoGlobal;
window.toggleFavoritoEl = toggleFavoritoGlobal;
window.toggleFavoritoNinos = toggleFavoritoGlobal;
window.toggleFavoritoFde = toggleFavoritoGlobal;
window.toggleFavoritoDetalle = toggleFavoritoGlobal;

document.addEventListener('DOMContentLoaded', function () {
    actualizarContadorCarrito();
    inicializarCompraRapidaAjax();
    sincronizarFavoritosUsuario();
});


// ==========================================================================
// 6. BUSCADOR DESPLEGABLE EN MÓVIL + SUGERENCIAS EN TIEMPO REAL
// ==========================================================================
document.addEventListener('DOMContentLoaded', () => {
    const searchForm = document.querySelector('.search-box-wrapper');
    if (!searchForm) return;

    const searchBtn = searchForm.querySelector('.btn-search-icon');
    const searchInput = searchForm.querySelector('input[type="text"]');
    if (!searchInput) return;

    // Crear contenedor desplegable automáticamente dentro del form del buscador
    let box = searchForm.querySelector('.vertice-sugerencias-box');
    if (!box) {
        box = document.createElement('div');
        box.className = 'vertice-sugerencias-box';
        box.style.display = 'none';
        searchForm.appendChild(box);
    }

    // Detectar sección actual según el action del formulario
    const actionUrl = searchForm.getAttribute('action') || '/';
    let seccionActual = '';
    if (actionUrl.includes('/el/')) seccionActual = 'el';
    else if (actionUrl.includes('/ella/')) seccionActual = 'ella';
    else if (actionUrl.includes('/niños/') || actionUrl.includes('/ni%C3%B1os/')) seccionActual = 'niños';
    else if (actionUrl.includes('/fin_año/') || actionUrl.includes('/fin_a%C3%B1o/')) seccionActual = 'fin_año';

    let timer = null;
    let indiceActivo = -1;

    function escaparHTML(str) {
        return String(str || '').replace(/[&<>"']/g, m => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[m]));
    }

    searchInput.addEventListener('input', function () {
        const q = this.value.trim();
        clearTimeout(timer);
        indiceActivo = -1;

        if (q.length < 2) {
            box.style.display = 'none';
            box.innerHTML = '';
            return;
        }

        timer = setTimeout(async () => {
            try {
                const params = new URLSearchParams({ q });
                if (seccionActual) params.set('seccion', seccionActual);

                const res = await fetch(`/api/buscar-sugerencias/?${params.toString()}`);
                if (!res.ok) return;
                const data = await res.json();

                if (!data.sugerencias || data.sugerencias.length === 0) {
                    box.innerHTML = `<div class="sugerencia-aviso">No encontramos coincidencias para "${escaparHTML(q)}".</div>`;
                    box.style.display = 'block';
                    return;
                }

                let html = '';
                if (data.correccion) {
                    html += `<div class="sugerencia-aviso">Mostrando resultados similares a <strong>${escaparHTML(data.correccion)}</strong></div>`;
                }

                data.sugerencias.forEach(item => {
                    html += `
                        <a href="${item.url}" class="sugerencia-item">
                            <img src="${item.imagen}" alt="${escaparHTML(item.nombre)}" onerror="this.src='/static/media/logo1.png'">
                            <div class="sugerencia-info">
                                <div class="sugerencia-nombre">${escaparHTML(item.nombre)}</div>
                                <div class="sugerencia-meta">${escaparHTML(item.categoria)} · $${Number(item.precio).toFixed(2)} MXN</div>
                            </div>
                        </a>
                    `;
                });

                html += `<a href="${actionUrl}?q=${encodeURIComponent(q)}" class="sugerencia-ver-todos">Ver todos los resultados para "${escaparHTML(q)}" →</a>`;
                box.innerHTML = html;
                box.style.display = 'block';
            } catch (err) {
                console.error('Error cargando sugerencias:', err);
            }
        }, 200);
    });

    // Navegación con flechas arriba/abajo en las sugerencias
    searchInput.addEventListener('keydown', function (e) {
        const items = box.querySelectorAll('.sugerencia-item');
        if (!items.length || box.style.display === 'none') return;

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            indiceActivo = (indiceActivo + 1) % items.length;
            items.forEach((el, idx) => el.classList.toggle('activa', idx === indiceActivo));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            indiceActivo = (indiceActivo - 1 + items.length) % items.length;
            items.forEach((el, idx) => el.classList.toggle('activa', idx === indiceActivo));
        } else if (e.key === 'Enter' && indiceActivo >= 0 && items[indiceActivo]) {
            e.preventDefault();
            window.location.href = items[indiceActivo].href;
        } else if (e.key === 'Escape') {
            box.style.display = 'none';
        }
    });

    searchInput.addEventListener('focus', function () {
        if (box.innerHTML.trim() !== '') {
            box.style.display = 'block';
        }
    });

    if (searchBtn) {
        searchBtn.addEventListener('click', (e) => {
            if (window.innerWidth <= 820) {
                if (!searchForm.classList.contains('search-open')) {
                    e.preventDefault();
                    searchForm.classList.add('search-open');
                    setTimeout(() => searchInput.focus(), 50);
                } else if (!searchInput.value.trim()) {
                    e.preventDefault();
                    searchForm.classList.remove('search-open');
                    box.style.display = 'none';
                }
            }
        });
    }

    document.addEventListener('click', (e) => {
        if (!searchForm.contains(e.target)) {
            box.style.display = 'none';
            if (window.innerWidth <= 820 && searchForm.classList.contains('search-open')) {
                searchForm.classList.remove('search-open');
            }
        }
    });
});