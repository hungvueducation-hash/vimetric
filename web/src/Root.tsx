import { Alert, Button, Flex, Spin } from 'antd';
import { useEffect, useState } from 'react';
import type { User } from '../../src/auth.ts';
import { App } from './App.tsx';
import { ApiError, getJson, postJson } from './api.ts';
import { Login } from './Login.tsx';

/** Cổng đăng nhập: kiểm tra phiên trước, chưa đăng nhập thì hiện trang đăng nhập, rồi mới tới App. */
export function Root() {
  // undefined: đang kiểm tra; null: chưa đăng nhập
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [problem, setProblem] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setProblem('');
    getJson<{ user: User }>('/api/me')
      .then((r) => setUser(r.user))
      .catch((e) => (e instanceof ApiError && e.status === 401 ? setUser(null) : setProblem('Không kết nối được máy chủ. Kiểm tra lại rồi thử lần nữa.')));
  }, [attempt]);

  if (problem) {
    return (
      <Flex vertical gap={12} align="center" justify="center" style={{ minHeight: '100vh', padding: 16 }}>
        <Alert type="error" message={problem} />
        <Button onClick={() => setAttempt((n) => n + 1)}>Thử lại</Button>
      </Flex>
    );
  }
  if (user === undefined) return <Flex align="center" justify="center" style={{ minHeight: '100vh' }}><Spin /></Flex>;
  if (user === null) return <Login onSignedIn={setUser} />;
  const signOut = async () => {
    await postJson('/api/logout').catch(() => {});
    setUser(null);
  };
  return <App user={user} onSignOut={signOut} onExpired={() => setUser(null)} />;
}
