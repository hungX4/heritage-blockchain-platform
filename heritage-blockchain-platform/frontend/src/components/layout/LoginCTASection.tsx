import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export function LoginCTASection() {
  const user = useAuthStore((state) => state.user);

  if (user) return null;

  return (
    <section className="w-full bg-[#0B0A0A] text-stone-100 font-sans py-20 sm:py-24 px-4 sm:px-6 lg:px-10 border-t border-neutral-800 select-none">
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center border border-neutral-800 bg-neutral-950 p-8 sm:p-12">

          {/* CỘT TRÁI: TIÊU ĐỀ & NÚT HÀNH ĐỘNG */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="h-3.5 w-1 bg-[#A50C1E]" />
                <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-stone-400">
                  Cổng thành viên & Đơn vị quản lý
                </span>
              </div>

              <h2
                className="text-2xl sm:text-3xl font-bold tracking-tight text-stone-100 leading-snug"
                style={{ fontFamily: "'Merriweather', Georgia, serif" }}
              >
                Bạn là thành viên?
              </h2>

              <p className="text-sm text-stone-400 leading-relaxed max-w-lg">
                Truy cập không gian làm việc dành cho cán bộ quản lý, chuyên gia thẩm định và các
                tổ chức lưu trữ tư liệu di sản văn hóa.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <Link
                to="/login"
                className="inline-flex items-center justify-center gap-2.5 bg-[#A50C1E] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white hover:bg-[#8A0A19] transition-colors cursor-pointer"
              >
                <span>Đăng nhập ngay</span>
                <ArrowRight size={15} />
              </Link>

              <Link
                to="/organization/request"
                className="inline-flex items-center justify-center border border-neutral-700 bg-transparent px-6 py-3 text-xs font-bold uppercase tracking-wider text-stone-300 hover:border-stone-400 hover:text-white transition-colors cursor-pointer"
              >
                Đăng ký tổ chức / Đơn vị
              </Link>
            </div>
          </div>

          {/* CỘT PHẢI: THÔNG TIN TỐI GIẢN */}
          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-neutral-800 pt-8 lg:pt-0 lg:pl-10 space-y-5">
            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-200">
                01. Kê khai & Số hóa hồ sơ
              </p>
              <p className="text-xs text-stone-400 leading-relaxed">
                Khởi tạo hồ sơ di sản kèm văn bản quyết định và tư liệu đa phương tiện chuẩn hóa.
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-200">
                02. Thẩm định chuyên môn
              </p>
              <p className="text-xs text-stone-400 leading-relaxed">
                Theo dõi quy trình kiểm duyệt từ hội đồng chuyên gia trước khi công bố chính thức.
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-wider text-stone-200">
                03. Xác thực nguồn gốc
              </p>
              <p className="text-xs text-stone-400 leading-relaxed">
                Đối chiếu mã định danh và lịch sử ghi nhận bất biến trên hệ thống lưu trữ.
              </p>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
