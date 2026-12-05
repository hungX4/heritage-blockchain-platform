import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Mail, Search, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';
import axiosClient from '../api/axiosClient';

interface Organization {
  id: string;
  name: string;
  description: string;
  contactEmail: string;
  createdAt: string;
}

export default function OrganizationListPage() {
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchOrganizations = async () => {
      try {
        setLoading(true);
        const res = await axiosClient.get('/organization');
        setOrganizations(res.data.data || []);
      } catch (error) {
        console.error('Lỗi khi tải danh sách tổ chức:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrganizations();
  }, []);

  const filteredOrgs = organizations.filter(
    (org) =>
      org.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      org.contactEmail.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center bg-white">
        <Loader2 size={28} className="animate-spin text-red-700" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* Header & Thanh Tìm kiếm */}
        <div className="mb-8 flex flex-col gap-5 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-red-700">
              Mạng lưới thẩm định
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
              Danh sách Tổ chức
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Các cơ quan, đơn vị chính thức tham gia xác thực di sản trên hệ thống.
            </p>
          </div>

          <div className="relative w-full sm:w-80">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-400"
            />
            <input
              type="text"
              placeholder="Tìm theo tên tổ chức hoặc email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-md border border-neutral-300 bg-white py-2 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        {/* Grid danh sách */}
        {filteredOrgs.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-6 py-16 text-center">
            <Building2 size={36} className="mx-auto mb-3 text-neutral-400" />
            <p className="text-sm font-medium text-neutral-700">
              Không tìm thấy tổ chức phù hợp.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredOrgs.map((org) => (
              <div
                key={org.id}
                className="group flex flex-col justify-between rounded-lg border border-neutral-200 bg-white p-6 transition-colors hover:border-neutral-900"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-neutral-50 text-neutral-900">
                      <Building2 size={18} />
                    </div>
                    <span className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-800 px-2 py-0.5 text-[11px] font-medium text-white">
                      <CheckCircle2 size={12} /> Đã xác minh
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-bold text-neutral-900 line-clamp-1">
                    {org.name}
                  </h3>

                  <div className="mt-1.5 flex items-center gap-1.5 text-xs text-neutral-500">
                    <Mail size={13} className="flex-shrink-0 text-neutral-400" />
                    <span className="truncate">{org.contactEmail}</span>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-neutral-600 line-clamp-3">
                    {org.description}
                  </p>
                </div>

                <div className="mt-6 border-t border-neutral-100 pt-4">
                  <button
                    onClick={() => navigate(`/organization/${org.id}`)}
                    className="flex w-full items-center justify-between rounded-md border border-neutral-200 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:border-neutral-900 hover:bg-neutral-900 hover:text-white"
                  >
                    <span>Xem thông tin chi tiết</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
