import { RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { heritageApi } from '../api/heritage.api';
import { masterDataApi } from '../api/masterData.api';
import { organizationApi } from '../api/organization.api';
import type { Heritage, HeritagePayload, HeritageStatus } from '../types/heritage';

import { HeritageForm } from '../components/heritage/HeritageForm';
import { HeritageList } from '../components/heritage/HeritageList';

interface DropdownOption {
  id: string;
  name: string;
}

export function CreateHeritage() {
  const [heritages, setHeritages] = useState<Heritage[]>([]);
  const [editingHeritage, setEditingHeritage] = useState<HeritagePayload | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [categories, setCategories] = useState<DropdownOption[]>([]);
  const [organizations, setOrganizations] = useState<DropdownOption[]>([]);

  const [status, setStatus] = useState<HeritageStatus | 'ALL'>('ALL');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);

  const loadHeritages = useCallback(async () => {
    setLoading(true);
    try {
      const response = await heritageApi.getAll({
        status: status === 'ALL' ? undefined : status,
        search: search.trim() || undefined,
        mine: true
      });
      setHeritages(response.data || []);
    } catch {
      toast.error('Không thể tải danh sách hồ sơ di sản.');
    } finally {
      setLoading(false);
    }
  }, [search, status]);

  const loadMasterData = useCallback(async () => {
    try {
      const [catRes, orgRes] = await Promise.all([
        masterDataApi.getHeritageFields(),
        organizationApi.getApprovedList(),
      ]);

      setCategories(catRes.data?.data || catRes.data || []);
      setOrganizations(orgRes.data?.data || orgRes.data || []);
    } catch (err) {
      console.error('Lỗi nạp danh mục dữ liệu:', err);
    }
  }, []);

  useEffect(() => {
    void loadHeritages();
    void loadMasterData();
  }, [loadHeritages, loadMasterData]);

  const handleFormSubmit = async (payload: HeritagePayload) => {
    try {
      if (editingId) {
        await heritageApi.update(editingId, payload as Partial<Heritage>);
        toast.success('Đã cập nhật hồ sơ di sản thành công!');
      } else {
        await heritageApi.create(payload as Partial<Heritage>);
        toast.success('Đã tạo hồ sơ di sản thành công!');
      }
      setEditingId(null);
      setEditingHeritage(null);
      await loadHeritages();
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Không thể lưu hồ sơ. Hãy kiểm tra lại thông tin.';
      toast.error(msg);
    }
  };

  // Áp dụng Map giữa fieldId của Heritage sang category trong Form Payload
  const startEdit = (heritage: Heritage) => {
    setEditingId(heritage.id);
    setEditingHeritage({
      heritageCode: heritage.heritageCode,
      name: heritage.name,
      description: heritage.description,
      category: heritage.fieldId || heritage.field?.id || '',
      location: heritage.location || [],
      source: heritage.source,
      sourceOrganization: heritage.sourceOrganization,
      sourceDocumentNumber: heritage.sourceDocumentNumber || '',
      sourceUrl: heritage.sourceUrl || '',
      sourceDocumentCid: heritage.sourceDocumentCid || '',
      recognizedAt: heritage.recognizedAt ? new Date(heritage.recognizedAt).toISOString().split('T')[0] : '',
      media: heritage.media || [],
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmitForReview = async (id: string) => {
    const targetHeritage = heritages.find((item) => item.id === id);
    if (targetHeritage && !targetHeritage.sourceDocumentCid?.trim()) {
      toast.error('Hồ sơ chưa có văn bản quyết định đính kèm. Vui lòng cập nhật bổ sung trước khi gửi kiểm duyệt.');
      return;
    }

    try {
      await heritageApi.submit(id);
      toast.success('Đã gửi hồ sơ sang trạng thái chờ kiểm duyệt!');
      await loadHeritages();
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Chỉ hồ sơ DRAFT hoặc REJECTED mới có thể gửi kiểm duyệt.';
      toast.error(msg);
    }
  };

  const handleRemove = async (id: string) => {
    if (!window.confirm('Bạn chắc chắn muốn xóa hồ sơ di sản này?')) return;
    try {
      await heritageApi.delete(id);
      toast.success('Đã xóa hồ sơ di sản thành công.');
      await loadHeritages();
    } catch (error: any) {
      const msg = error?.response?.data?.message || 'Lỗi! Không thể xóa hồ sơ di sản.';
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen w-full bg-white text-stone-900 px-3 sm:px-6 lg:px-10 xl:px-14 py-5 sm:py-8 font-sans select-none overflow-x-hidden">
      <div className="w-full max-w-[1600px] mx-auto space-y-8 sm:space-y-10">

        {/* ================= KHỐI FORM KÊ KHAI ================= */}
        <HeritageForm
          initialData={editingHeritage}
          categories={categories}
          organizations={organizations}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setEditingId(null);
            setEditingHeritage(null);
          }}
        />

        {/* ================= KHỐI DANH SÁCH HỒ SƠ ================= */}
        <HeritageList
          heritages={heritages}
          loading={loading}
          status={status}
          search={search}
          onStatusChange={setStatus}
          onSearchChange={setSearch}
          onSearchSubmit={() => void loadHeritages()}
          onEdit={startEdit}
          onSubmitForReview={(id) => void handleSubmitForReview(id)}
          onRemove={(id) => void handleRemove(id)}
        />
      </div>
    </div>
  );
}
