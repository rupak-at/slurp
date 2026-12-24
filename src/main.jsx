import { createRoot } from 'react-dom/client';
import '@fontsource/bagel-fat-one/latin-400.css';
import '@fontsource-variable/instrument-sans/wght.css';
import './styles.css';
import App from './App.jsx';
import { sound } from './sound.js';

createRoot(document.getElementById('root')).render(<App />);
sound.arm();
