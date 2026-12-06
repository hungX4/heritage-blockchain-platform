import { useState } from 'react';
import toast from 'react-hot-toast';
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  CheckCheck,
  ListFilter,
  ChevronDown,
  ChevronUp,
  MapPin,
  FileText,
  ExternalLink,
  Calendar,
  Building2,
  BookOpen,
} from 'lucide-react';
import { verificationApi, type Verification } from '../../api/verification.api';
import { VoteConfirmModal } from './VoteConfirmModal';
import { SubmitVotePayload, submitVoteSchema } from '../../types/verification.type';

interface MyAssignmentsTabProps {
  assignments: Verification[];
  loading: boolean;
  onRefresh: () => void;
}

type FilterStatusType = 'ALL' | 'PENDING' | 'COMPLETED';

interface HeritageLocation {
  province?: string;
  district?: string;
  ward?: string;
}

interface HeritageDetail {
  id?: string;
  heritageCode?: string;
  name?: string;
  description?: string;
  location?: HeritageLocation[];
  source?: string;
  sourceOrganization?: string;
  sourceDocumentNumber?: string;
  sourceUrl?: string;
  recognizedAt?: string;
  status?: string;
}

function formatLocation(locations?: HeritageLocation[]): string {
  if (!locations || locations.length === 0) return 'Chưa cập nhật';
  return locations
    .map((loc) => [loc.ward, loc.district, loc.province].filter(Boolean).join(', '))
    .filter(Boolean)
    .join(' | ');
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return 'Chưa cập nhật';
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString('vi-VN');
}

