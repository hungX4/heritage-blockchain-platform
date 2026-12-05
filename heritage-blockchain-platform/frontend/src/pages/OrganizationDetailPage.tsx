import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Building2,
  Mail,
  ArrowLeft,
  Calendar,
  FileText,
  ExternalLink,
  Loader2,
  ShieldCheck,
  UserPlus,
  LogOut,
  Clock,
  Check,
  X,
  Users,
  UserX,
  Shield,
  Crown,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuthStore } from '../store/authStore';

// ==========================================
// TYPES
// ==========================================
interface OrganizationDetail {
  id: string;
  name: string;
  description: string;
  contactEmail: string;
  legalDocumentUrls: string[];
  createdAt: string;
  status: string;
  pendingRequestId?: string | null;
}

interface JoinRequestItem {
  id: string;
  createdAt: string;
  user: {
    id: string;
    fullName?: string;
    email: string;
  };
}

interface MemberItem {
  id: string;
  fullName?: string;
  email: string;
  role: 'ORG_ADMIN' | 'USER' | string;
  createdAt?: string;
}

// ==========================================
// COMPONENT 1: THÔNG TIN CHI TIẾT TỔ CHỨC
// ==========================================
function OrgDetailSection({
  org,
  user,
  pendingRequestId,
  actionLoading,
  onJoin,
  onCancelRequest,
  onLeaveOrg,
}: {
  org: OrganizationDetail;
  user: any;
  pendingRequestId: string | null;
  actionLoading: boolean;
  onJoin: () => void;
  onCancelRequest: () => void;
  onLeaveOrg: () => void;
}) {
  const isMemberOfThisOrg = user?.organizationId === org.id;
  const canJoin = !user?.organizationId && user?.role === 'USER';

  return (
    <section className="rounded-lg border border-neutral-200 bg-white">
      {/* Header */}
      <div className="flex flex-col gap-5 border-b border-neutral-200 p-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-md border border-neutral-200 bg-neutral-900 text-white">
            <Building2 size={22} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-neutral-900 sm:text-2xl">
                {org.name}
              </h1>
              <span className="inline-flex items-center gap-1 rounded border border-red-200 bg-red-800 px-2 py-0.5 text-[11px] font-semibold text-white">
                <ShieldCheck size={12} /> Đã phê duyệt
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-neutral-500">
              <span className="flex items-center gap-1.5">
                <Mail size={13} className="text-neutral-400" />
                {org.contactEmail}
              </span>
              <span className="flex items-center gap-1.5">
                <Calendar size={13} className="text-neutral-400" />
                Ngày thành lập: {new Date(org.createdAt).toLocaleDateString('vi-VN')}
              </span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {isMemberOfThisOrg && user?.role !== 'ORG_ADMIN' && (
            <button
              onClick={onLeaveOrg}
              disabled={actionLoading}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <LogOut size={14} />}
              Rời khỏi tổ chức
            </button>
          )}

          {canJoin && (
            <>
              {pendingRequestId ? (
                <button
                  onClick={onCancelRequest}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-neutral-50 px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <Clock size={14} />}
                  Đang chờ duyệt (Hủy đơn)
                </button>
              ) : (
                <button
                  onClick={onJoin}
                  disabled={actionLoading}
                  className="inline-flex items-center gap-1.5 rounded-md bg-red-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50"
                >
                  {actionLoading ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                  Xin gia nhập
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-6 p-6">
        <div>
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Giới thiệu & Chức năng
          </h3>
          <div className="whitespace-pre-line rounded-md border border-neutral-200 bg-neutral-50 p-4 text-sm leading-relaxed text-neutral-700">
            {org.description}
          </div>
        </div>

        <div>
          <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-neutral-500">
            Hồ sơ & Tài liệu pháp lý
          </h3>
          {org.legalDocumentUrls && org.legalDocumentUrls.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
              {org.legalDocumentUrls.map((url, idx) => (
                <a
                  key={idx}
                  href={url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-md border border-neutral-200 bg-white px-3.5 py-2.5 text-xs font-medium text-neutral-800 transition-colors hover:border-neutral-900 hover:bg-neutral-50"
                >
                  <div className="flex items-center gap-2 truncate">
                    <FileText size={15} className="flex-shrink-0 text-red-700" />
                    <span className="truncate">Tài liệu pháp lý #{idx + 1}</span>
                  </div>
                  <ExternalLink size={13} className="flex-shrink-0 text-neutral-400" />
                </a>
              ))}
            </div>
          ) : (
            <p className="text-xs italic text-neutral-400">
              Không có tài liệu minh chứng công khai.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

// ==========================================
// COMPONENT 2: QUẢN LÝ YÊU CẦU GIA NHẬP (DÀNH CHO ORG_ADMIN)
// ==========================================
function OrgPendingRequestsSection({
  orgId,
  onRequestApproved,
}: {
  orgId: string;
  onRequestApproved: () => void;
}) {
  const [requests, setRequests] = useState<JoinRequestItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get(`/organization/${orgId}/join-requests`);
      setRequests(res.data?.data || []);
    } catch (error) {
      console.error('Lỗi khi tải đơn xin gia nhập:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) fetchRequests();
  }, [orgId]);

  const handleProcess = async (requestId: string, action: 'APPROVE' | 'REJECT') => {
    try {
      setProcessingId(requestId);
      await axiosClient.patch(`/organization/join-requests/${requestId}`, { action });

      alert(action === 'APPROVE' ? 'Đã duyệt thành viên thành công!' : 'Đã từ chối đơn!');
      setRequests((prev) => prev.filter((item) => item.id !== requestId));

      if (action === 'APPROVE') {
        onRequestApproved();
      }
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể xử lý yêu cầu.');
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <section className="rounded-lg border border-neutral-200 bg-white">
      <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-900">
          <Clock size={16} className="text-red-700" />
          Duyệt đơn gia nhập
        </h3>
        <span className="rounded border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-700">
          {requests.length} chờ duyệt
        </span>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 size={22} className="animate-spin text-red-700" />
          </div>
        ) : requests.length === 0 ? (
          <p className="py-4 text-center text-xs text-neutral-400">
            Không có đơn gia nhập nào đang chờ duyệt.
          </p>
        ) : (
          <div className="divide-y divide-neutral-100">
            {requests.map((req) => (
              <div
                key={req.id}
                className="flex flex-col justify-between gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    {req.user.fullName || 'Người dùng'}
                  </p>
                  <p className="text-xs text-neutral-500">{req.user.email}</p>
                  <span className="mt-1 block text-[11px] text-neutral-400">
                    Ngày gửi: {new Date(req.createdAt).toLocaleDateString('vi-VN')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleProcess(req.id, 'APPROVE')}
                    disabled={processingId === req.id}
                    className="inline-flex items-center gap-1 rounded-md bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:opacity-50"
                  >
                    {processingId === req.id ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Check size={13} />
                    )}
                    Duyệt
                  </button>
                  <button
                    onClick={() => handleProcess(req.id, 'REJECT')}
                    disabled={processingId === req.id}
                    className="inline-flex items-center gap-1 rounded-md border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    <X size={13} /> Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

// ==========================================
// COMPONENT 3: DANH SÁCH THÀNH VIÊN TỔ CHỨC
// ==========================================
function OrgMemberListSection({
  orgId,
  isOrgAdmin,
  currentUserId,
  refreshKey,
}: {
  orgId: string;
  isOrgAdmin: boolean;
  currentUserId?: string;
  refreshKey: number;
}) {
  const [members, setMembers] = useState<MemberItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionUserId, setActionUserId] = useState<string | null>(null);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get(`/organization/${orgId}/members`);
      setMembers(res.data?.data || []);
    } catch (error) {
      console.error('Lỗi khi tải danh sách thành viên:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orgId) fetchMembers();
  }, [orgId, refreshKey]);

  const handleKickMember = async (memberId: string, memberName: string) => {
    if (!window.confirm(`Bạn có chắc muốn xóa thành viên "${memberName || 'này'}" khỏi tổ chức?`)) return;

    try {
      setActionUserId(memberId);
      await axiosClient.delete(`/organization/members/${memberId}`);
      alert('Đã xóa thành viên khỏi tổ chức!');
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể xóa thành viên.');
    } finally {
      setActionUserId(null);
    }
  };

  return (
    <section className="rounded-lg border border-neutral-200 bg-white">
      <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4">
        <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-900">
          <Users size={16} className="text-neutral-700" />
          Danh sách thành viên
        </h3>
        <span className="rounded border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-xs font-semibold text-neutral-700">
          {members.length} thành viên
        </span>
      </div>

      <div className="p-6">
        {loading ? (
          <div className="flex justify-center py-6">
            <Loader2 size={22} className="animate-spin text-red-700" />
          </div>
        ) : members.length === 0 ? (
          <p className="py-4 text-center text-xs text-neutral-400">Chưa có thành viên nào.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                  <th className="px-4 py-3">Họ & Tên</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Vai trò</th>
                  {isOrgAdmin && <th className="px-4 py-3 text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {members.map((member) => {
                  const isAdmin = member.role === 'ORG_ADMIN';
                  const isSelf = member.id === currentUserId;

                  return (
                    <tr key={member.id} className="transition-colors hover:bg-neutral-50">
                      <td className="px-4 py-3.5 font-medium text-neutral-900">
                        {member.fullName || 'Thành viên'}{' '}
                        {isSelf && (
                          <span className="ml-1 text-[11px] font-semibold text-red-700">(Bạn)</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-neutral-600">{member.email}</td>
                      <td className="px-4 py-3.5">
                        {isAdmin ? (
                          <span className="inline-flex items-center gap-1 rounded border border-neutral-900 bg-neutral-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                            <Crown size={11} /> Org Admin
                          </span>
                        ) : (
                          <span className="inline-flex items-center rounded border border-neutral-200 bg-neutral-100 px-2 py-0.5 text-[11px] font-medium text-neutral-700">
                            Thành viên
                          </span>
                        )}
                      </td>

                      {isOrgAdmin && (
                        <td className="px-4 py-3.5 text-right">
                          {!isSelf && (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                disabled
                                title="Tùy chỉnh vai trò sẽ được mở sau khi tích hợp phần Chuyên khoa (Specialize)"
                                className="inline-flex cursor-not-allowed items-center gap-1 rounded border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-[11px] font-medium text-neutral-400"
                              >
                                <Shield size={12} /> Sửa Role
                              </button>

                              <button
                                onClick={() =>
                                  handleKickMember(member.id, member.fullName || member.email)
                                }
                                disabled={actionUserId === member.id}
                                className="inline-flex items-center gap-1 rounded border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                              >
                                {actionUserId === member.id ? (
                                  <Loader2 size={12} className="animate-spin" />
                                ) : (
                                  <UserX size={12} />
                                )}
                                Xóa
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}

// ==========================================
// MAIN PAGE: ORGANIZATION DETAIL PAGE
// ==========================================
export default function OrganizationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const user = useAuthStore((state: any) => state.userData || state.user);
  const setAuth = useAuthStore((state: any) => state.setAuth);
  const accessToken = useAuthStore((state: any) => state.accessToken);

  const [org, setOrg] = useState<OrganizationDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [memberRefreshKey, setMemberRefreshKey] = useState(0);

  const fetchOrgDetail = async () => {
    try {
      setLoading(true);
      const res = await axiosClient.get(`/organization/${id}`);
      const data = res.data.data;
      setOrg(data);
      setPendingRequestId(data.pendingRequestId || null);
    } catch (error) {
      console.error('Lỗi khi tải chi tiết tổ chức:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (id) fetchOrgDetail();
  }, [id]);

  const handleJoinRequest = async () => {
    if (!org) return;
    try {
      setActionLoading(true);
      const res = await axiosClient.post(`/organization/${org.id}/join`);
      alert('Gửi yêu cầu gia nhập thành công!');
      setPendingRequestId(res.data?.data?.id || null);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể gửi yêu cầu.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelRequest = async () => {
    if (!pendingRequestId) return;
    if (!window.confirm('Bạn có chắc muốn hủy yêu cầu gia nhập?')) return;

    try {
      setActionLoading(true);
      await axiosClient.delete(`/organization/join-requests/${pendingRequestId}`);
      alert('Đã hủy yêu cầu.');
      setPendingRequestId(null);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể hủy yêu cầu.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveOrganization = async () => {
    if (!user?.id) return;
    if (!window.confirm('Bạn có chắc muốn rời khỏi tổ chức này?')) return;

    try {
      setActionLoading(true);
      await axiosClient.delete(`/organization/members/${user.id}`);
      alert('Bạn đã rời khỏi tổ chức thành công.');

      if (setAuth && accessToken) {
        setAuth({ ...user, organizationId: null }, accessToken);
      }
      navigate('/organization/list');
    } catch (error: any) {
      alert(error.response?.data?.message || 'Không thể rời khỏi tổ chức.');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center bg-white">
        <Loader2 size={28} className="animate-spin text-red-700" />
      </div>
    );
  }

  if (!org) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12 text-center">
        <p className="text-sm text-neutral-600">Không tìm thấy thông tin tổ chức.</p>
        <button
          onClick={() => navigate('/organization/list')}
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-700 hover:underline"
        >
          <ArrowLeft size={16} /> Quay lại danh sách
        </button>
      </div>
    );
  }

  const isMemberOfThisOrg = user?.organizationId === org.id;
  const isOrgAdmin = isMemberOfThisOrg && user?.role === 'ORG_ADMIN';

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto max-w-4xl space-y-6 px-6 py-8">
        <button
          onClick={() => navigate('/organization/list')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-neutral-500 transition-colors hover:text-neutral-900"
        >
          <ArrowLeft size={14} /> Quay lại danh sách tổ chức
        </button>

        <OrgDetailSection
          org={org}
          user={user}
          pendingRequestId={pendingRequestId}
          actionLoading={actionLoading}
          onJoin={handleJoinRequest}
          onCancelRequest={handleCancelRequest}
          onLeaveOrg={handleLeaveOrganization}
        />

        {isOrgAdmin && (
          <OrgPendingRequestsSection
            orgId={org.id}
            onRequestApproved={() => setMemberRefreshKey((prev) => prev + 1)}
          />
        )}

        <OrgMemberListSection
          orgId={org.id}
          isOrgAdmin={isOrgAdmin}
          currentUserId={user?.id}
          refreshKey={memberRefreshKey}
        />
      </div>
    </div>
  );
}
