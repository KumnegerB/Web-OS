import React from 'react';
import { Desktop } from './components/desktop/Desktop';
import { OSProvider } from './context/OSContext';

export const App: React.FC = () => {
  return (
    <OSProvider>
      <Desktop />
    </OSProvider>
  );
};

export default App;
