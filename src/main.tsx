import React from 'react';
import ReactDOM from 'react-dom/client';
import { HomePage } from './pages/HomePage';
import { VisualizationPage } from './pages/VisualizationPage';
import { detectVisualizationSlug } from './routing';
import './styles.css';

const slug = detectVisualizationSlug(window.location.pathname, import.meta.env.BASE_URL);
const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Missing #root element');
}

ReactDOM.createRoot(rootElement).render(
  <React.StrictMode>{slug ? <VisualizationPage slug={slug} /> : <HomePage />}</React.StrictMode>
);
