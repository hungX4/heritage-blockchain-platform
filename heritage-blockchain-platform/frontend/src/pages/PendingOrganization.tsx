import { useEffect, useState } from 'react';
import { Building2, Mail, ExternalLink, Check, X, Loader2, Clock, FileText } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import axiosClient from '../api/axiosClient';

interface PendingOrg {
  id: string;
  name: string;
  description: string;
  contactEmail: string;
  legalDocumentUrls: string[];
  createdAt: string;
}

export default function PendingOrganizationsPage() {
  const [requests, setRequests] = useState<PendingOrg[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchPendingRequests = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get('/organization/pending');
      setRequests(res.data.data || []);
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Không thể tải danh sách đơn đăng ký');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingRequests();
  }, []);

  const handleUpdateStatus = async (orgId: string, status: 'APPROVED' | 'REJECTED') => {
    try {
      setProcessingId(orgId);

      const payload = { status };
      const res = await axiosClient.patch(`/organization/${orgId}/status`, payload);

      toast.success(
        res.data.message || `Đã ${status === 'APPROVED' ? 'phê duyệt' : 'từ chối'} thành công!`
      );

      setRequests((prev) => prev.filter((item) => item.id !== orgId));
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Thao tác thất bại');
    } finally {
      setProcessingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center bg-white">
        <Loader2 size={28} className="animate-spin text-red-700" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      <Toaster position="top-right" />

      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-8 flex flex-col gap-4 border-b border-neutral-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-red-700">
              Quản trị hệ thống
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-neutral-900">
              Duyệt Đăng ký Tổ chức
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Xem xét và phê duyệt hồ sơ pháp lý từ các đơn vị tham gia hệ thống.
            </p>
          </div>

          <span className="inline-flex w-fit items-center gap-1.5 rounded border border-red-200 bg-red-800 px-3 py-1 text-xs font-semibold text-white">
            <Clock size={13} />
            {requests.length} yêu cầu đang chờ
          </span>
        </div>

        {requests.length === 0 ? (
          <div className="rounded-lg border border-dashed border-neutral-300 bg-neutral-50 px-6 py-16 text-center">
            <Clock size={36} className="mx-auto mb-3 text-neutral-400" />
            <p className="text-sm font-medium text-neutral-700">
              Hiện tại không có yêu cầu nào chờ phê duyệt.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {requests.map((org) => (
              <div
                key={org.id}
                className="rounded-lg border border-neutral-200 bg-white p-6 transition-colors hover:border-neutral-400"
              >
                <div className="flex flex-col justify-between gap-6 md:flex-row md:items-start">
                  {/* Thông tin Tổ chức */}
                  <div className="flex-1 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded border border-neutral-200 bg-neutral-900 text-white">
                        <Building2 size={15} />
                      </div>
                      <h3 className="text-base font-bold text-neutral-900">{org.name}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-500">
                      <span className="flex items-center gap-1.5">
                        <Mail size={13} className="text-neutral-400" />
                        {org.contactEmail}
                      </span>
                      <span className="text-neutral-300">|</span>
                      <span>Nộp ngày: {new Date(org.createdAt).toLocaleDateString('vi-VN')}</span>
                    </div>

                    <p className="rounded-md border border-neutral-200 bg-neutral-50 p-3.5 text-sm leading-relaxed text-neutral-700">
                      {org.description}
                    </p>

                    {/* Minh chứng pháp lý */}
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                        Minh chứng đính kèm
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {org.legalDocumentUrls.map((url, index) => (
                          <a
                            key={index}
                            href={url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded border border-neutral-200 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 transition-colors hover:border-neutral-900 hover:bg-neutral-50"
                          >
                            <FileText size={13} className="text-red-700" />
                            <span>Tài liệu {index + 1}</span>
                            <ExternalLink size={11} className="text-neutral-400" />
                          </a>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Các nút Thao tác */}
                  <div className="flex flex-shrink-0 items-center gap-2 border-t border-neutral-100 pt-4 md:flex-col md:items-stretch md:border-t-0 md:pt-0">
                    <button
                      onClick={() => handleUpdateStatus(org.id, 'APPROVED')}
                      disabled={processingId === org.id}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md bg-neutral-900 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
                    >
                      {processingId === org.id ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Check size={14} />
                      )}
                      Phê duyệt
                    </button>

                    <button
                      onClick={() => handleUpdateStatus(org.id, 'REJECTED')}
                      disabled={processingId === org.id}
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-red-200 bg-white px-4 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                    >
                      <X size={14} />
                      Từ chối
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
