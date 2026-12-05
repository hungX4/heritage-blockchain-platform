import React, { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  CheckCircle2,
  Blocks,
  FolderCog,
  Users,
  Layers,
  Award,
  Building2,
  CheckSquare,
  FilePlus,
  LogOut,
  Search,
  User,
  Menu,
  X,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { authApi } from '../../api/auth.api';

export function Navbar() {
  const { user, clearAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isManagementRole = Boolean(user?.role && user.role !== 'USER');
  const isSystemAdmin = user?.role === 'SYSTEM_ADMIN';
  const darkNavbarPaths = [
    '/heritage/create',
    '/heritages',
    '/master-data/users',
    '/dashboard',
    '/master-data',
    '/blockchain',
    '/organization/list',
    '/organization/request',
    '/organization/pending',
    '/organization',
    '/verification'
  ];

  const isSolidDarkNavbar = darkNavbarPaths.some((prefix) =>
    location.pathname.startsWith(prefix)
  );

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/heritage/list?search=${encodeURIComponent(searchQuery.trim())}`);
      setIsMobileMenuOpen(false);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    setIsDropdownOpen(false);
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      await authApi.logout();
    } catch (error) {
      console.error('Lỗi khi đăng xuất:', error);
    } finally {
      clearAuth();
      navigate('/login');
    }
  };

  const navLinks = [
    { to: '/about', label: 'Giới thiệu' },
    { to: '/heritage/list', label: 'Danh mục' },
    { to: '/events', label: 'Sự kiện' },
    { to: '/heritage/create', label: 'Lập hồ sơ di sản' },
  ];

  return (
    <header
      className={`top-0 left-0 w-full z-50 font-sans select-none transition-colors duration-300 ${isSolidDarkNavbar
        ? 'sticky bg-black shadow-md pointer-events-auto'
        : 'fixed lg:absolute bg-black/85 lg:bg-transparent backdrop-blur-md lg:backdrop-blur-none pointer-events-auto lg:pointer-events-none'
        }`}
    >
      {/* ================= DESKTOP NAVBAR (>= 1024px) ================= */}
      <div className="hidden lg:flex justify-center w-full">
        <div
          className={`pointer-events-auto flex items-stretch justify-between text-white transition-all duration-300 ${isSolidDarkNavbar
            ? 'w-full bg-black px-6 lg:px-10 xl:px-14'
            : 'w-fit max-w-6xl bg-black/15 backdrop-blur-sm shadow-2xl'
            }`}
        >
          {/* CỘT 1: LOGO */}
          <NavLink
            to="/"
            className="flex items-center gap-3.5 bg-transparent px-6 py-3 transition-colors duration-300 hover:bg-[#A50C1E] shrink-0"
          >
            <div className="flex h-11 w-14 items-center justify-center p-1">
              <HeritageLogoSvg className="h-9 w-11 text-white" />
            </div>
            <div className="flex flex-col font-serif leading-none text-white">
              <span className="text-lg xl:text-xl font-black tracking-widest border-b border-white/40 pb-0.5">
                VIET NAM
              </span>
              <span className="text-[11px] text-center font-bold tracking-widest pt-1.5 uppercase">
                Heritage
              </span>
            </div>
          </NavLink>

          {/* CỘT 2: TÌM KIẾM + MENU */}
          <div className="flex flex-col justify-between flex-1 max-w-2xl">
            <div className="flex items-center justify-center px-4 h-11 w-full">
              <form onSubmit={handleSearchSubmit} className="w-full relative flex items-center">
                <input
                  type="text"
                  placeholder="Tìm kiếm di sản, sự kiện..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full rounded-full bg-white/10 py-1.5 pl-4 pr-10 text-xs text-white placeholder-white/70 hover:bg-[#A50C1E]/70 focus:bg-[#A50C1E] focus:outline-none transition-all duration-300"
                />
                <button
                  type="submit"
                  className="absolute right-3.5 text-white/80 hover:text-amber-300 focus:outline-none cursor-pointer"
                >
                  <Search size={15} />
                </button>
              </form>
            </div>

            <nav className="flex items-center justify-center gap-2 xl:gap-4 px-3 h-11 font-bold text-xs xl:text-sm tracking-wider uppercase whitespace-nowrap">
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `px-3 py-1.5 rounded transition-all duration-300 hover:bg-[#A50C1E] ${isActive ? 'bg-[#A50C1E] text-amber-300 font-extrabold shadow-sm' : 'text-white'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* CỘT 3: USER AVATAR & DROPDOWN */}
          <div
            className={`flex items-center justify-center px-6 shrink-0 relative transition-colors duration-300 ${user ? 'hover:bg-[#A50C1E]' : ''
              }`}
            ref={dropdownRef}
          >
            {user && (
              <>
                <button
                  onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white font-bold text-sm shadow-md transition-all hover:scale-105 hover:bg-white/30 focus:outline-none cursor-pointer"
                  title={`${user?.fullName} (${user?.role})`}
                >
                  {user?.fullName?.charAt(0).toUpperCase() || <User size={18} />}
                </button>

                {isDropdownOpen && (
                  <div className="absolute right-2 top-full mt-2 w-72 rounded-xl bg-white text-slate-800 shadow-2xl border border-stone-200 py-2 z-50">
                    <div className="border-b border-stone-100 px-4 py-3 bg-stone-50">
                      <p className="text-sm font-bold text-slate-900 truncate">{user?.fullName}</p>
                      <p className="text-xs text-slate-500 truncate">{user?.email}</p>
                      <span className="mt-1.5 inline-block rounded bg-[#A50C1E]/10 border border-[#A50C1E]/20 px-2 py-0.5 text-[10px] font-bold text-[#A50C1E] uppercase">
                        Role: {user?.role}
                      </span>
                    </div>

                    {isManagementRole && (
                      <div className="max-h-[60vh] overflow-y-auto divide-y divide-stone-100 text-sm">
                        <div className="py-2">
                          <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Hệ thống & Thẩm định
                          </div>
                          <DropdownNavLink to="/dashboard" icon={<LayoutDashboard size={16} />} label="Dashboard" />
                          <DropdownNavLink to="/verification" icon={<CheckCircle2 size={16} />} label="Kiểm duyệt" />
                          <DropdownNavLink to="/blockchain" icon={<Blocks size={16} />} label="Sổ cái Blockchain" />
                        </div>

                        {isSystemAdmin && (
                          <div className="py-2 bg-red-50/40">
                            <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-[#A50C1E] flex items-center gap-1">
                              <FolderCog size={12} /> Quản trị Admin
                            </div>
                            <DropdownNavLink to="/master-data/users" icon={<Users size={16} />} label="Người dùng & Chuyên gia" />
                            <DropdownNavLink to="/master-data/heritage-fields" icon={<Layers size={16} />} label="Loại hình di sản" />
                            <DropdownNavLink to="/master-data/specializations" icon={<Award size={16} />} label="Lĩnh vực chuyên môn" />
                          </div>
                        )}

                        <div className="py-2">
                          <div className="px-4 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            Tổ chức & Đơn vị
                          </div>
                          <DropdownNavLink to="/organization/list" icon={<Building2 size={16} />} label="Danh sách tổ chức" />
                          {isSystemAdmin && (
                            <DropdownNavLink to="/organization/pending" icon={<CheckSquare size={16} />} label="Duyệt yêu cầu tổ chức" />
                          )}
                          <DropdownNavLink to="/organization/request" icon={<FilePlus size={16} />} label="Đăng ký tổ chức mới" />
                        </div>
                      </div>
                    )}

                    <div className="p-2 border-t border-stone-100 bg-stone-50">
                      <button
                        onClick={handleLogout}
                        disabled={isLoggingOut}
                        className="flex w-full items-center justify-center gap-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-600 transition-colors hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                      >
                        <LogOut size={15} />
                        <span>{isLoggingOut ? 'Đang xử lý...' : 'Đăng xuất tài khoản'}</span>
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ================= MOBILE & TABLET NAVBAR (< 1024px) ================= */}
      <div className="lg:hidden flex items-center justify-between px-4 py-2.5 text-white border-b border-white/10">
        <NavLink to="/" className="flex items-center gap-2.5">
          <HeritageLogoSvg className="h-7 w-9 text-white" />
          <div className="flex flex-col font-serif leading-none">
            <span className="text-sm font-black tracking-widest border-b border-white/40 pb-0.5">
              VIET NAM
            </span>
            <span className="text-[9px] text-center font-bold tracking-widest pt-1 uppercase">
              Heritage
            </span>
          </div>
        </NavLink>

        <div className="flex items-center gap-2.5">
          {user && (
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#A50C1E] text-xs font-bold text-white">
              {user?.fullName?.charAt(0).toUpperCase() || <User size={14} />}
            </span>
          )}
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-[#A50C1E] transition-colors cursor-pointer"
            aria-label="Mở menu"
          >
            {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>

      {/* MOBILE DRAWER PANEL */}
      {isMobileMenuOpen && (
        <div className="lg:hidden bg-stone-950 text-white border-b border-stone-800 px-4 py-4 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl">
          {/* Tìm kiếm trên mobile */}
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <input
              type="text"
              placeholder="Tìm kiếm di sản, sự kiện..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg bg-white/10 py-2.5 pl-3.5 pr-10 text-sm text-white placeholder-white/60 focus:bg-white/15 focus:outline-none"
            />
            <button type="submit" className="absolute right-3 text-white/80">
              <Search size={16} />
            </button>
          </form>

          {/* Menu chính */}
          <nav className="grid grid-cols-1 gap-1.5 font-bold text-xs uppercase tracking-wider">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3.5 py-2.5 rounded-lg transition-colors ${isActive ? 'bg-[#A50C1E] text-amber-300' : 'text-stone-200 hover:bg-white/10'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Menu người dùng & quản trị trên mobile */}
          {user && (
            <div className="border-t border-stone-800 pt-3 space-y-3">
              <div className="px-2">
                <p className="text-sm font-bold text-white">{user?.fullName}</p>
                <p className="text-xs text-stone-400">{user?.email}</p>
                <span className="mt-1 inline-block rounded bg-[#A50C1E] px-2 py-0.5 text-[10px] font-bold uppercase">
                  {user?.role}
                </span>
              </div>

              {isManagementRole && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-xs text-stone-300">
                  <NavLink to="/dashboard" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                    <LayoutDashboard size={15} className="text-[#A50C1E]" /> Dashboard
                  </NavLink>
                  <NavLink to="/verification" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                    <CheckCircle2 size={15} className="text-[#A50C1E]" /> Kiểm duyệt
                  </NavLink>
                  <NavLink to="/blockchain" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                    <Blocks size={15} className="text-[#A50C1E]" /> Sổ cái Blockchain
                  </NavLink>
                  <NavLink to="/organization/list" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                    <Building2 size={15} className="text-[#A50C1E]" /> Danh sách tổ chức
                  </NavLink>
                  <NavLink to="/organization/request" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                    <FilePlus size={15} className="text-[#A50C1E]" /> Đăng ký tổ chức mới
                  </NavLink>

                  {isSystemAdmin && (
                    <>
                      <NavLink to="/master-data/users" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                        <Users size={15} className="text-[#A50C1E]" /> Người dùng & Chuyên gia
                      </NavLink>
                      <NavLink to="/master-data/heritage-fields" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                        <Layers size={15} className="text-[#A50C1E]" /> Loại hình di sản
                      </NavLink>
                      <NavLink to="/master-data/specializations" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                        <Award size={15} className="text-[#A50C1E]" /> Lĩnh vực chuyên môn
                      </NavLink>
                      <NavLink to="/organization/pending" className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-white/10">
                        <CheckSquare size={15} className="text-[#A50C1E]" /> Duyệt yêu cầu tổ chức
                      </NavLink>
                    </>
                  )}
                </div>
              )}

              <button
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#A50C1E] px-3 py-2.5 text-xs font-bold text-white hover:bg-red-800"
              >
                <LogOut size={15} />
                <span>{isLoggingOut ? 'Đang xử lý...' : 'Đăng xuất tài khoản'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

function DropdownNavLink({ to, icon, label }: { to: string; icon: React.ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-4 py-2 transition-colors hover:bg-stone-100 hover:text-[#A50C1E] ${isActive ? 'bg-red-50 font-bold text-[#A50C1E]' : 'text-slate-700'
        }`
      }
    >
      {icon}
      <span className="hover:underline">{label}</span>
    </NavLink>
  );
}

function HeritageLogoSvg({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 65"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d="M 10 25 L 50 10 L 90 25" />
      <path d="M 20 25 L 50 14 L 80 25" />
      <path d="M 20 25 L 20 55 L 80 55 L 80 25" />
      <rect x="26" y="32" width="10" height="23" />
      <rect x="45" y="32" width="10" height="23" />
      <rect x="64" y="32" width="10" height="23" />
    </svg>
  );
}
