// Conexión con Firebase. Estos datos son públicos por diseño: identifican el proyecto, no dan permisos.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js';

const app = initializeApp({
  apiKey: 'AIzaSyAt8ti_QH46n7dSgU7j6pXsxWQF26Zarxg',
  authDomain: 'starwars-5bd8f.firebaseapp.com',
  projectId: 'starwars-5bd8f',
  storageBucket: 'starwars-5bd8f.firebasestorage.app',
  messagingSenderId: '959773685083',
  appId: '1:959773685083:web:08fa201c86d789a6d3567e',
  measurementId: 'G-YJ2WCG23P7'
});

// Las visitas se cuentan solo en el sitio publicado, no al probar en la compu.
if (!['localhost', '127.0.0.1'].includes(location.hostname)) {
  import('https://www.gstatic.com/firebasejs/13.5.1/firebase-analytics.js').then(async a => { if (await a.isSupported()) a.getAnalytics(app); }).catch(() => { });
}
