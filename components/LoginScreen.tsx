import React, { useState } from 'react';

// This is the default password required to access the application for the first time.
const SECRET_PASSWORD = 'GiaoVienTinHoc2024!';

interface LoginScreenProps {
  onLoginSuccess: (isAdminLogin: boolean) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onLoginSuccess }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const customPassword = localStorage.getItem('app_custom_password');

    if (password === SECRET_PASSWORD) {
      setError(null);
      // Pass `true` to indicate this is an admin login
      onLoginSuccess(true);
    } else if (customPassword && password === customPassword) {
      setError(null);
      // Pass `false` for a regular user login
      onLoginSuccess(false);
    } else {
      setError('Mật khẩu không chính xác. Vui lòng thử lại.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col justify-center items-center p-4">
      <div className="max-w-md w-full mx-auto bg-white rounded-xl shadow-2xl p-8 space-y-6">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-blue-800">
            Trợ Lý Tạo Đề Kiểm Tra
          </h1>
          <p className="text-gray-600 mt-2">
            Vui lòng nhập mật khẩu để tiếp tục
          </p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label 
              htmlFor="password" 
              className="text-sm font-bold text-gray-600 block"
            >
              Mật khẩu
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full p-3 mt-2 text-gray-700 bg-gray-50 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
              {error}
            </div>
          )}

          <div>
            <button
              type="submit"
              className="w-full py-3 font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-300"
            >
              Truy cập
            </button>
          </div>
        </form>
      </div>
       <footer className="mt-8 text-center text-sm text-gray-500">
          <p>
            Đây là một ứng dụng được bảo vệ. Chỉ người dùng có mật khẩu mới có thể truy cập.
          </p>
        </footer>
    </div>
  );
};

export default LoginScreen;
