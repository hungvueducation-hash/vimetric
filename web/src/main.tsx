import { App as AntApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';

createRoot(document.getElementById('root')!).render(
  <ConfigProvider locale={viVN}>
    <AntApp>
      <App />
    </AntApp>
  </ConfigProvider>,
);
