import { createRoot } from 'react-dom/client';
import '@fontsource/vazirmatn/400.css';
import '@fontsource/vazirmatn/500.css';
import '@fontsource/vazirmatn/700.css';
import '@fontsource/vazirmatn/800.css';
import './styles.css';
import './styles-extra.css';
import './styles-v3.css';
import './styles-v5.css';
import App from './App';

createRoot(document.getElementById('root')!).render(<App />);
