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
  Image as ImageIcon,
  Film,
  Music,
  ZoomIn,
  X,
} from 'lucide-react';
import { verificationApi, type Verification } from '../../api/verification.api';
import { VoteConfirmModal } from './VoteConfirmModal';
import { SubmitVotePayload, submitVoteSchema } from '../../types/verification.type';
import type { Heritage, HeritageMediaItem, LocationItem } from '../../types/heritage';

interface MyAssignmentsTabProps {
  assignments: Verification[];
  loading: boolean;
  onRefresh: () => void;
}

type FilterStatusType = 'ALL' | 'PENDING' | 'COMPLETED';

function formatLocation(locations?: LocationItem[]): string {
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
  const [previewImage, setPreviewImage] = useState<HeritageMediaItem | null>(null);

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
          const heritage = item.heritage as Partial<Heritage> | undefined;
          const mediaList = heritage?.media ?? [];
          const images = mediaList.filter((m) => m.type === 'IMAGE');
          const videos = mediaList.filter((m) => m.type === 'VIDEO');
          const audios = mediaList.filter((m) => m.type === 'AUDIO');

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
                    {mediaList.length > 0 && (
                      <span className="inline-flex items-center gap-1 text-slate-600 font-medium">
                        • {mediaList.length} tư liệu đính kèm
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
                      : 'Xem chi tiết hồ sơ & tư liệu hình ảnh để thẩm định'}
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

                    {/* Tư liệu hình ảnh / video / âm thanh */}
                    <div className="space-y-3 border-b border-stone-200 pb-4">
                      <span className="block font-bold text-slate-500 uppercase text-[11px]">
                        Tư liệu hình ảnh & đa phương tiện ({mediaList.length})
                      </span>

                      {mediaList.length === 0 ? (
                        <div className="rounded-md border border-dashed border-stone-300 bg-white px-3 py-4 text-center text-slate-400">
                          Hồ sơ này chưa có hình ảnh, video hoặc tệp âm thanh minh họa.
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {/* Danh sách hình ảnh */}
                          {images.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                                <ImageIcon size={13} className="text-[#A50C1E]" />
                                Hình ảnh ({images.length})
                              </div>
                              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                                {images.map((img, idx) => (
                                  <div
                                    key={img.url + idx}
                                    className="group relative overflow-hidden rounded-lg border border-stone-200 bg-white"
                                  >
                                    <button
                                      type="button"
                                      onClick={() => setPreviewImage(img)}
                                      className="relative block aspect-4/3 w-full overflow-hidden bg-stone-100 cursor-pointer"
                                    >
                                      <img
                                        src={img.thumbnailUrl || img.url}
                                        alt={img.caption || img.fileName || `Ảnh di sản ${idx + 1}`}
                                        className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                                        loading="lazy"
                                      />
                                      <span className="absolute inset-0 flex items-center justify-center bg-black/0 opacity-0 transition-all group-hover:bg-black/35 group-hover:opacity-100">
                                        <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-1 text-[11px] font-bold text-slate-900">
                                          <ZoomIn size={12} /> Phóng to
                                        </span>
                                      </span>
                                    </button>
                                    {(img.caption || img.fileName) && (
                                      <p
                                        className="truncate px-2 py-1.5 text-[11px] text-slate-600"
                                        title={img.caption || img.fileName}
                                      >
                                        {img.caption || img.fileName}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Danh sách video */}
                          {videos.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                                <Film size={13} className="text-[#A50C1E]" />
                                Video tư liệu ({videos.length})
                              </div>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {videos.map((vid, idx) => (
                                  <div
                                    key={vid.url + idx}
                                    className="overflow-hidden rounded-lg border border-stone-200 bg-white p-2 space-y-1.5"
                                  >
                                    <video
                                      controls
                                      preload="metadata"
                                      poster={vid.thumbnailUrl}
                                      src={vid.url}
                                      className="aspect-video w-full rounded bg-black"
                                    />
                                    {(vid.caption || vid.fileName) && (
                                      <p className="text-[11px] text-slate-600">
                                        {vid.caption || vid.fileName}
                                      </p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Danh sách âm thanh */}
                          {audios.length > 0 && (
                            <div className="space-y-1.5">
                              <div className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                                <Music size={13} className="text-[#A50C1E]" />
                                Bản thu âm / Làn điệu ({audios.length})
                              </div>
                              <div className="space-y-2">
                                {audios.map((aud, idx) => (
                                  <div
                                    key={aud.url + idx}
                                    className="rounded-lg border border-stone-200 bg-white p-2.5 space-y-1.5"
                                  >
                                    <p className="font-medium text-slate-800">
                                      {aud.caption || aud.fileName || `Bản thu âm #${idx + 1}`}
                                    </p>
                                    <audio controls preload="metadata" src={aud.url} className="h-9 w-full" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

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

      {/* Lightbox xem ảnh phóng to */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-xl bg-neutral-950 border border-neutral-800 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-800 px-4 py-2.5 text-xs text-neutral-200">
              <span className="truncate font-medium">
                {previewImage.caption || previewImage.fileName || 'Xem chi tiết hình ảnh'}
              </span>
              <div className="flex items-center gap-3 shrink-0">
                <a
                  href={previewImage.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-amber-400 hover:underline font-semibold"
                >
                  Mở ảnh gốc <ExternalLink size={13} />
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="rounded p-1 text-neutral-400 hover:bg-neutral-800 hover:text-white cursor-pointer"
                  aria-label="Đóng"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="flex items-center justify-center bg-black p-2">
              <img
                src={previewImage.url}
                alt={previewImage.caption || 'Ảnh di sản'}
                className="max-h-[78vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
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
