import { useState } from 'react';
import { useRegister } from '../hooks/useRegister';
import { Link } from 'react-router-dom';
import { Eye, EyeOff, ArrowRight, ArrowLeft } from 'lucide-react';

export function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const { handleRegister, loading, error } = useRegister();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !fullName) return;

    handleRegister(email, password, fullName);
  };

  return (
    <main className="min-h-screen w-full bg-[#111010] text-stone-100 font-sans flex flex-col justify-center items-center px-4 py-12 select-none">
      <div className="w-full max-w-md space-y-5">
        {/* Liên kết quay về trang chủ */}
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-400 hover:text-white transition-colors"
          >
            <ArrowLeft size={14} />
            <span>Quay lại trang chủ</span>
          </Link>
        </div>

        {/* Khung Form Đăng ký */}
        <section className="w-full border border-neutral-800 bg-neutral-900 p-7 sm:p-9 relative">
          {/* Thanh nhấn đỏ trên cùng */}
          <div className="absolute top-0 left-0 right-0 h-1 bg-[#A50C1E]" />

          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="h-3 w-1 bg-[#A50C1E]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-400">
                Viet Nam Heritage
              </span>
            </div>

            <h1
              className="text-2xl sm:text-3xl font-bold text-stone-100 tracking-tight"
              style={{ fontFamily: "'Merriweather', Georgia, serif" }}
            >
              Tạo tài khoản
            </h1>
            <p className="text-xs sm:text-sm text-stone-400 leading-relaxed">
              Đăng ký thành viên để tham gia khai thác và quản lý tư liệu di sản.
            </p>
          </div>

          {error && (
            <div className="mt-5 border border-red-900/70 bg-red-950/40 px-3.5 py-2.5 text-xs text-red-300 leading-relaxed">
              {error}
            </div>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Họ và tên
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="h-10 w-full border border-neutral-800 bg-[#0B0A0A] px-3.5 text-sm sm:text-xs text-stone-100 placeholder-stone-600 outline-none transition-colors focus:border-[#A50C1E]"
                placeholder="Nguyễn Văn A"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Địa chỉ Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-10 w-full border border-neutral-800 bg-[#0B0A0A] px-3.5 text-sm sm:text-xs text-stone-100 placeholder-stone-600 outline-none transition-colors focus:border-[#A50C1E]"
                placeholder="name@example.com"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-300 mb-1.5">
                Mật khẩu
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-10 w-full border border-neutral-800 bg-[#0B0A0A] pl-3.5 pr-10 text-sm sm:text-xs text-stone-100 placeholder-stone-600 outline-none transition-colors focus:border-[#A50C1E]"
                  placeholder="Ít nhất 6 ký tự"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 text-stone-500 hover:text-stone-300 transition-colors cursor-pointer"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full h-10 inline-flex items-center justify-center gap-2 bg-[#A50C1E] px-4 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#8A0A19] disabled:opacity-50 transition-colors cursor-pointer"
              >
                <span>{loading ? 'Đang xử lý...' : 'Đăng ký'}</span>
                {!loading && <ArrowRight size={15} />}
              </button>
            </div>
          </form>

          <div className="mt-7 pt-5 border-t border-neutral-800/80 text-center text-xs text-stone-400">
            Đã có tài khoản?{' '}
            <Link
              to="/login"
              className="font-bold text-stone-200 hover:text-[#A50C1E] underline underline-offset-4 transition-colors"
            >
              Đăng nhập ngay
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
