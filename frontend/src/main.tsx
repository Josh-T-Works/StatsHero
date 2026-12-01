import { createRoot } from 'react-dom/client';
import App from './App';
import './style.css';

const rootElement = document.getElementById('app');
if (!rootElement) {
  throw new Error('Could not find the app root element.');
}

createRoot(rootElement).render(<App />);
