import { App as AntApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import { createRoot } from 'react-dom/client';
import { Root } from './Root.tsx';

createRoot(document.getElementById('root')!).render(
  <ConfigProvider locale={viVN}>
    <AntApp>
      <Root />
    </AntApp>
  </ConfigProvider>,
);
