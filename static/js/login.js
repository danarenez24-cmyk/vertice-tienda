document.addEventListener('DOMContentLoaded', function () {
    const passwordInput = document.getElementById('passwordInput');
    const toggleIcon = document.getElementById('togglePasswordIcon');
    const chkTerminos = document.getElementById('acepta_terminos');
    const errTerminos = document.getElementById('error-terminos');
    const formStep1 = document.getElementById('formStep1');

    // Ojito de contraseña
    if (toggleIcon && passwordInput) {
        toggleIcon.addEventListener('click', function () {
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                toggleIcon.classList.remove('fa-eye');
                toggleIcon.classList.add('fa-eye-slash');
            } else {
                passwordInput.type = 'password';
                toggleIcon.classList.remove('fa-eye-slash');
                toggleIcon.classList.add('fa-eye');
            }
        });
    }

    // Validación de Checkbox Términos y Condiciones
    if (formStep1 && chkTerminos) {
        formStep1.addEventListener('submit', function (e) {
            if (!chkTerminos.checked) {
                e.preventDefault();
                if (errTerminos) {
                    errTerminos.textContent = 'Debes aceptar los Términos de uso y la Política de privacidad para continuar.';
                    errTerminos.style.display = 'block';
                }
            }
        });

        chkTerminos.addEventListener('change', function () {
            if (chkTerminos.checked && errTerminos) {
                errTerminos.style.display = 'none';
            }
        });
    }

    // Renderizar botón de Google exactamente al mismo ancho que el botón de QR
    inicializarBotonGoogleResponsivo();
});

function inicializarBotonGoogleResponsivo() {
    const wrapper = document.getElementById('googleButtonWrapper');
    if (!wrapper) return;

    const clientId = wrapper.dataset.clientId;
    const loginUri = wrapper.dataset.loginUri;
    let ultimoAncho = 0;

    function renderizarGoogleBtn() {
        if (!window.google || !google.accounts || !google.accounts.id) return false;

        const anchoContenedor = Math.round(wrapper.getBoundingClientRect().width);
        // Google acepta entre 200px y 400px como máximo
        const anchoFinal = Math.max(200, Math.min(400, anchoContenedor || 360));

        if (anchoFinal === ultimoAncho) return true;
        ultimoAncho = anchoFinal;

        wrapper.innerHTML = '';
        google.accounts.id.initialize({
            client_id: clientId,
            ux_mode: 'redirect',
            login_uri: loginUri,
            auto_prompt: false
        });

        google.accounts.id.renderButton(wrapper, {
            type: 'standard',
            shape: 'rectangular',
            theme: 'outline',
            text: 'continue_with',
            size: 'large',
            logo_alignment: 'left',
            width: anchoFinal
        });
        return true;
    }

    if (!renderizarGoogleBtn()) {
        const esperaSDK = setInterval(() => {
            if (renderizarGoogleBtn()) clearInterval(esperaSDK);
        }, 120);
        setTimeout(() => clearInterval(esperaSDK), 6000);
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(renderizarGoogleBtn, 150);
    });
}

let intervalPollingQR = null;
let currentQRToken = null;

function abrirModalQR() {
    document.getElementById('modalQR').style.display = 'flex';
    document.getElementById('qrImageContainer').innerHTML = '<p>Generando código QR...</p>';

    fetch('/generar-qr-login/')
        .then(response => response.json())
        .then(data => {
            if (data.status === 'success') {
                currentQRToken = data.token;
                document.getElementById('qrImageContainer').innerHTML = `
                    <img src="data:image/png;base64,${data.qr_image}" alt="Código QR" style="max-width: 200px; width: 100%;">
                `;

                if (intervalPollingQR) clearInterval(intervalPollingQR);
                intervalPollingQR = setInterval(verificarAutorizacionQR, 2000);
            }
        });
}

function verificarAutorizacionQR() {
    if (!currentQRToken) return;

    fetch(`/verificar-estado-qr/${currentQRToken}/`)
        .then(response => response.json())
        .then(data => {
            if (data.status === 'exito') {
                clearInterval(intervalPollingQR);
                window.location.href = data.redirect_url;
            }
        });
}

function cerrarModalQR() {
    document.getElementById('modalQR').style.display = 'none';
    if (intervalPollingQR) clearInterval(intervalPollingQR);
    currentQRToken = null;
}