export function MyAssignmentsTab({ assignments, loading, onRefresh }: MyAssignmentsTabProps) {
  const [filterStatus, setFilterStatus] = useState<FilterStatusType>('PENDING');
  const [voteNotes, setVoteNotes] = useState<Record<string, string>>({});
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [votedMap, setVotedMap] = useState<Record<string, { status: string; notes: string }>>({});

  const [pendingVote, setPendingVote] = useState<{
    verificationId: string;
    heritageName?: string;
    payload: SubmitVotePayload;
  } | null>(null);

  const [submitting, setSubmitting] = useState(false);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const effectiveAssignments = assignments.map((item) => {
    const localVote = votedMap[item.id];
    if (localVote) {
      return {
        ...item,
        status: localVote.status,
        notes: localVote.notes,
      };
    }
    return item;
  });

  const pendingCount = effectiveAssignments.filter((item) => item.status === 'PENDING').length;
  const completedCount = effectiveAssignments.filter((item) => item.status !== 'PENDING').length;

  const filteredAssignments = effectiveAssignments.filter((item) => {
    if (filterStatus === 'PENDING') return item.status === 'PENDING';
    if (filterStatus === 'COMPLETED') return item.status !== 'PENDING';
    return true;
  });

  const handleInitiateVote = (
    verificationId: string,
    heritageName: string | undefined,
    status: 'APPROVED' | 'REJECTED' | 'ABSTAINED'
  ) => {
    const rawNotes = voteNotes[verificationId] || '';
    const result = submitVoteSchema.safeParse({ status, notes: rawNotes });

    if (!result.success) {
      const errorMessage = result.error.issues[0]?.message || 'Thông tin biểu quyết không hợp lệ';
      toast.error(errorMessage);
      return;
    }

    setPendingVote({
      verificationId,
      heritageName,
      payload: result.data,
    });
  };

  const handleConfirmVote = async () => {
    if (!pendingVote) return;

    setSubmitting(true);
    try {
      const res = await verificationApi.submitVote(pendingVote.verificationId, pendingVote.payload);
      toast.success(res.data?.message || 'Đã gửi phiếu đánh giá thành công!');

      setVotedMap((prev) => ({
        ...prev,
        [pendingVote.verificationId]: {
          status: pendingVote.payload.status,
          notes: pendingVote.payload.notes,
        },
      }));

      setFilterStatus('COMPLETED');

      setVoteNotes((prev) => {
        const updated = { ...prev };
        delete updated[pendingVote.verificationId];
        return updated;
      });
      setPendingVote(null);

      try {
        await onRefresh();
      } catch {
        // Lỗi refresh ngầm
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Gửi biểu quyết thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && assignments.length === 0) {
    return (
      <div className="py-12 text-center text-xs text-slate-500">
        Đang tải danh sách nhiệm vụ thẩm định...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Bộ lọc trạng thái */}
      <div className="flex flex-wrap items-center gap-2 border-b border-stone-200 pb-3">
        <button
          type="button"
          onClick={() => setFilterStatus('PENDING')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${filterStatus === 'PENDING'
              ? 'bg-amber-100 text-amber-900 border border-amber-300'
              : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
            }`}
        >
          <Clock size={14} />
          Chưa làm / Chờ duyệt ({pendingCount})
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('COMPLETED')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${filterStatus === 'COMPLETED'
              ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
              : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
            }`}
        >
          <CheckCheck size={14} />
          Đã thẩm định ({completedCount})
        </button>

        <button
          type="button"
          onClick={() => setFilterStatus('ALL')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all cursor-pointer ${filterStatus === 'ALL'
              ? 'bg-slate-900 text-white'
              : 'bg-stone-100 text-slate-600 hover:bg-stone-200'
            }`}
        >
          <ListFilter size={14} />
          Tất cả ({effectiveAssignments.length})
        </button>
      </div>

      {/* Danh sách nhiệm vụ */}
      {filteredAssignments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-stone-300 bg-white p-10 text-center text-xs text-slate-500 font-sans">
          {filterStatus === 'PENDING' && 'Không có hồ sơ nào đang chờ bạn biểu quyết.'}
          {filterStatus === 'COMPLETED' && 'Bạn chưa biểu quyết hồ sơ nào.'}
          {filterStatus === 'ALL' && 'Không tìm thấy hồ sơ di sản nào.'}
        </div>
      ) : (
        filteredAssignments.map((item) => {
          const isPending = item.status === 'PENDING';
          const isExpanded = !!expandedIds[item.id];
          const heritage = item.heritage as HeritageDetail | undefined;

          return (
            <div
              key={item.id}
              className="rounded-xl border border-stone-200 bg-white p-5 space-y-4 shadow-xs"
            >
              {/* Header thẻ hồ sơ */}
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-3">
                <div className="space-y-1">
                  <h3
                    className="font-bold text-slate-900 text-base"
                    style={{ fontFamily: "'Merriweather', Georgia, serif" }}
                  >
                    {heritage?.name}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                    <span>
                      Mã hồ sơ:{' '}
                      <span className="font-mono text-slate-800 font-semibold">
                        {heritage?.heritageCode}
                      </span>
                    </span>
                    {heritage?.location && heritage.location.length > 0 && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} className="text-slate-400" />
                        {formatLocation(heritage.location)}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {!isPending ? (
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold border ${item.status === 'APPROVED'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : item.status === 'REJECTED'
                            ? 'bg-rose-50 text-rose-800 border-rose-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                    >
                      {item.status === 'APPROVED' && (
                        <>
                          <CheckCircle2 size={14} className="text-emerald-700" /> Đã chấp thuận
                        </>
                      )}
                      {item.status === 'REJECTED' && (
                        <>
                          <XCircle size={14} className="text-rose-700" /> Đã từ chối
                        </>
                      )}
                      {item.status === 'ABSTAINED' && (
                        <>
                          <MinusCircle size={14} className="text-amber-700" /> Phiếu trắng
                        </>
                      )}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-bold border bg-amber-50 text-amber-800 border-amber-200">
                      <Clock size={14} /> Chờ biểu quyết
                    </span>
                  )}
                </div>
              </div>

              {/* Nút mở/đóng Dropdown chi tiết hồ sơ */}
              <div>
                <button
                  type="button"
                  onClick={() => toggleExpand(item.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs font-bold text-slate-700 transition-colors hover:border-[#A50C1E]/40 hover:bg-stone-100 cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2">
                    <BookOpen size={15} className="text-[#A50C1E]" />
                    {isExpanded
                      ? 'Ẩn thông tin chi tiết hồ sơ'
                      : 'Xem chi tiết hồ sơ di sản để làm cơ sở thẩm định'}
                  </span>
                  {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {/* Nội dung chi tiết khi mở Dropdown */}
                {isExpanded && heritage && (
                  <div className="mt-2 rounded-lg border border-stone-200 bg-[#fcfcfb] p-4 space-y-4 text-xs text-slate-700">
                    {/* Metadata grid */}
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 border-b border-stone-200 pb-3">
                      <div className="flex items-start gap-2">
                        <MapPin size={14} className="mt-0.5 shrink-0 text-[#A50C1E]" />
                        <div>
                          <span className="block font-bold text-slate-500 uppercase text-[11px]">
                            Địa điểm phân bố
                          </span>
                          <span className="text-slate-900 font-medium">
                            {formatLocation(heritage.location)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Calendar size={14} className="mt-0.5 shrink-0 text-[#A50C1E]" />
                        <div>
                          <span className="block font-bold text-slate-500 uppercase text-[11px]">
                            Ngày công nhận
                          </span>
                          <span className="text-slate-900 font-medium">
                            {formatDate(heritage.recognizedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <Building2 size={14} className="mt-0.5 shrink-0 text-[#A50C1E]" />
                        <div>
                          <span className="block font-bold text-slate-500 uppercase text-[11px]">
                            Đơn vị / Nguồn cung cấp
                          </span>
                          <span className="text-slate-900 font-medium">
                            {heritage.sourceOrganization || 'Chưa cập nhật'}
                            {heritage.source ? ` — ${heritage.source}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-start gap-2">
                        <FileText size={14} className="mt-0.5 shrink-0 text-[#A50C1E]" />
                        <div>
                          <span className="block font-bold text-slate-500 uppercase text-[11px]">
                            Số văn bản / Quyết định
                          </span>
                          <span className="font-mono text-slate-900 font-semibold">
                            {heritage.sourceDocumentNumber || 'Chưa cập nhật'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Link tài liệu gốc */}
                    {heritage.sourceUrl && (
                      <div className="flex items-center justify-between rounded-md border border-amber-200 bg-amber-50/70 px-3 py-2">
                        <span className="font-semibold text-amber-950">
                          Tài liệu minh chứng đính kèm (IPFS / Văn bản gốc)
                        </span>
                        <a
                          href={heritage.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-bold text-[#A50C1E] hover:underline"
                        >
                          Mở tài liệu <ExternalLink size={13} />
                        </a>
                      </div>
                    )}

                    {/* Nội dung mô tả di sản */}
                    <div>
                      <span className="block font-bold text-slate-500 uppercase text-[11px] mb-1.5">
                        Mô tả chi tiết di sản
                      </span>
                      <div className="max-h-80 overflow-y-auto rounded-md border border-stone-200 bg-white p-3.5 leading-relaxed text-slate-800 whitespace-pre-line">
                        {heritage.description || 'Không có mô tả chi tiết.'}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Form biểu quyết hoặc Kết quả đã ghi nhận */}
              {isPending ? (
                <div className="space-y-3 pt-1">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                      Ý kiến chuyên môn <span className="text-rose-600">*</span>
                    </label>
                    <textarea
                      rows={3}
                      className="w-full rounded-lg border border-stone-300 p-2.5 text-xs text-slate-800 outline-none transition-colors focus:border-[#A50C1E]"
                      placeholder="Nhập nhận xét chi tiết và căn cứ chuyên môn (bắt buộc, tối thiểu 10 ký tự)..."
                      value={voteNotes[item.id] || ''}
                      onChange={(e) =>
                        setVoteNotes((prev) => ({ ...prev, [item.id]: e.target.value }))
                      }
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      className="rounded-lg bg-[#A50C1E] px-4 py-2 text-xs font-bold text-white hover:bg-red-800 transition-colors cursor-pointer shadow-xs"
                      onClick={() => handleInitiateVote(item.id, heritage?.name, 'APPROVED')}
                    >
                      Chấp thuận
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-rose-800 px-4 py-2 text-xs font-bold text-white hover:bg-rose-900 transition-colors cursor-pointer shadow-xs"
                      onClick={() => handleInitiateVote(item.id, heritage?.name, 'REJECTED')}
                    >
                      Từ chối
                    </button>
                    <button
                      type="button"
                      className="rounded-lg bg-slate-700 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer shadow-xs"
                      onClick={() => handleInitiateVote(item.id, heritage?.name, 'ABSTAINED')}
                    >
                      Phiếu trắng
                    </button>
                  </div>
                </div>
              ) : (
                <div>
                  <span className="block text-xs font-bold text-slate-500 uppercase mb-1">
                    Ý kiến chuyên môn đã ghi nhận:
                  </span>
                  <div className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs italic text-slate-700">
                    "{item.notes || 'Không có nhận xét bổ sung.'}"
                  </div>
                </div>
              )}
            </div>
          );
        })
      )}

      {/* Modal Popup xác nhận */}
      <VoteConfirmModal
        isOpen={!!pendingVote}
        heritageName={pendingVote?.heritageName}
        pendingVote={pendingVote}
        loading={submitting}
        onClose={() => setPendingVote(null)}
        onConfirm={handleConfirmVote}
      />
    </div>
  );
}
