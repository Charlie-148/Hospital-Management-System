import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AIChatProvider } from './context/AIChatContext';
import AppRoutes from './routes/AppRoutes';

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AIChatProvider>
          <AppRoutes />
        </AIChatProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
